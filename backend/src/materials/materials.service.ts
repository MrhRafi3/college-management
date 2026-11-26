import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { MaterialStatus, Prisma } from '../generated/prisma/client.js';
import { PERMISSIONS, SYSTEM_ROLES } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { FileValidationService } from '../storage/file-validation.service.js';
import { STORAGE_PROVIDER, type StorageProvider } from '../storage/storage.interface.js';
import { generateObjectKey } from '../storage/storage-token.util.js';
import type { QueryMaterialsDto, UploadStudyMaterialDto } from './dto/materials.dto.js';

interface UploadedFileInput {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

const MATERIAL_PUBLIC_SELECT = {
  id: true,
  subjectOfferingId: true,
  departmentId: true,
  sectionId: true,
  subjectId: true,
  title: true,
  description: true,
  originalFilename: true,
  mimeType: true,
  sizeBytes: true,
  status: true,
  publishedAtUtc: true,
  createdAt: true,
  subject: { select: { id: true, code: true, name: true } },
  section: { select: { id: true, code: true, name: true } },
  department: { select: { id: true, code: true, name: true } },
  uploadedByUser: { select: { id: true, fullName: true } },
} satisfies Prisma.StudyMaterialSelect;

@Injectable()
export class MaterialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly fileValidation: FileValidationService,
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
  ) {}

  async uploadTeacherMaterial(
    actorUserId: string,
    dto: UploadStudyMaterialDto,
    file?: UploadedFileInput,
  ) {
    if (!file) {
      throw new BadRequestException('Study material file is required');
    }

    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const assignment = await this.prisma.teacherAssignment.findFirst({
      where: {
        teacherProfileId: teacher.id,
        subjectOfferingId: dto.subjectOfferingId,
        isActive: true,
      },
      include: {
        subjectOffering: {
          include: {
            section: { include: { batch: true } },
          },
        },
      },
    });
    if (!assignment) {
      throw new ForbiddenException({
        code: 'UNASSIGNED_OFFERING',
        message: 'You are not assigned to this subject offering',
      });
    }

    const validated = await this.fileValidation.validateBuffer({
      category: 'study_resource',
      buffer: file.buffer,
      originalFilename: file.originalname,
    });

    const objectKey = generateObjectKey('study_resource', validated.extension);
    await this.storageProvider.putObject({
      key: objectKey,
      body: file.buffer,
      contentType: validated.mimeType,
      sizeBytes: validated.sizeBytes,
    });

    const status = dto.status ?? MaterialStatus.PUBLISHED;
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.studyMaterial.create({
          data: {
            subjectOfferingId: assignment.subjectOfferingId,
            departmentId: assignment.subjectOffering.section.batch.departmentId,
            sectionId: assignment.sectionId,
            subjectId: assignment.subjectOffering.subjectId,
            uploadedByTeacherId: teacher.id,
            uploadedByUserId: actorUserId,
            title: dto.title.trim(),
            description: dto.description?.trim() || null,
            objectKey,
            originalFilename: file.originalname.slice(0, 255),
            mimeType: validated.mimeType,
            sizeBytes: validated.sizeBytes,
            status,
            publishedAtUtc: status === MaterialStatus.PUBLISHED ? new Date() : null,
          },
          select: MATERIAL_PUBLIC_SELECT,
        });

        await this.auditService.record(
          {
            actorUserId,
            action: 'STUDY_MATERIAL_UPLOADED',
            entityType: 'study_material',
            entityId: created.id,
            metadata: {
              subjectOfferingId: assignment.subjectOfferingId,
              mimeType: validated.mimeType,
              sizeBytes: validated.sizeBytes,
            },
          },
          tx,
        );

        return created;
      });
    } catch (error) {
      await this.storageProvider.deleteObject(objectKey).catch(() => undefined);
      throw error;
    }
  }

  async updateTeacherMaterialStatus(
    actorUserId: string,
    materialId: string,
    status: MaterialStatus,
  ) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const material = await this.prisma.studyMaterial.findUnique({ where: { id: materialId } });
    if (!material) throw new NotFoundException('Study material not found');

    const assignment = await this.prisma.teacherAssignment.findFirst({
      where: {
        teacherProfileId: teacher.id,
        subjectOfferingId: material.subjectOfferingId,
        isActive: true,
      },
    });
    if (!assignment) {
      throw new ForbiddenException('You are not assigned to this study material');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.studyMaterial.update({
        where: { id: materialId },
        data: {
          status,
          publishedAtUtc:
            status === MaterialStatus.PUBLISHED
              ? (material.publishedAtUtc ?? new Date())
              : material.publishedAtUtc,
        },
        select: MATERIAL_PUBLIC_SELECT,
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'STUDY_MATERIAL_STATUS_UPDATED',
          entityType: 'study_material',
          entityId: materialId,
          metadata: { status },
        },
        tx,
      );

      return updated;
    });
  }

  async listTeacherMaterials(userId: string, subjectOfferingId?: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const assignments = await this.prisma.teacherAssignment.findMany({
      where: { teacherProfileId: teacher.id, isActive: true },
      select: { subjectOfferingId: true },
    });
    const allowedIds = assignments.map((a) => a.subjectOfferingId);
    if (subjectOfferingId && !allowedIds.includes(subjectOfferingId)) {
      throw new ForbiddenException('You are not assigned to this subject offering');
    }

    return this.prisma.studyMaterial.findMany({
      where: {
        subjectOfferingId: subjectOfferingId
          ? subjectOfferingId
          : { in: allowedIds.length > 0 ? allowedIds : ['00000000-0000-0000-0000-000000000000'] },
      },
      select: MATERIAL_PUBLIC_SELECT,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async listStudentMaterials(userId: string, subjectOfferingId?: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { sectionId: true, termId: true },
    });
    if (!profile) throw new NotFoundException('Student profile not found');

    return this.prisma.studyMaterial.findMany({
      where: {
        sectionId: profile.sectionId,
        subjectOffering: { termId: profile.termId },
        subjectOfferingId: subjectOfferingId || undefined,
        status: MaterialStatus.PUBLISHED,
      },
      select: MATERIAL_PUBLIC_SELECT,
      orderBy: [{ publishedAtUtc: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });
  }

  async listAdminMaterials(query: QueryMaterialsDto) {
    return this.prisma.studyMaterial.findMany({
      where: {
        subjectOfferingId: query.subjectOfferingId,
        departmentId: query.departmentId,
        status: query.status,
      },
      select: MATERIAL_PUBLIC_SELECT,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getAuthorizedDownloadUrl(actor: AuthenticatedUser, materialId: string) {
    const material = await this.prisma.studyMaterial.findUnique({
      where: { id: materialId },
    });
    if (!material) {
      throw new NotFoundException('Study material not found');
    }

    const isAdmin =
      (actor.roles.includes(SYSTEM_ROLES.ADMIN) ||
        actor.roles.includes(SYSTEM_ROLES.SUPER_ADMIN)) &&
      actor.permissions.includes(PERMISSIONS.RESOURCE_MANAGE);

    if (!isAdmin) {
      if (actor.roles.includes(SYSTEM_ROLES.TEACHER)) {
        const assignment = await this.prisma.teacherAssignment.findFirst({
          where: {
            teacherProfile: { userId: actor.id, isActive: true },
            subjectOfferingId: material.subjectOfferingId,
            isActive: true,
          },
        });
        if (!assignment) {
          throw new ForbiddenException('You are not assigned to this study material');
        }
      } else if (actor.roles.includes(SYSTEM_ROLES.STUDENT)) {
        if (material.status !== MaterialStatus.PUBLISHED) {
          throw new ForbiddenException('This study material is not published');
        }
        const profile = await this.prisma.studentProfile.findUnique({
          where: { userId: actor.id },
          select: { sectionId: true, user: { select: { accountStatus: true } } },
        });
        if (
          !profile ||
          profile.user.accountStatus !== 'VERIFIED' ||
          profile.sectionId !== material.sectionId
        ) {
          throw new ForbiddenException('You are not enrolled in this section');
        }
      } else {
        throw new ForbiddenException('Access denied');
      }
    }

    const downloadUrl = await this.storageProvider.getSignedReadUrl(material.objectKey, {
      disposition: 'attachment',
      purpose: 'download',
    });

    return {
      downloadUrl,
      filename: material.originalFilename,
      mimeType: material.mimeType,
      sizeBytes: material.sizeBytes,
    };
  }
}
