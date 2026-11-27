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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { VerifiedStudentGuard } from '../auth/guards/verified-student.guard.js';
import { ExamStatus } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import {
  CreateExamDto,
  CreateGradingScaleDto,
  QueryExamsDto,
  SubmitExamMarksDto,
} from './dto/results.dto.js';
import { ResultsService } from './results.service.js';

@ApiTags('Exams & Results')
@ApiBearerAuth()
@Controller()
export class ResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  @Post('admin/grading-scales')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESULT_PUBLISH)
  createGradingScale(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateGradingScaleDto) {
    return this.resultsService.createGradingScale(actor.id, dto);
  }

  @Get('admin/grading-scales')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  listGradingScales(@Query('programId') programId?: string) {
    return this.resultsService.listGradingScales(programId);
  }

  @Post('admin/exams')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESULT_PUBLISH)
  createExam(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateExamDto) {
    return this.resultsService.createExam(actor.id, dto);
  }

  @Get('admin/exams')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  listExamsAdmin(@Query() query: QueryExamsDto) {
    return this.resultsService.listExamsAdmin(query);
  }

  @Post('admin/exams/:id/review')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESULT_PUBLISH)
  moveToReview(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resultsService.setExamStatus(actor.id, id, ExamStatus.REVIEW);
  }

  @Post('admin/exams/:id/publish')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESULT_PUBLISH)
  publishExam(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resultsService.setExamStatus(actor.id, id, ExamStatus.PUBLISHED);
  }

  @Post('admin/exams/:id/archive')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESULT_PUBLISH)
  archiveExam(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resultsService.setExamStatus(actor.id, id, ExamStatus.ARCHIVED);
  }

  @Get('teachers/me/exams')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_GRADE)
  listTeacherExams(@CurrentUser() user: AuthenticatedUser) {
    return this.resultsService.listTeacherExams(user.id);
  }

  @Get('exams/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_GRADE)
  getExamDetail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resultsService.getExamDetail(user, id);
  }

  @Post('exams/:id/marks')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_GRADE)
  submitMarks(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SubmitExamMarksDto,
  ) {
    return this.resultsService.submitMarks(user, id, dto);
  }

  @Get('students/me/exams')
  @UseGuards(JwtAuthGuard, VerifiedStudentGuard)
  getStudentExams(@CurrentUser() user: AuthenticatedUser) {
    return this.resultsService.getStudentExamSchedule(user.id);
  }

  @Get('students/me/results')
  @UseGuards(JwtAuthGuard, VerifiedStudentGuard)
  getStudentResults(@CurrentUser() user: AuthenticatedUser) {
    return this.resultsService.getStudentPublishedResults(user.id);
  }
}
