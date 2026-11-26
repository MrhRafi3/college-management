import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, Public, RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import { AcademicsService } from './academics.service.js';
import {
  CreateBatchDto,
  CreateDepartmentDto,
  CreateProgramDto,
  CreateSectionDto,
  CreateSessionDto,
  CreateSubjectDto,
  CreateSubjectOfferingDto,
  CreateTermDto,
  UpdateBatchDto,
  UpdateDepartmentDto,
  UpdateProgramDto,
  UpdateSectionDto,
  UpdateSessionDto,
  UpdateSubjectDto,
  UpdateSubjectOfferingDto,
  UpdateTermDto,
} from './dto/academics.dto.js';

@ApiTags('Academics')
@Controller()
export class AcademicsController {
  constructor(private readonly academicsService: AcademicsService) {}

  @Public()
  @Get('academics/catalog')
  getPublicCatalog() {
    return this.academicsService.getPublicCatalog();
  }

  @Get('admin/academics/overview')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  getAdminOverview() {
    return this.academicsService.getAdminOverview();
  }

  @Post('admin/academics/programs')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  createProgram(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateProgramDto) {
    return this.academicsService.createProgram(actor.id, dto);
  }

  @Patch('admin/academics/programs/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  updateProgram(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProgramDto,
  ) {
    return this.academicsService.updateProgram(actor.id, id, dto);
  }

  @Post('admin/academics/departments')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  createDepartment(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateDepartmentDto) {
    return this.academicsService.createDepartment(actor.id, dto);
  }

  @Patch('admin/academics/departments/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  updateDepartment(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDepartmentDto,
  ) {
    return this.academicsService.updateDepartment(actor.id, id, dto);
  }

  @Post('admin/academics/sessions')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  createSession(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateSessionDto) {
    return this.academicsService.createSession(actor.id, dto);
  }

  @Patch('admin/academics/sessions/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  updateSession(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSessionDto,
  ) {
    return this.academicsService.updateSession(actor.id, id, dto);
  }

  @Post('admin/academics/terms')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  createTerm(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateTermDto) {
    return this.academicsService.createTerm(actor.id, dto);
  }

  @Patch('admin/academics/terms/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  updateTerm(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTermDto,
  ) {
    return this.academicsService.updateTerm(actor.id, id, dto);
  }

  @Post('admin/academics/batches')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  createBatch(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateBatchDto) {
    return this.academicsService.createBatch(actor.id, dto);
  }

  @Patch('admin/academics/batches/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  updateBatch(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBatchDto,
  ) {
    return this.academicsService.updateBatch(actor.id, id, dto);
  }

  @Post('admin/academics/sections')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  createSection(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateSectionDto) {
    return this.academicsService.createSection(actor.id, dto);
  }

  @Patch('admin/academics/sections/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  updateSection(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSectionDto,
  ) {
    return this.academicsService.updateSection(actor.id, id, dto);
  }

  @Post('admin/academics/subjects')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  createSubject(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateSubjectDto) {
    return this.academicsService.createSubject(actor.id, dto);
  }

  @Patch('admin/academics/subjects/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  updateSubject(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubjectDto,
  ) {
    return this.academicsService.updateSubject(actor.id, id, dto);
  }

  @Post('admin/academics/offerings')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  createOffering(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateSubjectOfferingDto) {
    return this.academicsService.createOffering(actor.id, dto);
  }

  @Patch('admin/academics/offerings/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiBearerAuth()
  updateOffering(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubjectOfferingDto,
  ) {
    return this.academicsService.updateOffering(actor.id, id, dto);
  }
}
