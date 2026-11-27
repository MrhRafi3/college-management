import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AcademicsModule } from './academics/academics.module.js';
import { AssignmentsModule } from './assignments/assignments.module.js';
import { AttendanceModule } from './attendance/attendance.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { createPinoLoggerConfig } from './common/logger/logger.config.js';
import { validateEnv } from './config/env.validation.js';
import { securityConfig } from './config/security.config.js';
import { storageConfig } from './config/storage.config.js';
import { HealthModule } from './health/health.module.js';
import { MaterialsModule } from './materials/materials.module.js';
import { NoticesModule } from './notices/notices.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ResultsModule } from './results/results.module.js';
import { RoutineModule } from './routine/routine.module.js';
import { StorageModule } from './storage/storage.module.js';
import { StudentsModule } from './students/students.module.js';
import { TeachersModule } from './teachers/teachers.module.js';
import { VerificationModule } from './verification/verification.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      load: [securityConfig, storageConfig],
    }),
    LoggerModule.forRootAsync(createPinoLoggerConfig()),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    PrismaModule,
    AuditModule,
    AuthModule,
    HealthModule,
    StorageModule,
    AcademicsModule,
    VerificationModule,
    StudentsModule,
    TeachersModule,
    RoutineModule,
    AttendanceModule,
    NoticesModule,
    NotificationsModule,
    MaterialsModule,
    AssignmentsModule,
    ResultsModule,
  ],
})
export class AppModule {}
