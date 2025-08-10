# Job Queue Backend System

A robust, scalable job queue system built with NestJS, BullMQ, Redis, and PostgreSQL. This system provides reliable job processing with authentication, rate limiting, and comprehensive monitoring.

## 🏗️ System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Client Apps   │    │   API Gateway   │    │   Job Queue    │
│                 │◄──►│   (NestJS)      │◄──►│   (BullMQ)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │                       │
                                ▼                       ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │   PostgreSQL    │    │     Redis      │
                       │   (Database)    │    │   (Queue)      │
                       └─────────────────┘    └─────────────────┘
```

## 🚀 Features

- **Job Management**: Create, monitor, and cancel jobs
- **Queue Processing**: Asynchronous job processing with BullMQ
- **Authentication**: JWT-based user authentication
- **Rate Limiting**: API rate limiting with configurable thresholds
- **Job Priorities**: 4-level priority system (Low, Normal, High, Urgent)
- **Retry Mechanism**: Automatic retry with exponential backoff
- **Delayed Jobs**: Schedule jobs for future execution
- **Job Dependencies**: Parent-child job relationships
- **Comprehensive Logging**: Detailed job execution logs
- **Health Monitoring**: System health checks
- **Swagger Documentation**: Interactive API documentation

## 🛠️ Technology Stack

- **Framework**: NestJS 10.x
- **Queue**: BullMQ 5.x with Redis
- **Database**: PostgreSQL 15 with TypeORM
- **Authentication**: JWT with Passport
- **Validation**: class-validator & class-transformer
- **Documentation**: Swagger/OpenAPI
- **Rate Limiting**: @nestjs/throttler
- **Health Checks**: @nestjs/terminus

## 📋 Prerequisites

- Node.js 18+
- Docker & Docker Compose
- PostgreSQL 15+
- Redis 7+

## 🚀 Quick Start

### 1. Clone and Setup

```bash
git clone https://github.com/sayanwastaken/Job-queue-be
cd job-queue-be
npm install
```

### 2. Environment Configuration

Copy the environment file and configure your settings:

```bash
cp env.example .env
```

Configure the following environment variables:

```env
# Application
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_NAME=job_queue

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h

# Queue Configuration
DEFAULT_PRIORITY=1
MAX_RETRIES=3
BACKOFF_DELAY=1000

# Rate Limiting
RATE_LIMIT_TTL=60
RATE_LIMIT_LIMIT=100
```

### 3. Start Services

```bash
# Start all services (PostgreSQL, Redis, App)
docker-compose up -d

# Or start services individually
docker-compose up postgres redis -d
npm run start:dev
```

### 4. Access the Application

- **API**: http://localhost:3000
- **Swagger Docs**: http://localhost:3000/api
- **Redis Commander**: http://localhost:8081

## 🔐 Authentication Flow

### 1. User Registration

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepassword",
    "firstName": "John",
    "lastName": "Doe",
    "permissions": ["jobs:create", "jobs:read"]
  }'
```

**Response:**

```json
{
  "id": "uuid-here",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "permissions": ["jobs:create", "jobs:read"],
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### 2. User Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepassword"
  }'
```

**Response:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid-here",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "permissions": ["jobs:create", "jobs:read"]
  }
}
```

## 📊 Job Management Flow

### 1. Job Creation

```bash
curl -X POST http://localhost:3000/jobs \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "queueName": "email-queue",
    "jobName": "send-welcome-email",
    "payload": {
      "recipient": "user@example.com",
      "subject": "Welcome to our platform!",
      "template": "welcome"
    },
    "priority": 2,
    "maxAttempts": 3,
    "metadata": {
      "source": "user-registration",
      "campaign": "onboarding"
    }
  }'
```

**Response:**

```json
{
  "id": "job-uuid-here",
  "queueName": "email-queue",
  "jobName": "send-welcome-email",
  "payload": {
    "recipient": "user@example.com",
    "subject": "Welcome to our platform!",
    "template": "welcome"
  },
  "status": "pending",
  "priority": 2,
  "attempts": 0,
  "maxAttempts": 3,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### 2. Job Processing Flow

```mermaid
graph TD
    A[Client Creates Job] --> B[Job Stored in DB]
    B --> C[Job Added to Redis Queue]
    C --> D[Worker Picks Up Job]
    D --> E[Job Status: ACTIVE]
    E --> F[Process Job Logic]
    F --> G{Job Success?}
    G -->|Yes| H[Job Status: COMPLETED]
    G -->|No| I[Job Status: FAILED]
    I --> J{Retry Available?}
    J -->|Yes| K[Re-queue with Backoff]
    J -->|No| L[Job Status: FAILED (Final)]
    H --> M[Store Result & Logs]
    L --> N[Store Error & Logs]
```

### 3. Job Status Monitoring

```bash
# Get job details
curl -X GET http://localhost:3000/jobs/job-uuid-here \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# List jobs with filters
curl -X GET "http://localhost:3000/jobs?status=pending&priority=2&page=1&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Get job metrics
curl -X GET http://localhost:3000/jobs/metrics/summary \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 🔧 Job Processing Implementation

### Job Processor Structure

The system includes a flexible job processor that can handle different job types:

```typescript
@Processor('default')
export class JobProcessor {
  @Process()
  async handleJob(job: BullJob) {
    const { jobId, payload, metadata } = job.data;

    try {
      // Update status to ACTIVE
      await this.jobService.updateJobStatus(jobId, JobStatus.ACTIVE);

      // Process based on job name
      const result = await this.processJob(job.name, payload, metadata);

      // Update status to COMPLETED
      await this.jobService.updateJobStatus(jobId, JobStatus.COMPLETED, result);

      return result;
    } catch (error) {
      // Update status to FAILED
      await this.jobService.updateJobStatus(
        jobId,
        JobStatus.FAILED,
        null,
        error,
      );
      throw error; // Trigger retry mechanism
    }
  }
}
```

### Supported Job Types

1. **Email Jobs** (`send-welcome-email`, `send-notification`)
2. **Data Processing** (`process-user-data`, `generate-reports`)
3. **File Operations** (`upload-file`, `process-document`)
4. **Generic Jobs** (custom business logic)

## 📡 API Endpoints

### Authentication Endpoints

| Method | Endpoint         | Description     | Auth Required |
| ------ | ---------------- | --------------- | ------------- |
| POST   | `/auth/register` | Create new user | No            |
| POST   | `/auth/login`    | User login      | No            |

### Job Management Endpoints

| Method | Endpoint                | Description            | Auth Required |
| ------ | ----------------------- | ---------------------- | ------------- |
| POST   | `/jobs`                 | Create new job         | Yes           |
| GET    | `/jobs/:id`             | Get job details        | Yes           |
| GET    | `/jobs`                 | List jobs with filters | Yes           |
| DELETE | `/jobs/:id`             | Cancel pending job     | Yes           |
| GET    | `/jobs/metrics/summary` | Get job metrics        | Yes           |

### Health Check Endpoints

| Method | Endpoint  | Description          | Auth Required |
| ------ | --------- | -------------------- | ------------- |
| GET    | `/health` | System health status | No            |

## 🗄️ Database Schema

### Jobs Table

```sql
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_name VARCHAR(255) NOT NULL,
  job_name VARCHAR(255) NOT NULL,
  payload JSONB,
  status VARCHAR(50) DEFAULT 'pending',
  priority INTEGER DEFAULT 1,
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  processed_at TIMESTAMP,
  finished_at TIMESTAMP,
  delay_until TIMESTAMP,
  result JSONB,
  error JSONB,
  logs TEXT,
  worker_id VARCHAR(255),
  parent_job_id VARCHAR(255),
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_jobs_status_created_at ON jobs(status, created_at);
CREATE INDEX idx_jobs_priority_created_at ON jobs(priority, created_at);
CREATE INDEX idx_jobs_queue_status ON jobs(queue_name, status);
```

### Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(255) NOT NULL,
  last_name VARCHAR(255) NOT NULL,
  permissions TEXT[],
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## ⚙️ Configuration

### Queue Configuration

```typescript
// Default job options
defaultJobOptions: {
  removeOnComplete: 100,        // Keep last 100 completed jobs
  removeOnFail: 50,            // Keep last 50 failed jobs
  attempts: 3,                 // Max retry attempts
  backoff: {
    type: 'exponential',       // Exponential backoff
    delay: 1000,              // Initial delay in ms
  },
}
```

### Rate Limiting

```typescript
ThrottlerModule.forRoot([
  {
    ttl: 60000, // 1 minute window
    limit: 100, // Max 100 requests per window
  },
]);
```

### Health Checks

```bash
curl http://localhost:3000/health
```

**Response:**

```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up" },
    "redis": { "status": "up" }
  },
  "details": {
    "database": { "status": "up" },
    "redis": { "status": "up" }
  }
}
```

### Redis Queue Monitoring

Access Redis Commander at http://localhost:8081 to:

- View queue contents
- Monitor job processing
- Inspect failed jobs
- Clear queues if needed

### Job Status Tracking

```typescript
// Job lifecycle states
enum JobStatus {
  PENDING = 'pending', // Job created, waiting in queue
  ACTIVE = 'active', // Job being processed
  COMPLETED = 'completed', // Job finished successfully
  FAILED = 'failed', // Job failed after max attempts
  DELAYED = 'delayed', // Job scheduled for future
  CANCELLED = 'cancelled', // Job cancelled by user
}
```

## 🧪 Testing

### Unit Tests

```bash
npm run test
```

### E2E Tests

```bash
npm run test:e2e
```

### Test Coverage

```bash
npm run test:cov
```

## 📚 Code Examples

### Creating a Custom Job Processor

```typescript
@Processor('email-queue')
export class EmailJobProcessor {
  @Process('send-welcome-email')
  async sendWelcomeEmail(job: BullJob) {
    const { recipient, subject, template } = job.data;

    // Your email sending logic here
    const result = await this.emailService.send(recipient, subject, template);

    return { success: true, messageId: result.messageId };
  }
}
```

### Adding Jobs Programmatically

```typescript
@Injectable()
export class NotificationService {
  constructor(
    @InjectQueue('default') private notificationQueue: Queue,
    private jobService: JobService,
  ) {}

  async scheduleNotification(userId: string, message: string, delay: number) {
    // Add to BullMQ queue
    const job = await this.notificationQueue.add(
      'send-notification',
      { userId, message },
      { delay },
    );

    // Store in database
    return this.jobService.createJob({
      queueName: 'default',
      jobName: 'send-notification',
      payload: { userId, message },
      delayUntil: new Date(Date.now() + delay),
    });
  }
}
```

### Job Dependencies

```typescript
// Create parent job
const parentJob = await this.jobService.createJob({
  queueName: 'data-processing',
  jobName: 'extract-data',
  payload: { source: 'database' },
});

// Create child job that depends on parent
const childJob = await this.jobService.createJob({
  queueName: 'data-processing',
  jobName: 'transform-data',
  payload: { format: 'json' },
  parentJobId: parentJob.id,
});
```

**Happy Job Processing! 🚀**
