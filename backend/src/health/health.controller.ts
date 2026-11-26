import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApiEnvelopeOkResponse } from '../common/dto/api-response.dto.js';
import { HealthStatusDto } from './dto/health-status.dto.js';
import { HealthService } from './health.service.js';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiEnvelopeOkResponse(HealthStatusDto)
  getHealth(): Promise<HealthStatusDto> {
    return this.healthService.check();
  }
}
