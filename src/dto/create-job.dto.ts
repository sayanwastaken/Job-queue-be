import {
  IsString,
  IsOptional,
  IsNumber,
  IsObject,
  IsDateString,
  Min,
  Max,
  IsUUID,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { JobPriority } from '../entities/job.entity';

export class CreateJobDto {
  @IsString()
  queueName!: string;

  @IsString()
  jobName!: string;

  @IsOptional()
  @IsObject()
  payload?: any;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(0)
  @Max(3)
  priority?: JobPriority;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(0)
  maxAttempts?: number;

  @IsOptional()
  @IsDateString()
  delayUntil?: string;

  @IsOptional()
  @IsObject()
  metadata?: any;

  @IsOptional()
  @IsUUID()
  parentJobId?: string;
}
