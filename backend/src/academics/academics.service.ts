import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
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

@Injectable()
export class AcademicsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getPublicCatalog() {
    return this.loadHierarchy(true);
  }

  async getAdminOverview() {
    return this.loadHierarchy(false);
  }

  private async loadHierarchy(activeOnly: boolean) {
    const activeFilter = activeOnly ? { isActive: true } : undefined;
    const [
      institution,
      programs,
      departments,
      sessions,
      terms,
      batches,
      sections,
      subjects,
      offerings,
    ] = await Promise.all([
      this.prisma.institution.findFirst({ where: { isActive: true } }),
      this.prisma.program.findMany({ where: activeFilter, orderBy: { code: 'asc' } }),
      this.prisma.department.findMany({ where: activeFilter, orderBy: { code: 'asc' } }),
      this.prisma.academicSession.findMany({
        where: activeFilter,
        orderBy: [{ isCurrent: 'desc' }, { code: 'desc' }],
      }),
      this.prisma.academicTerm.findMany({
        where: activeFilter,
        orderBy: { sequenceOrder: 'asc' },
      }),
      this.prisma.batch.findMany({ where: activeFilter, orderBy: { code: 'asc' } }),
      this.prisma.section.findMany({ where: activeFilter, orderBy: { code: 'asc' } }),
      this.prisma.subject.findMany({ where: activeFilter, orderBy: { code: 'asc' } }),
      this.prisma.subjectOffering.findMany({
        where: activeFilter,
        include: {
          subject: { select: { id: true, code: true, name: true, departmentId: true } },
          term: { select: { id: true, name: true, sequenceOrder: true, sessionId: true } },
          section: { select: { id: true, code: true, name: true, batchId: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      institution,
      programs,
      departments,
      sessions,
      terms,
      batches,
      sections,
      subjects,
      offerings,
    };
  }

  async createProgram(actorUserId: string, dto: CreateProgramDto) {
    const institutionId =
      dto.institutionId ??
      (
        await this.prisma.institution.findFirst({
          where: { isActive: true },
          select: { id: true },
        })
      )?.id;

    if (!institutionId) {
      throw new NotFoundException('Active institution record not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.program.create({
        data: {
          institutionId,
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
          degreeLevel: dto.degreeLevel,
          durationTerms: dto.durationTerms ?? 8,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_PROGRAM_CREATED',
          entityType: 'program',
          entityId: created.id,
          metadata: { code: created.code },
        },
        tx,
      );
      return created;
    });
  }

  async updateProgram(actorUserId: string, id: string, dto: UpdateProgramDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.program.update({
        where: { id },
        data: {
          name: dto.name?.trim(),
          durationTerms: dto.durationTerms,
          isActive: dto.isActive,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_PROGRAM_UPDATED',
          entityType: 'program',
          entityId: updated.id,
        },
        tx,
      );
      return updated;
    });
  }

  async createDepartment(actorUserId: string, dto: CreateDepartmentDto) {
    const program = await this.prisma.program.findUnique({ where: { id: dto.programId } });
    if (!program) throw new NotFoundException('Program not found');

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.department.create({
        data: {
          programId: dto.programId,
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_DEPARTMENT_CREATED',
          entityType: 'department',
          entityId: created.id,
          metadata: { code: created.code, programId: dto.programId },
        },
        tx,
      );
      return created;
    });
  }

  async updateDepartment(actorUserId: string, id: string, dto: UpdateDepartmentDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.department.update({
        where: { id },
        data: { name: dto.name?.trim(), isActive: dto.isActive },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_DEPARTMENT_UPDATED',
          entityType: 'department',
          entityId: updated.id,
        },
        tx,
      );
      return updated;
    });
  }

  async createSession(actorUserId: string, dto: CreateSessionDto) {
    const program = await this.prisma.program.findUnique({ where: { id: dto.programId } });
    if (!program) throw new NotFoundException('Program not found');

    return this.prisma.$transaction(async (tx) => {
      if (dto.isCurrent) {
        await tx.academicSession.updateMany({
          where: { programId: dto.programId, isCurrent: true },
          data: { isCurrent: false },
        });
      }
      const created = await tx.academicSession.create({
        data: {
          programId: dto.programId,
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
          startDateUtc: dto.startDateUtc ? new Date(dto.startDateUtc) : undefined,
          endDateUtc: dto.endDateUtc ? new Date(dto.endDateUtc) : undefined,
          isCurrent: dto.isCurrent ?? false,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_SESSION_CREATED',
          entityType: 'academic_session',
          entityId: created.id,
        },
        tx,
      );
      return created;
    });
  }

  async updateSession(actorUserId: string, id: string, dto: UpdateSessionDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.academicSession.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('Academic session not found');

      if (dto.isCurrent) {
        await tx.academicSession.updateMany({
          where: { programId: existing.programId, isCurrent: true, id: { not: id } },
          data: { isCurrent: false },
        });
      }

      const updated = await tx.academicSession.update({
        where: { id },
        data: {
          name: dto.name?.trim(),
          isCurrent: dto.isCurrent,
          isActive: dto.isActive,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_SESSION_UPDATED',
          entityType: 'academic_session',
          entityId: updated.id,
        },
        tx,
      );
      return updated;
    });
  }

  async createTerm(actorUserId: string, dto: CreateTermDto) {
    const session = await this.prisma.academicSession.findUnique({ where: { id: dto.sessionId } });
    if (!session) throw new NotFoundException('Academic session not found');

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.academicTerm.create({
        data: {
          sessionId: dto.sessionId,
          name: dto.name.trim(),
          sequenceOrder: dto.sequenceOrder,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_TERM_CREATED',
          entityType: 'academic_term',
          entityId: created.id,
        },
        tx,
      );
      return created;
    });
  }

  async updateTerm(actorUserId: string, id: string, dto: UpdateTermDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.academicTerm.update({
        where: { id },
        data: { name: dto.name?.trim(), isActive: dto.isActive },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_TERM_UPDATED',
          entityType: 'academic_term',
          entityId: updated.id,
        },
        tx,
      );
      return updated;
    });
  }

  async createBatch(actorUserId: string, dto: CreateBatchDto) {
    const [department, term] = await Promise.all([
      this.prisma.department.findUnique({ where: { id: dto.departmentId } }),
      this.prisma.academicTerm.findUnique({
        where: { id: dto.termId },
        include: { session: true },
      }),
    ]);
    if (!department) throw new NotFoundException('Department not found');
    if (!term) throw new NotFoundException('Academic term not found');
    if (department.programId !== term.session.programId) {
      throw new BadRequestException('Department and Academic Term must belong to the same Program');
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.batch.create({
        data: {
          departmentId: dto.departmentId,
          termId: dto.termId,
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_BATCH_CREATED',
          entityType: 'batch',
          entityId: created.id,
        },
        tx,
      );
      return created;
    });
  }

  async updateBatch(actorUserId: string, id: string, dto: UpdateBatchDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.batch.update({
        where: { id },
        data: { name: dto.name?.trim(), isActive: dto.isActive },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_BATCH_UPDATED',
          entityType: 'batch',
          entityId: updated.id,
        },
        tx,
      );
      return updated;
    });
  }

  async createSection(actorUserId: string, dto: CreateSectionDto) {
    const batch = await this.prisma.batch.findUnique({ where: { id: dto.batchId } });
    if (!batch) throw new NotFoundException('Batch not found');

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.section.create({
        data: {
          batchId: dto.batchId,
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
          capacity: dto.capacity,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_SECTION_CREATED',
          entityType: 'section',
          entityId: created.id,
        },
        tx,
      );
      return created;
    });
  }

  async updateSection(actorUserId: string, id: string, dto: UpdateSectionDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.section.update({
        where: { id },
        data: {
          name: dto.name?.trim(),
          capacity: dto.capacity,
          isActive: dto.isActive,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_SECTION_UPDATED',
          entityType: 'section',
          entityId: updated.id,
        },
        tx,
      );
      return updated;
    });
  }

  async createSubject(actorUserId: string, dto: CreateSubjectDto) {
    const department = await this.prisma.department.findUnique({ where: { id: dto.departmentId } });
    if (!department) throw new NotFoundException('Department not found');

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.subject.create({
        data: {
          departmentId: dto.departmentId,
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
          creditHours: dto.creditHours,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_SUBJECT_CREATED',
          entityType: 'subject',
          entityId: created.id,
        },
        tx,
      );
      return created;
    });
  }

  async updateSubject(actorUserId: string, id: string, dto: UpdateSubjectDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.subject.update({
        where: { id },
        data: {
          name: dto.name?.trim(),
          creditHours: dto.creditHours,
          isActive: dto.isActive,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_SUBJECT_UPDATED',
          entityType: 'subject',
          entityId: updated.id,
        },
        tx,
      );
      return updated;
    });
  }

  async createOffering(actorUserId: string, dto: CreateSubjectOfferingDto) {
    const [subject, term, section] = await Promise.all([
      this.prisma.subject.findUnique({
        where: { id: dto.subjectId },
        include: { department: true },
      }),
      this.prisma.academicTerm.findUnique({
        where: { id: dto.termId },
        include: { session: true },
      }),
      this.prisma.section.findUnique({
        where: { id: dto.sectionId },
        include: { batch: true },
      }),
    ]);

    if (!subject) throw new NotFoundException('Subject not found');
    if (!term) throw new NotFoundException('Academic term not found');
    if (!section) throw new NotFoundException('Section not found');

    if (section.batch.termId !== term.id) {
      throw new BadRequestException('Section batch must belong to the target Academic Term');
    }
    if (section.batch.departmentId !== subject.departmentId) {
      throw new BadRequestException('Subject and Section must belong to the same Department');
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.subjectOffering.create({
        data: {
          subjectId: dto.subjectId,
          termId: dto.termId,
          sectionId: dto.sectionId,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_OFFERING_CREATED',
          entityType: 'subject_offering',
          entityId: created.id,
        },
        tx,
      );
      return created;
    });
  }

  async updateOffering(actorUserId: string, id: string, dto: UpdateSubjectOfferingDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.subjectOffering.update({
        where: { id },
        data: { isActive: dto.isActive },
      });
      await this.auditService.record(
        {
          actorUserId,
          action: 'ACADEMIC_OFFERING_UPDATED',
          entityType: 'subject_offering',
          entityId: updated.id,
        },
        tx,
      );
      return updated;
    });
  }
}
