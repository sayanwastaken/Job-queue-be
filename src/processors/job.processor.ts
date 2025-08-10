import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job as BullJob } from 'bullmq';
import { JobService } from '../services/job.service';
import { JobStatus } from '../entities/job.entity';

@Processor('default')
export class JobProcessor {
  private readonly logger = new Logger(JobProcessor.name);

  constructor(private readonly jobService: JobService) {}

  @Process()
  async handleJob(job: BullJob) {
    const { jobId, payload, metadata } = job.data;
    const workerId = process.env.WORKER_ID || `worker-${process.pid}`;

    this.logger.log(
      `Processing job ${jobId} with payload: ${JSON.stringify(payload)}`,
    );

    try {
      // Update job status to active
      await this.jobService.updateJobStatus(
        jobId,
        JobStatus.ACTIVE,
        undefined,
        undefined,
        undefined,
        workerId,
      );

      // Simulate job processing (replace with actual job logic)
      const result = await this.processJob(job.name, payload, metadata);

      // Update job status to completed
      await this.jobService.updateJobStatus(
        jobId,
        JobStatus.COMPLETED,
        result,
        undefined,
        `Job completed successfully by worker ${workerId}`,
        workerId,
      );

      this.logger.log(`Job ${jobId} completed successfully`);
      return result;
    } catch (error) {
      this.logger.error(`Job ${jobId} failed: ${error.message}`, error.stack);

      // Update job status to failed
      await this.jobService.updateJobStatus(
        jobId,
        JobStatus.FAILED,
        undefined,
        {
          message: error.message,
          stack: error.stack,
          attempt: job.attemptsMade + 1,
        },
        `Job failed on attempt ${job.attemptsMade + 1}: ${error.message}`,
        workerId,
      );

      // Re-throw to trigger retry mechanism
      throw error;
    }
  }

  private async processJob(
    jobName: string,
    payload: any,
    metadata: any,
  ): Promise<any> {
    // This is a placeholder implementation
    // In a real application, you would have different processors for different job types

    switch (jobName) {
      case 'email':
        return await this.processEmailJob(payload, metadata);
      case 'dataProcessing':
        return await this.processDataProcessingJob(payload, metadata);
      case 'fileUpload':
        return await this.processFileUploadJob(payload, metadata);
      default:
        return await this.processGenericJob(payload, metadata);
    }
  }

  private async processEmailJob(payload: any, metadata: any): Promise<any> {
    // Simulate email processing
    await new Promise((resolve) => setTimeout(resolve, 1000));

    return {
      type: 'email',
      status: 'sent',
      recipient: payload.recipient,
      subject: payload.subject,
      timestamp: new Date().toISOString(),
    };
  }

  private async processDataProcessingJob(
    payload: any,
    metadata: any,
  ): Promise<any> {
    // Simulate data processing
    await new Promise((resolve) => setTimeout(resolve, 2000));

    return {
      type: 'dataProcessing',
      status: 'completed',
      recordsProcessed: payload.records?.length || 0,
      timestamp: new Date().toISOString(),
    };
  }

  private async processFileUploadJob(
    payload: any,
    metadata: any,
  ): Promise<any> {
    // Simulate file upload processing
    await new Promise((resolve) => setTimeout(resolve, 1500));

    return {
      type: 'fileUpload',
      status: 'uploaded',
      filename: payload.filename,
      size: payload.size,
      timestamp: new Date().toISOString(),
    };
  }

  private async processGenericJob(payload: any, metadata: any): Promise<any> {
    // Generic job processing
    await new Promise((resolve) => setTimeout(resolve, 500));

    return {
      type: 'generic',
      status: 'completed',
      payload,
      metadata,
      timestamp: new Date().toISOString(),
    };
  }
}
