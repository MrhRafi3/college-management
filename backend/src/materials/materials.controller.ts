import {
  Body,
  Controller,
  Get,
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
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import {
  QueryMaterialsDto,
  UpdateStudyMaterialStatusDto,
  UploadStudyMaterialDto,
} from './dto/materials.dto.js';
import { MaterialsService } from './materials.service.js';

@ApiTags('Study Materials')
@ApiBearerAuth()
@Controller()
export class MaterialsController {
  constructor(private readonly materialsService: MaterialsService) {}

  @Post('teachers/me/materials')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESOURCE_MANAGE)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  uploadTeacherMaterial(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UploadStudyMaterialDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.materialsService.uploadTeacherMaterial(user.id, dto, file);
  }

  @Get('teachers/me/materials')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESOURCE_MANAGE)
  listTeacherMaterials(
    @CurrentUser() user: AuthenticatedUser,
    @Query('subjectOfferingId') subjectOfferingId?: string,
  ) {
    return this.materialsService.listTeacherMaterials(user.id, subjectOfferingId);
  }

  @Patch('teachers/me/materials/:id/status')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESOURCE_MANAGE)
  updateTeacherMaterialStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudyMaterialStatusDto,
  ) {
    return this.materialsService.updateTeacherMaterialStatus(user.id, id, dto.status);
  }

  @Get('students/me/materials')
  @UseGuards(JwtAuthGuard, VerifiedStudentGuard)
  listStudentMaterials(
    @CurrentUser() user: AuthenticatedUser,
    @Query('subjectOfferingId') subjectOfferingId?: string,
  ) {
    return this.materialsService.listStudentMaterials(user.id, subjectOfferingId);
  }

  @Get('admin/materials')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(PERMISSIONS.RESOURCE_MANAGE)
  listAdminMaterials(@Query() query: QueryMaterialsDto) {
    return this.materialsService.listAdminMaterials(query);
  }

  @Get('materials/:id/download')
  @UseGuards(JwtAuthGuard)
  getDownloadUrl(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.materialsService.getAuthorizedDownloadUrl(user, id);
  }
}
