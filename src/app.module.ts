import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import { TerminusModule } from '@nestjs/terminus';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { JobController } from './controllers/job.controller';
import { AuthController } from './auth/auth.controller';
import { HealthController } from './health/health.controller';

import { JobService } from './services/job.service';
import { AuthService } from './auth/auth.service';

import { JobProcessor } from './processors/job.processor';

import { JwtStrategy } from './auth/jwt.strategy';

import { Job } from './entities/job.entity';
import { User } from './entities/user.entity';

import configuration from './config/configuration';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('database.host'),
        port: configService.get('database.port'),
        username: configService.get('database.username'),
        password: configService.get('database.password'),
        database: configService.get('database.database'),
        entities: [Job, User],
        synchronize: true, // Set to false in production
        logging: configService.get('NODE_ENV') === 'development',
      }),
      inject: [ConfigService],
    }),

    // Redis Queue
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get('redis.host'),
          port: configService.get('redis.port'),
          password: configService.get('redis.password'),
          db: configService.get('redis.db'),
        },
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 50,
          attempts: configService.get('queue.maxRetries'),
          backoff: {
            type: 'exponential',
            delay: configService.get('queue.backoffDelay'),
          },
        },
      }),
      inject: [ConfigService],
    }),

    // JWT
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('jwt.secret'),
        signOptions: {
          expiresIn: configService.get('jwt.expiresIn'),
        },
      }),
      inject: [ConfigService],
    }),

    // Passport
    PassportModule,

    // Rate Limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    // Health Checks
    TerminusModule,

    // Feature Modules
    TypeOrmModule.forFeature([Job, User]),
    BullModule.registerQueue({
      name: 'default',
    }),
  ],
  controllers: [AppController, JobController, AuthController, HealthController],
  providers: [AppService, JobService, AuthService, JwtStrategy, JobProcessor],
})
export class AppModule {}
