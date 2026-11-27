import {
  Body,
  Controller,
  Delete,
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
import { RoutineStatus } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import {
  CreateRoutineEntryDto,
  CreateRoutineExceptionDto,
  QueryRoutineDto,
  UpdateRoutineEntryDto,
} from './dto/routine.dto.js';
import { RoutineService } from './routine.service.js';

@ApiTags('Routine')
@ApiBearerAuth()
@Controller()
export class RoutineController {
  constructor(private readonly routineService: RoutineService) {}

  @Get('admin/routine')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_MANAGE)
  listAdmin(@Query() query: QueryRoutineDto) {
    return this.routineService.listAdmin(query);
  }

  @Post('admin/routine')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_MANAGE)
  create(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateRoutineEntryDto) {
    return this.routineService.createEntry(actor.id, dto);
  }

  @Patch('admin/routine/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_MANAGE)
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRoutineEntryDto,
  ) {
    return this.routineService.updateEntry(actor.id, id, dto);
  }

  @Post('admin/routine/:id/publish')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_MANAGE)
  publish(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.routineService.setStatus(actor.id, id, RoutineStatus.PUBLISHED);
  }

  @Post('admin/routine/:id/archive')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_MANAGE)
  archive(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.routineService.setStatus(actor.id, id, RoutineStatus.ARCHIVED);
  }

  @Get('admin/routine/exceptions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_MANAGE)
  listExceptions(@Query('routineEntryId') routineEntryId?: string) {
    return this.routineService.listExceptions(routineEntryId);
  }

  @Post('admin/routine/:id/exceptions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_MANAGE)
  createException(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateRoutineExceptionDto,
  ) {
    return this.routineService.createException(actor.id, id, dto);
  }

  @Delete('admin/routine/exceptions/:exceptionId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_MANAGE)
  deleteException(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('exceptionId', ParseUUIDPipe) exceptionId: string,
  ) {
    return this.routineService.deleteException(actor.id, exceptionId);
  }

  @Get('students/me/routine')
  @UseGuards(JwtAuthGuard, VerifiedStudentGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_READ)
  getStudentRoutine(@CurrentUser() user: AuthenticatedUser) {
    return this.routineService.getStudentRoutine(user.id);
  }

  @Get('teachers/me/routine')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ROUTINE_READ)
  getTeacherRoutine(@CurrentUser() user: AuthenticatedUser) {
    return this.routineService.getTeacherRoutine(user.id);
  }
}
