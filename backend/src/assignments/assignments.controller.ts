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
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { VerifiedStudentGuard } from '../auth/guards/verified-student.guard.js';
import { AssignmentStatus } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import { AssignmentsService } from './assignments.service.js';
import {
  CreateAssignmentDto,
  GradeSubmissionDto,
  QueryAssignmentsDto,
  ReviewSubmissionDto,
  SubmitAssignmentDto,
} from './dto/assignments.dto.js';

@ApiTags('Assignments')
@ApiBearerAuth()
@Controller()
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post('teachers/me/assignments')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_CREATE)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  createAssignment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAssignmentDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.assignmentsService.createAssignment(user.id, dto, file);
  }

  @Get('teachers/me/assignments/list')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_CREATE)
  listTeacherAssignments(
    @CurrentUser() user: AuthenticatedUser,
    @Query('subjectOfferingId') subjectOfferingId?: string,
  ) {
    return this.assignmentsService.listTeacherAssignments(user.id, subjectOfferingId);
  }

  @Post('teachers/me/assignments/:id/publish')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_CREATE)
  publishAssignment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.assignmentsService.setAssignmentStatus(user.id, id, AssignmentStatus.PUBLISHED);
  }

  @Post('teachers/me/assignments/:id/archive')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_CREATE)
  archiveAssignment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.assignmentsService.setAssignmentStatus(user.id, id, AssignmentStatus.ARCHIVED);
  }

  @Get('teachers/me/assignments/:id/submissions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_GRADE)
  listTeacherSubmissions(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.assignmentsService.listSubmissionsForTeacher(user.id, id);
  }

  @Post('teachers/me/submissions/:submissionId/review')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_GRADE)
  reviewSubmission(
    @CurrentUser() user: AuthenticatedUser,
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @Body() dto: ReviewSubmissionDto,
  ) {
    return this.assignmentsService.reviewSubmission(user.id, submissionId, dto);
  }

  @Post('teachers/me/submissions/:submissionId/grade')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_GRADE)
  gradeSubmission(
    @CurrentUser() user: AuthenticatedUser,
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
    @Body() dto: GradeSubmissionDto,
  ) {
    return this.assignmentsService.gradeSubmission(user.id, submissionId, dto);
  }

  @Get('students/me/assignments')
  @UseGuards(JwtAuthGuard, VerifiedStudentGuard)
  listStudentAssignments(@CurrentUser() user: AuthenticatedUser) {
    return this.assignmentsService.listStudentAssignments(user.id);
  }

  @Post('students/me/assignments/:id/submit')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, VerifiedStudentGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  submitStudentAssignment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SubmitAssignmentDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.assignmentsService.submitStudentAssignment(user.id, id, dto, file);
  }

  @Get('admin/assignments')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_CREATE)
  listAdminAssignments(@Query() query: QueryAssignmentsDto) {
    return this.assignmentsService.listAdminAssignments(query);
  }

  @Get('assignments/submissions/:submissionId/download')
  @UseGuards(JwtAuthGuard)
  downloadSubmission(
    @CurrentUser() user: AuthenticatedUser,
    @Param('submissionId', ParseUUIDPipe) submissionId: string,
  ) {
    return this.assignmentsService.getAuthorizedSubmissionDownload(user, submissionId);
  }
}
