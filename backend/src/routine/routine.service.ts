import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { Prisma, RoutineStatus, Weekday } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateRoutineEntryDto,
  QueryRoutineDto,
  UpdateRoutineEntryDto,
} from './dto/routine.dto.js';

function parseMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  return Number(hStr) * 60 + Number(mStr);
}

const WEEKDAY_ORDER: Record<Weekday, number> = {
  SATURDAY: 0,
  SUNDAY: 1,
  MONDAY: 2,
  TUESDAY: 3,
  WEDNESDAY: 4,
  THURSDAY: 5,
  FRIDAY: 6,
};

const ROUTINE_INCLUDE = {
  subject: { select: { id: true, code: true, name: true } },
  department: { select: { id: true, code: true, name: true } },
  session: { select: { id: true, code: true, name: true } },
  term: { select: { id: true, name: true, sequenceOrder: true } },
  batch: { select: { id: true, code: true, name: true } },
  section: { select: { id: true, code: true, name: true } },
  teacherProfile: {
    select: {
      id: true,
      designation: true,
      user: { select: { id: true, fullName: true } },
    },
  },
} satisfies Prisma.RoutineEntryInclude;

@Injectable()
export class RoutineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private async assertNoScheduleConflict(
    tx: Prisma.TransactionClient,
    params: {
      excludeId?: string;
      termId: string;
      weekday: Weekday;
      startMinute: number;
      endMinute: number;
      sectionId: string;
      teacherProfileId: string;
      room: string;
    },
  ) {
    const candidates = await tx.routineEntry.findMany({
      where: {
        id: params.excludeId ? { not: params.excludeId } : undefined,
        termId: params.termId,
        weekday: params.weekday,
        status: { in: [RoutineStatus.DRAFT, RoutineStatus.PUBLISHED] },
        startMinute: { lt: params.endMinute },
        endMinute: { gt: params.startMinute },
      },
      include: {
        section: { select: { code: true, name: true } },
        subject: { select: { code: true } },
        teacherProfile: { select: { user: { select: { fullName: true } } } },
      },
    });

    const normalizedRoom = params.room.trim().toLowerCase();
    for (const existing of candidates) {
      if (existing.sectionId === params.sectionId) {
        throw new ConflictException({
          code: 'ROUTINE_CONFLICT_SECTION',
          message: `Section ${existing.section.name} already has ${existing.subject.code} scheduled from ${existing.startTime} to ${existing.endTime}`,
        });
      }
      if (existing.teacherProfileId === params.teacherProfileId) {
        throw new ConflictException({
          code: 'ROUTINE_CONFLICT_TEACHER',
          message: `Teacher ${existing.teacherProfile.user.fullName} is already scheduled (${existing.subject.code}) from ${existing.startTime} to ${existing.endTime}`,
        });
      }
      if (existing.room.trim().toLowerCase() === normalizedRoom) {
        throw new ConflictException({
          code: 'ROUTINE_CONFLICT_ROOM',
          message: `Room ${existing.room} is already occupied (${existing.subject.code}) from ${existing.startTime} to ${existing.endTime}`,
        });
      }
    }
  }

  async createEntry(actorUserId: string, dto: CreateRoutineEntryDto) {
    const startMinute = parseMinutes(dto.startTime);
    const endMinute = parseMinutes(dto.endTime);
    if (startMinute >= endMinute) {
      throw new BadRequestException('endTime must be strictly after startTime');
    }

    const room = dto.room.trim();

    return this.prisma.$transaction(async (tx) => {
      const offering = await tx.subjectOffering.findUnique({
        where: { id: dto.subjectOfferingId },
        include: {
          subject: true,
          term: { include: { session: true } },
          section: { include: { batch: { include: { department: true } } } },
        },
      });
      if (!offering || !offering.isActive) {
        throw new NotFoundException('Active subject offering not found');
      }

      if (offering.subject.departmentId !== offering.section.batch.departmentId) {
        throw new BadRequestException('Subject does not belong to section department');
      }

      const assignment = await tx.teacherAssignment.findFirst({
        where: {
          teacherProfileId: dto.teacherProfileId,
          subjectOfferingId: offering.id,
          isActive: true,
          teacherProfile: { isActive: true },
        },
      });
      if (!assignment) {
        throw new BadRequestException({
          code: 'TEACHER_NOT_ASSIGNED',
          message: 'Selected teacher is not actively assigned to this subject offering',
        });
      }

      await this.assertNoScheduleConflict(tx, {
        termId: offering.termId,
        weekday: dto.weekday,
        startMinute,
        endMinute,
        sectionId: offering.sectionId,
        teacherProfileId: dto.teacherProfileId,
        room,
      });

      const created = await tx.routineEntry.create({
        data: {
          subjectOfferingId: offering.id,
          sessionId: offering.term.sessionId,
          termId: offering.termId,
          departmentId: offering.section.batch.departmentId,
          batchId: offering.section.batchId,
          sectionId: offering.sectionId,
          subjectId: offering.subjectId,
          teacherProfileId: dto.teacherProfileId,
          weekday: dto.weekday,
          startTime: dto.startTime,
          endTime: dto.endTime,
          startMinute,
          endMinute,
          room,
          status: RoutineStatus.DRAFT,
        },
        include: ROUTINE_INCLUDE,
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'ROUTINE_ENTRY_CREATED',
          entityType: 'routine_entry',
          entityId: created.id,
          metadata: { weekday: dto.weekday, startTime: dto.startTime, endTime: dto.endTime, room },
        },
        tx,
      );

      return created;
    });
  }

  async updateEntry(actorUserId: string, id: string, dto: UpdateRoutineEntryDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.routineEntry.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException('Routine entry not found');
      }
      if (existing.status === RoutineStatus.ARCHIVED) {
        throw new BadRequestException('Archived routine entries cannot be edited');
      }

      const nextTeacherId = dto.teacherProfileId ?? existing.teacherProfileId;
      const nextWeekday = dto.weekday ?? existing.weekday;
      const nextStartTime = dto.startTime ?? existing.startTime;
      const nextEndTime = dto.endTime ?? existing.endTime;
      const nextRoom = (dto.room ?? existing.room).trim();
      const startMinute = parseMinutes(nextStartTime);
      const endMinute = parseMinutes(nextEndTime);
      if (startMinute >= endMinute) {
        throw new BadRequestException('endTime must be strictly after startTime');
      }

      if (dto.teacherProfileId) {
        const assignment = await tx.teacherAssignment.findFirst({
          where: {
            teacherProfileId: nextTeacherId,
            subjectOfferingId: existing.subjectOfferingId,
            isActive: true,
            teacherProfile: { isActive: true },
          },
        });
        if (!assignment) {
          throw new BadRequestException({
            code: 'TEACHER_NOT_ASSIGNED',
            message: 'Selected teacher is not actively assigned to this subject offering',
          });
        }
      }

      await this.assertNoScheduleConflict(tx, {
        excludeId: id,
        termId: existing.termId,
        weekday: nextWeekday,
        startMinute,
        endMinute,
        sectionId: existing.sectionId,
        teacherProfileId: nextTeacherId,
        room: nextRoom,
      });

      const updated = await tx.routineEntry.update({
        where: { id },
        data: {
          teacherProfileId: nextTeacherId,
          weekday: nextWeekday,
          startTime: nextStartTime,
          endTime: nextEndTime,
          startMinute,
          endMinute,
          room: nextRoom,
        },
        include: ROUTINE_INCLUDE,
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'ROUTINE_ENTRY_UPDATED',
          entityType: 'routine_entry',
          entityId: id,
        },
        tx,
      );

      return updated;
    });
  }

  async setStatus(actorUserId: string, id: string, status: RoutineStatus) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.routineEntry.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException('Routine entry not found');
      }

      const now = new Date();
      const updated = await tx.routineEntry.update({
        where: { id },
        data: {
          status,
          publishedAtUtc: status === RoutineStatus.PUBLISHED ? now : existing.publishedAtUtc,
          archivedAtUtc: status === RoutineStatus.ARCHIVED ? now : existing.archivedAtUtc,
        },
        include: ROUTINE_INCLUDE,
      });

      await this.auditService.record(
        {
          actorUserId,
          action:
            status === RoutineStatus.PUBLISHED
              ? 'ROUTINE_ENTRY_PUBLISHED'
              : 'ROUTINE_ENTRY_ARCHIVED',
          entityType: 'routine_entry',
          entityId: id,
        },
        tx,
      );

      return updated;
    });
  }

  async listAdmin(query: QueryRoutineDto) {
    const where: Prisma.RoutineEntryWhereInput = {};
    if (query.programId) where.department = { programId: query.programId };
    if (query.departmentId) where.departmentId = query.departmentId;
    if (query.sessionId) where.sessionId = query.sessionId;
    if (query.termId) where.termId = query.termId;
    if (query.batchId) where.batchId = query.batchId;
    if (query.sectionId) where.sectionId = query.sectionId;
    if (query.status) where.status = query.status;
    if (query.weekday) where.weekday = query.weekday;

    const entries = await this.prisma.routineEntry.findMany({
      where,
      include: ROUTINE_INCLUDE,
      take: 200,
    });

    return entries.sort(
      (a, b) =>
        WEEKDAY_ORDER[a.weekday] - WEEKDAY_ORDER[b.weekday] || a.startMinute - b.startMinute,
    );
  }

  async getStudentRoutine(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { sectionId: true, termId: true },
    });
    if (!profile) {
      throw new NotFoundException('Student profile not found');
    }

    const entries = await this.prisma.routineEntry.findMany({
      where: {
        sectionId: profile.sectionId,
        termId: profile.termId,
        status: RoutineStatus.PUBLISHED,
      },
      include: ROUTINE_INCLUDE,
    });

    return entries.sort(
      (a, b) =>
        WEEKDAY_ORDER[a.weekday] - WEEKDAY_ORDER[b.weekday] || a.startMinute - b.startMinute,
    );
  }

  async getTeacherRoutine(userId: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const entries = await this.prisma.routineEntry.findMany({
      where: {
        teacherProfileId: teacher.id,
        status: RoutineStatus.PUBLISHED,
      },
      include: ROUTINE_INCLUDE,
    });

    return entries.sort(
      (a, b) =>
        WEEKDAY_ORDER[a.weekday] - WEEKDAY_ORDER[b.weekday] || a.startMinute - b.startMinute,
    );
  }
}
