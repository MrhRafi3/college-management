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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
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
  @ApiConsumes('multipart/form-data', 'application/json')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateNoticeDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.noticesService.createNotice(actor.id, dto, file);
  }

  @Patch('admin/notices/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.NOTICE_PUBLISH)
  @ApiConsumes('multipart/form-data', 'application/json')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateNoticeDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.noticesService.updateNotice(actor.id, id, dto, file);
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

  @Get('notices/:id/download')
  @UseGuards(JwtAuthGuard)
  downloadAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.noticesService.getAuthorizedAttachmentDownload(user, id);
  }
}
