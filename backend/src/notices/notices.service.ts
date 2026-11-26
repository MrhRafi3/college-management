import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import {
  NoticeAudienceType,
  NoticePriority,
  NoticeStatus,
  Prisma,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateNoticeDto, QueryAdminNoticesDto, UpdateNoticeDto } from './dto/notices.dto.js';

const PRIORITY_RANK: Record<NoticePriority, number> = {
  URGENT: 0,
  HIGH: 1,
  NORMAL: 2,
  LOW: 3,
};

const NOTICE_INCLUDE = {
  program: { select: { id: true, code: true, name: true } },
  department: { select: { id: true, code: true, name: true } },
  session: { select: { id: true, code: true, name: true } },
  batch: { select: { id: true, code: true, name: true } },
  section: { select: { id: true, code: true, name: true } },
  createdBy: { select: { id: true, fullName: true } },
} satisfies Prisma.NoticeInclude;

@Injectable()
export class NoticesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private async validateAudienceScope(
    audienceType: NoticeAudienceType,
    scope: {
      targetRole?: string | null;
      programId?: string | null;
      departmentId?: string | null;
      sessionId?: string | null;
      batchId?: string | null;
      sectionId?: string | null;
    },
  ) {
    switch (audienceType) {
      case NoticeAudienceType.INSTITUTION:
        return;
      case NoticeAudienceType.ROLE:
        if (scope.targetRole !== 'STUDENT' && scope.targetRole !== 'TEACHER') {
          throw new BadRequestException(
            'targetRole (STUDENT or TEACHER) is required for ROLE audience',
          );
        }
        return;
      case NoticeAudienceType.PROGRAM: {
        if (!scope.programId)
          throw new BadRequestException('programId is required for PROGRAM audience');
        const p = await this.prisma.program.findUnique({
          where: { id: scope.programId },
          select: { id: true },
        });
        if (!p) throw new BadRequestException('Target program not found');
        return;
      }
      case NoticeAudienceType.DEPARTMENT: {
        if (!scope.departmentId) {
          throw new BadRequestException('departmentId is required for DEPARTMENT audience');
        }
        const d = await this.prisma.department.findUnique({
          where: { id: scope.departmentId },
          select: { id: true },
        });
        if (!d) throw new BadRequestException('Target department not found');
        return;
      }
      case NoticeAudienceType.SESSION: {
        if (!scope.sessionId)
          throw new BadRequestException('sessionId is required for SESSION audience');
        const s = await this.prisma.academicSession.findUnique({
          where: { id: scope.sessionId },
          select: { id: true },
        });
        if (!s) throw new BadRequestException('Target academic session not found');
        return;
      }
      case NoticeAudienceType.BATCH: {
        if (!scope.batchId) throw new BadRequestException('batchId is required for BATCH audience');
        const b = await this.prisma.batch.findUnique({
          where: { id: scope.batchId },
          select: { id: true },
        });
        if (!b) throw new BadRequestException('Target batch not found');
        return;
      }
      case NoticeAudienceType.SECTION: {
        if (!scope.sectionId)
          throw new BadRequestException('sectionId is required for SECTION audience');
        const sec = await this.prisma.section.findUnique({
          where: { id: scope.sectionId },
          select: { id: true },
        });
        if (!sec) throw new BadRequestException('Target section not found');
        return;
      }
    }
  }

  async createNotice(actorUserId: string, dto: CreateNoticeDto) {
    const audienceType = dto.audienceType ?? NoticeAudienceType.INSTITUTION;
    await this.validateAudienceScope(audienceType, dto);

    const institution = await this.prisma.institution.findFirst({
      where: { isActive: true },
      select: { id: true },
    });
    if (!institution) {
      throw new NotFoundException('Active institution record not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.notice.create({
        data: {
          institutionId: institution.id,
          title: dto.title.trim(),
          body: dto.body.trim(),
          priority: dto.priority ?? NoticePriority.NORMAL,
          status: NoticeStatus.DRAFT,
          audienceType,
          targetRole: audienceType === NoticeAudienceType.ROLE ? dto.targetRole : null,
          programId: audienceType === NoticeAudienceType.PROGRAM ? dto.programId : null,
          departmentId: audienceType === NoticeAudienceType.DEPARTMENT ? dto.departmentId : null,
          sessionId: audienceType === NoticeAudienceType.SESSION ? dto.sessionId : null,
          batchId: audienceType === NoticeAudienceType.BATCH ? dto.batchId : null,
          sectionId: audienceType === NoticeAudienceType.SECTION ? dto.sectionId : null,
          expiresAtUtc: dto.expiresAtUtc ? new Date(dto.expiresAtUtc) : null,
          createdById: actorUserId,
        },
        include: NOTICE_INCLUDE,
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'NOTICE_CREATED',
          entityType: 'notice',
          entityId: created.id,
          metadata: { audienceType, priority: created.priority },
        },
        tx,
      );

      return created;
    });
  }

  async updateNotice(actorUserId: string, id: string, dto: UpdateNoticeDto) {
    const existing = await this.prisma.notice.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Notice not found');

    const audienceType = dto.audienceType ?? existing.audienceType;
    const scope = {
      targetRole: dto.targetRole ?? existing.targetRole,
      programId: dto.programId ?? existing.programId,
      departmentId: dto.departmentId ?? existing.departmentId,
      sessionId: dto.sessionId ?? existing.sessionId,
      batchId: dto.batchId ?? existing.batchId,
      sectionId: dto.sectionId ?? existing.sectionId,
    };
    await this.validateAudienceScope(audienceType, scope);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.notice.update({
        where: { id },
        data: {
          title: dto.title?.trim(),
          body: dto.body?.trim(),
          priority: dto.priority,
          audienceType,
          targetRole: audienceType === NoticeAudienceType.ROLE ? scope.targetRole : null,
          programId: audienceType === NoticeAudienceType.PROGRAM ? scope.programId : null,
          departmentId: audienceType === NoticeAudienceType.DEPARTMENT ? scope.departmentId : null,
          sessionId: audienceType === NoticeAudienceType.SESSION ? scope.sessionId : null,
          batchId: audienceType === NoticeAudienceType.BATCH ? scope.batchId : null,
          sectionId: audienceType === NoticeAudienceType.SECTION ? scope.sectionId : null,
          expiresAtUtc: dto.expiresAtUtc ? new Date(dto.expiresAtUtc) : undefined,
        },
        include: NOTICE_INCLUDE,
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'NOTICE_UPDATED',
          entityType: 'notice',
          entityId: id,
        },
        tx,
      );

      return updated;
    });
  }

  async setStatus(actorUserId: string, id: string, nextStatus: NoticeStatus) {
    const existing = await this.prisma.notice.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Notice not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.notice.update({
        where: { id },
        data: {
          status: nextStatus,
          publishedAtUtc:
            nextStatus === NoticeStatus.PUBLISHED
              ? new Date()
              : nextStatus === NoticeStatus.DRAFT
                ? null
                : existing.publishedAtUtc,
        },
        include: NOTICE_INCLUDE,
      });

      const action =
        nextStatus === NoticeStatus.PUBLISHED
          ? 'NOTICE_PUBLISHED'
          : nextStatus === NoticeStatus.DRAFT
            ? 'NOTICE_UNPUBLISHED'
            : 'NOTICE_ARCHIVED';
      await this.auditService.record(
        { actorUserId, action, entityType: 'notice', entityId: id },
        tx,
      );

      return updated;
    });
  }

  async listAdmin(query: QueryAdminNoticesDto) {
    return this.prisma.notice.findMany({
      where: {
        status: query.status,
        audienceType: query.audienceType,
      },
      include: NOTICE_INCLUDE,
      orderBy: [{ createdAt: 'desc' }],
      take: 100,
    });
  }

  async getStudentFeed(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: {
        programId: true,
        departmentId: true,
        sessionId: true,
        batchId: true,
        sectionId: true,
      },
    });
    if (!profile) throw new NotFoundException('Student profile not found');

    const now = new Date();
    const notices = await this.prisma.notice.findMany({
      where: {
        status: NoticeStatus.PUBLISHED,
        OR: [{ expiresAtUtc: null }, { expiresAtUtc: { gt: now } }],
        AND: [
          {
            OR: [
              { audienceType: NoticeAudienceType.INSTITUTION },
              { audienceType: NoticeAudienceType.ROLE, targetRole: 'STUDENT' },
              { audienceType: NoticeAudienceType.PROGRAM, programId: profile.programId },
              { audienceType: NoticeAudienceType.DEPARTMENT, departmentId: profile.departmentId },
              { audienceType: NoticeAudienceType.SESSION, sessionId: profile.sessionId },
              { audienceType: NoticeAudienceType.BATCH, batchId: profile.batchId },
              { audienceType: NoticeAudienceType.SECTION, sectionId: profile.sectionId },
            ],
          },
        ],
      },
      include: NOTICE_INCLUDE,
      orderBy: [{ publishedAtUtc: 'desc' }],
      take: 100,
    });

    return notices.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }

  async getTeacherFeed(userId: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      include: {
        department: { select: { id: true, programId: true } },
        assignments: {
          where: { isActive: true },
          select: {
            sectionId: true,
            section: { select: { batchId: true } },
          },
        },
      },
    });
    if (!teacher || !teacher.isActive) {
      return [];
    }

    const sectionIds = [...new Set(teacher.assignments.map((a) => a.sectionId))];
    const batchIds = [...new Set(teacher.assignments.map((a) => a.section.batchId))];
    const now = new Date();

    const notices = await this.prisma.notice.findMany({
      where: {
        status: NoticeStatus.PUBLISHED,
        OR: [{ expiresAtUtc: null }, { expiresAtUtc: { gt: now } }],
        AND: [
          {
            OR: [
              { audienceType: NoticeAudienceType.INSTITUTION },
              { audienceType: NoticeAudienceType.ROLE, targetRole: 'TEACHER' },
              { audienceType: NoticeAudienceType.PROGRAM, programId: teacher.department.programId },
              { audienceType: NoticeAudienceType.DEPARTMENT, departmentId: teacher.departmentId },
              ...(batchIds.length > 0
                ? [{ audienceType: NoticeAudienceType.BATCH, batchId: { in: batchIds } }]
                : []),
              ...(sectionIds.length > 0
                ? [{ audienceType: NoticeAudienceType.SECTION, sectionId: { in: sectionIds } }]
                : []),
            ],
          },
        ],
      },
      include: NOTICE_INCLUDE,
      orderBy: [{ publishedAtUtc: 'desc' }],
      take: 100,
    });

    return notices.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }
}
