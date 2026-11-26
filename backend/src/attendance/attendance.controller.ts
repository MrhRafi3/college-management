import {
  Body,
  Controller,
  Get,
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
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import { AttendanceService } from './attendance.service.js';
import {
  CorrectAttendanceSessionDto,
  QueryAttendanceSessionsDto,
  SubmitAttendanceSessionDto,
} from './dto/attendance.dto.js';

@ApiTags('Attendance')
@ApiBearerAuth()
@Controller()
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('teachers/me/attendance/sessions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ATTENDANCE_MANAGE)
  submitTeacherSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitAttendanceSessionDto,
  ) {
    return this.attendanceService.submitSession(user.id, dto);
  }

  @Get('teachers/me/attendance/sessions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ATTENDANCE_READ)
  listTeacherSessions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('subjectOfferingId') subjectOfferingId?: string,
  ) {
    return this.attendanceService.listTeacherSessions(user.id, subjectOfferingId);
  }

  @Get('admin/attendance/sessions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ATTENDANCE_READ)
  listAdminSessions(@Query() query: QueryAttendanceSessionsDto) {
    return this.attendanceService.listAdminSessions(query);
  }

  @Get('attendance/sessions/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ATTENDANCE_READ)
  getSessionDetail(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.attendanceService.getSessionDetail(user, id);
  }

  @Patch('attendance/sessions/:id/correct')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ATTENDANCE_MANAGE)
  correctSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CorrectAttendanceSessionDto,
  ) {
    return this.attendanceService.correctSession(user, id, dto);
  }

  @Get('students/me/attendance')
  @UseGuards(JwtAuthGuard, VerifiedStudentGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ATTENDANCE_READ)
  getStudentSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.attendanceService.getStudentSummary(user.id);
  }
}
