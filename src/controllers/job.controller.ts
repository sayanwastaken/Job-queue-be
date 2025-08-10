import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
  ValidationPipe,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JobService } from '../services/job.service';
import { CreateJobDto } from '../dto/create-job.dto';
import { QueryJobsDto } from '../dto/query-jobs.dto';
import { Job } from '../entities/job.entity';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { ThrottlerGuard } from '@nestjs/throttler';

@ApiTags('Jobs')
@Controller('jobs')
@UseGuards(JwtAuthGuard, ThrottlerGuard)
@ApiBearerAuth()
export class JobController {
  private readonly logger = new Logger(JobController.name);

  constructor(private readonly jobService: JobService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new job' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Job created successfully',
    type: Job,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  async createJob(
    @Body(ValidationPipe) createJobDto: CreateJobDto,
  ): Promise<Job> {
    this.logger.log(
      `Creating new job: ${createJobDto.jobName} in queue: ${createJobDto.queueName}`,
    );
    return this.jobService.createJob(createJobDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get job details by ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Job details retrieved successfully',
    type: Job,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Job not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  async getJob(@Param('id') id: string): Promise<Job> {
    this.logger.log(`Fetching job details for ID: ${id}`);
    return this.jobService.getJob(id);
  }

  @Get()
  @ApiOperation({ summary: 'List jobs with filters and pagination' })
  @ApiQuery({
    name: 'queueName',
    required: false,
    description: 'Filter by queue name',
  })
  @ApiQuery({
    name: 'jobName',
    required: false,
    description: 'Filter by job name',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['pending', 'active', 'completed', 'failed', 'delayed', 'cancelled'],
  })
  @ApiQuery({ name: 'priority', required: false, enum: [0, 1, 2, 3] })
  @ApiQuery({
    name: 'workerId',
    required: false,
    description: 'Filter by worker ID',
  })
  @ApiQuery({
    name: 'createdAfter',
    required: false,
    description: 'Filter jobs created after this date',
  })
  @ApiQuery({
    name: 'createdBefore',
    required: false,
    description: 'Filter jobs created before this date',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Items per page (default: 50, max: 1000)',
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    description: 'Sort field (default: createdAt)',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    enum: ['ASC', 'DESC'],
    description: 'Sort order (default: DESC)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Jobs retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        jobs: {
          type: 'array',
          items: { $ref: '#/components/schemas/Job' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  async getJobs(@Query(ValidationPipe) queryDto: QueryJobsDto) {
    this.logger.log(`Fetching jobs with filters: ${JSON.stringify(queryDto)}`);
    return this.jobService.getJobs(queryDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a pending job' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Job cancelled successfully',
    type: Job,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Cannot cancel completed or failed job',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Job not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  async cancelJob(@Param('id') id: string): Promise<Job> {
    this.logger.log(`Cancelling job with ID: ${id}`);
    return this.jobService.cancelJob(id);
  }

  @Get('metrics/summary')
  @ApiOperation({ summary: 'Get job metrics summary' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Metrics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        total: { type: 'number' },
        pending: { type: 'number' },
        active: { type: 'number' },
        completed: { type: 'number' },
        failed: { type: 'number' },
        cancelled: { type: 'number' },
        delayed: { type: 'number' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  async getJobMetrics() {
    this.logger.log('Fetching job metrics summary');
    return this.jobService.getJobMetrics();
  }
}
