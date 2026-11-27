import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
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
import {
  ProvisionTeacherDto,
  UpdateTeacherAssignmentsDto,
  UpdateTeacherPermissionsDto,
} from './dto/teachers.dto.js';
import { TeachersService } from './teachers.service.js';

@ApiTags('Teachers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Post('admin/teachers')
  @RequirePermissions(PERMISSIONS.TEACHER_MANAGE)
  provisionTeacher(@CurrentUser() actor: AuthenticatedUser, @Body() dto: ProvisionTeacherDto) {
    return this.teachersService.provisionTeacher(actor.id, dto);
  }

  @Get('admin/teachers')
  @RequirePermissions(PERMISSIONS.TEACHER_MANAGE)
  listTeachers() {
    return this.teachersService.listTeachers();
  }

  @Put('admin/teachers/:id/assignments')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TEACHER_MANAGE)
  updateAssignments(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTeacherAssignmentsDto,
  ) {
    return this.teachersService.updateAssignments(actor.id, id, dto);
  }

  @Put('admin/teachers/:id/permissions')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.TEACHER_MANAGE)
  updatePermissions(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTeacherPermissionsDto,
  ) {
    return this.teachersService.updatePermissions(actor.id, id, dto);
  }

  @Get('teachers/me/assignments')
  @RequirePermissions(PERMISSIONS.ROUTINE_READ)
  getMyAssignments(@CurrentUser() user: AuthenticatedUser) {
    return this.teachersService.getMyAssignments(user.id);
  }

  @Get('teachers/me/classes/:sectionId')
  @RequirePermissions(PERMISSIONS.ATTENDANCE_READ)
  getAssignedSectionStudents(
    @CurrentUser() user: AuthenticatedUser,
    @Param('sectionId', ParseUUIDPipe) sectionId: string,
  ) {
    return this.teachersService.getAssignedSectionStudents(user.id, sectionId);
  }

  @Get('students/me/teachers')
  @UseGuards(VerifiedStudentGuard)
  getStudentTeacherDirectory(
    @CurrentUser() user: AuthenticatedUser,
    @Query('departmentId') departmentId?: string,
    @Query('search') search?: string,
  ) {
    return this.teachersService.getStudentTeacherDirectory(user.id, { departmentId, search });
  }
}
