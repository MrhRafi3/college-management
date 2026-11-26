import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import { AuditService } from './audit.service.js';

@ApiTags('Admin Audit')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.AUDIT_READ)
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'entityType', required: false, type: String })
  @ApiOkResponse({ description: 'List recent sensitive audit log entries' })
  list(@Query('limit') limit?: string, @Query('entityType') entityType?: string) {
    const parsedLimit = limit ? Number(limit) : 50;
    return this.auditService.listRecent(
      Number.isFinite(parsedLimit) ? parsedLimit : 50,
      entityType?.trim() || undefined,
    );
  }
}
