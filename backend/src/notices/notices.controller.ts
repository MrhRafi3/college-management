import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { VerifiedStudentGuard } from '../auth/guards/verified-student.guard.js';
import { NoticeStatus } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import { CreateNoticeDto, QueryAdminNoticesDto, UpdateNoticeDto } from './dto/notices.dto.js';
import { NoticesService } from './notices.service.js';

@ApiTags('Notices')
@ApiBearerAuth()
@Controller()
export class NoticesController {
  constructor(private readonly noticesService: NoticesService) {}

  @Get('admin/notices')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.NOTICE_PUBLISH)
  listAdmin(@Query() query: QueryAdminNoticesDto) {
    return this.noticesService.listAdmin(query);
  }

  @Post('admin/notices')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.NOTICE_PUBLISH)
  create(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateNoticeDto) {
    return this.noticesService.createNotice(actor.id, dto);
  }

  @Patch('admin/notices/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.NOTICE_PUBLISH)
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateNoticeDto,
  ) {
    return this.noticesService.updateNotice(actor.id, id, dto);
  }

  @Post('admin/notices/:id/publish')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.NOTICE_PUBLISH)
  publish(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.noticesService.setStatus(actor.id, id, NoticeStatus.PUBLISHED);
  }

  @Post('admin/notices/:id/unpublish')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.NOTICE_PUBLISH)
  unpublish(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.noticesService.setStatus(actor.id, id, NoticeStatus.DRAFT);
  }

  @Post('admin/notices/:id/archive')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.NOTICE_PUBLISH)
  archive(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.noticesService.setStatus(actor.id, id, NoticeStatus.ARCHIVED);
  }

  @Get('students/me/notices')
  @UseGuards(JwtAuthGuard, VerifiedStudentGuard)
  getStudentFeed(@CurrentUser() user: AuthenticatedUser) {
    return this.noticesService.getStudentFeed(user.id);
  }

  @Get('teachers/me/notices')
  @UseGuards(JwtAuthGuard)
  getTeacherFeed(@CurrentUser() user: AuthenticatedUser) {
    return this.noticesService.getTeacherFeed(user.id);
  }
}
