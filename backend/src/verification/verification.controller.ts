import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, Public, RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { VerificationDecisionStatus } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import {
  ApproveVerificationDto,
  RegisterStudentDto,
  RejectVerificationDto,
  ResubmitVerificationDto,
} from './dto/verification.dto.js';
import { VerificationService } from './verification.service.js';

@ApiTags('Verification')
@Controller()
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Public()
  @Post('auth/register/student')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('collegeIdImage', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  registerStudent(@Body() dto: RegisterStudentDto, @UploadedFile() file?: Express.Multer.File) {
    return this.verificationService.registerStudent(dto, file);
  }

  @Get('verification/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getOwnStatus(@CurrentUser() user: AuthenticatedUser) {
    return this.verificationService.getOwnStatus(user.id);
  }

  @Post('verification/resubmit')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('collegeIdImage', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  resubmit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ResubmitVerificationDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.verificationService.resubmitVerification(user.id, dto, file);
  }

  @Get('admin/verifications')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.STUDENT_VERIFY)
  @ApiBearerAuth()
  @ApiQuery({ name: 'status', required: false, enum: VerificationDecisionStatus })
  listAdminRequests(@Query('status') status?: VerificationDecisionStatus) {
    return this.verificationService.listAdminRequests(status);
  }

  @Get('admin/verifications/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.STUDENT_VERIFY)
  @ApiBearerAuth()
  getAdminRequestDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.verificationService.getAdminRequestDetail(id);
  }

  @Post('admin/verifications/:id/under-review')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.STUDENT_VERIFY)
  @ApiBearerAuth()
  markUnderReview(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.verificationService.markUnderReview(actor.id, id);
  }

  @Post('admin/verifications/:id/approve')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.STUDENT_VERIFY)
  @ApiBearerAuth()
  approve(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApproveVerificationDto,
  ) {
    return this.verificationService.approveRequest(actor.id, id, dto);
  }

  @Post('admin/verifications/:id/reject')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.STUDENT_VERIFY)
  @ApiBearerAuth()
  reject(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectVerificationDto,
  ) {
    return this.verificationService.rejectRequest(actor.id, id, dto);
  }
}
