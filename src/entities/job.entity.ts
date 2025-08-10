import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum JobStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  COMPLETED = 'completed',
  FAILED = 'failed',
  DELAYED = 'delayed',
  CANCELLED = 'cancelled',
}

export enum JobPriority {
  LOW = 0,
  NORMAL = 1,
  HIGH = 2,
  URGENT = 3,
}

@Entity('jobs')
@Index(['status', 'createdAt'])
@Index(['priority', 'createdAt'])
@Index(['queueName', 'status'])
export class Job {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  queueName!: string;

  @Column({ type: 'varchar', length: 255 })
  jobName!: string;

  @Column({ type: 'jsonb', nullable: true })
  payload: any;

  @Column({
    type: 'enum',
    enum: JobStatus,
    default: JobStatus.PENDING,
  })
  status!: JobStatus;

  @Column({
    type: 'enum',
    enum: JobPriority,
    default: JobPriority.NORMAL,
  })
  priority!: JobPriority;

  @Column({ type: 'int', default: 0 })
  attempts!: number;

  @Column({ type: 'int', default: 3 })
  maxAttempts!: number;

  @Column({ type: 'timestamp', nullable: true })
  processedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  finishedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  delayUntil!: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  result!: any;

  @Column({ type: 'jsonb', nullable: true })
  error!: any;

  @Column({ type: 'text', nullable: true })
  logs!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  workerId!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  parentJobId!: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: any;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
