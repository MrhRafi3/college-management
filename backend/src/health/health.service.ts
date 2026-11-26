import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { HealthStatusDto } from './dto/health-status.dto.js';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthStatusDto> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Database readiness check failed');
    }

    return {
      status: 'ok',
      database: 'up',
      timestampUtc: new Date().toISOString(),
      storageDriver: process.env.STORAGE_DRIVER === 's3' ? 's3' : 'local',
    };
  }
}
