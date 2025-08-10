import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { Job, JobStatus, JobPriority } from '../entities/job.entity';
import { CreateJobDto } from '../dto/create-job.dto';
import { QueryJobsDto } from '../dto/query-jobs.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JobService {
  private readonly logger = new Logger(JobService.name);

  constructor(
    @InjectRepository(Job)
    private jobRepository: Repository<Job>,
    @InjectQueue('default')
    private defaultQueue: Queue,
    private configService: ConfigService,
  ) {}

  async createJob(createJobDto: CreateJobDto): Promise<Job> {
    const {
      queueName,
      jobName,
      payload,
      priority = JobPriority.NORMAL,
      maxAttempts = 3,
      delayUntil,
      metadata,
      parentJobId,
    } = createJobDto;

    // Create job entity directly
    const job = new Job();
    job.queueName = queueName;
    job.jobName = jobName;
    job.payload = payload;
    job.priority = priority;
    job.maxAttempts = maxAttempts;
    job.delayUntil = delayUntil ? new Date(delayUntil) : null;
    job.metadata = metadata;
    if (parentJobId) {
      job.parentJobId = parentJobId;
    }
    job.status = delayUntil ? JobStatus.DELAYED : JobStatus.PENDING;

    // Save to database
    const savedJob = await this.jobRepository.save(job);

    // Add to BullMQ queue
    const queueOptions: any = {
      jobId: savedJob.id,
      priority: this.mapPriorityToBullMQ(priority),
      attempts: maxAttempts,
      backoff: {
        type: 'exponential',
        delay: this.configService.get('queue.backoffDelay'),
      },
    };

    if (delayUntil) {
      queueOptions.delay = new Date(delayUntil).getTime() - Date.now();
    }

    await this.defaultQueue.add(
      jobName,
      {
        jobId: savedJob.id,
        payload,
        metadata,
      },
      queueOptions,
    );

    this.logger.log(`Job ${savedJob.id} created and queued successfully`);
    return savedJob;
  }

  async getJob(id: string): Promise<Job> {
    const job = await this.jobRepository.findOne({ where: { id } });
    if (!job) {
      throw new NotFoundException(`Job with ID ${id} not found`);
    }
    return job;
  }

  async getJobs(
    queryDto: QueryJobsDto,
  ): Promise<{ jobs: Job[]; total: number; page: number; limit: number }> {
    const {
      page = 1,
      limit = 50,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = queryDto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.buildQueryBuilder(queryDto);

    const [jobs, total] = await queryBuilder
      .orderBy(`job.${sortBy}`, sortOrder)
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      jobs,
      total,
      page,
      limit,
    };
  }

  async cancelJob(id: string): Promise<Job> {
    const job = await this.getJob(id);

    if (job.status === JobStatus.COMPLETED || job.status === JobStatus.FAILED) {
      throw new BadRequestException(
        `Cannot cancel job with status: ${job.status}`,
      );
    }

    // Remove from BullMQ queue if still pending
    if (job.status === JobStatus.PENDING || job.status === JobStatus.DELAYED) {
      await this.defaultQueue.remove(job.id);
    }

    // Update status in database
    job.status = JobStatus.CANCELLED;
    job.finishedAt = new Date();

    const updatedJob = await this.jobRepository.save(job);
    this.logger.log(`Job ${id} cancelled successfully`);

    return updatedJob;
  }

  async updateJobStatus(
    id: string,
    status: JobStatus,
    result?: any,
    error?: any,
    logs?: string,
    workerId?: string,
  ): Promise<Job> {
    const job = await this.getJob(id);

    job.status = status;
    if (workerId) {
      job.workerId = workerId;
    }

    if (status === JobStatus.ACTIVE) {
      job.processedAt = new Date();
      job.attempts += 1;
    } else if (status === JobStatus.COMPLETED || status === JobStatus.FAILED) {
      job.finishedAt = new Date();
      if (result) job.result = result;
      if (error) job.error = error;
      if (logs) job.logs = logs;
    }

    const updatedJob = await this.jobRepository.save(job);
    this.logger.log(`Job ${id} status updated to ${status}`);

    return updatedJob;
  }

  async getJobMetrics(): Promise<{
    total: number;
    pending: number;
    active: number;
    completed: number;
    failed: number;
    cancelled: number;
    delayed: number;
  }> {
    const metrics = await this.jobRepository
      .createQueryBuilder('job')
      .select('job.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('job.status')
      .getRawMany();

    const result = {
      total: 0,
      pending: 0,
      active: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
      delayed: 0,
    };

    metrics.forEach((metric) => {
      result[metric.status] = parseInt(metric.count);
      result.total += parseInt(metric.count);
    });

    return result;
  }

  private buildQueryBuilder(queryDto: QueryJobsDto): SelectQueryBuilder<Job> {
    const queryBuilder = this.jobRepository.createQueryBuilder('job');

    if (queryDto.queueName) {
      queryBuilder.andWhere('job.queueName = :queueName', {
        queueName: queryDto.queueName,
      });
    }

    if (queryDto.jobName) {
      queryBuilder.andWhere('job.jobName = :jobName', {
        jobName: queryDto.jobName,
      });
    }

    if (queryDto.status) {
      queryBuilder.andWhere('job.status = :status', {
        status: queryDto.status,
      });
    }

    if (queryDto.priority !== undefined) {
      queryBuilder.andWhere('job.priority = :priority', {
        priority: queryDto.priority,
      });
    }

    if (queryDto.workerId) {
      queryBuilder.andWhere('job.workerId = :workerId', {
        workerId: queryDto.workerId,
      });
    }

    if (queryDto.createdAfter) {
      queryBuilder.andWhere('job.createdAt >= :createdAfter', {
        createdAfter: queryDto.createdAfter,
      });
    }

    if (queryDto.createdBefore) {
      queryBuilder.andWhere('job.createdAt <= :createdBefore', {
        createdBefore: queryDto.createdBefore,
      });
    }

    return queryBuilder;
  }

  private mapPriorityToBullMQ(priority: JobPriority): number {
    // BullMQ uses higher numbers for higher priority
    switch (priority) {
      case JobPriority.URGENT:
        return 4;
      case JobPriority.HIGH:
        return 3;
      case JobPriority.NORMAL:
        return 2;
      case JobPriority.LOW:
        return 1;
      default:
        return 2;
    }
  }
}
