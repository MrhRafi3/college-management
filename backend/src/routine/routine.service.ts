import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import {
  AccountStatus,
  NotificationCategory,
  Prisma,
  RoutineExceptionType,
  RoutineStatus,
  Weekday,
} from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateRoutineEntryDto,
  CreateRoutineExceptionDto,
  QueryRoutineDto,
  UpdateRoutineEntryDto,
} from './dto/routine.dto.js';

function parseMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  return Number(hStr) * 60 + Number(mStr);
}

const JS_DAY_TO_WEEKDAY: Weekday[] = [
  Weekday.SUNDAY,
  Weekday.MONDAY,
  Weekday.TUESDAY,
  Weekday.WEDNESDAY,
  Weekday.THURSDAY,
  Weekday.FRIDAY,
  Weekday.SATURDAY,
];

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
  exceptions: {
    orderBy: { exceptionDate: 'asc' },
  },
} satisfies Prisma.RoutineEntryInclude;

@Injectable()
export class RoutineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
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

  async listExceptions(routineEntryId?: string) {
    return this.prisma.routineException.findMany({
      where: routineEntryId ? { routineEntryId } : undefined,
      include: {
        routineEntry: {
          include: {
            subject: { select: { id: true, code: true, name: true } },
            section: { select: { id: true, code: true, name: true } },
            teacherProfile: {
              select: { id: true, user: { select: { fullName: true } } },
            },
          },
        },
      },
      orderBy: [{ exceptionDate: 'asc' }, { createdAt: 'desc' }],
      take: 200,
    });
  }

  async createException(
    actorUserId: string,
    routineEntryId: string,
    dto: CreateRoutineExceptionDto,
  ) {
    const exceptionDate = new Date(`${dto.exceptionDate}T00:00:00.000Z`);
    if (Number.isNaN(exceptionDate.getTime())) {
      throw new BadRequestException('Invalid exceptionDate');
    }

    const { created, entry } = await this.prisma.$transaction(async (tx) => {
      const entry = await tx.routineEntry.findUnique({
        where: { id: routineEntryId },
        include: {
          section: { select: { name: true } },
          subject: { select: { code: true } },
          teacherProfile: { select: { userId: true } },
        },
      });
      if (!entry) {
        throw new NotFoundException('Routine entry not found');
      }
      if (entry.status === RoutineStatus.ARCHIVED) {
        throw new BadRequestException('Cannot add exception to an archived routine entry');
      }

      const duplicate = await tx.routineException.findUnique({
        where: { routineEntryId_exceptionDate: { routineEntryId, exceptionDate } },
      });
      if (duplicate) {
        throw new ConflictException({
          code: 'ROUTINE_EXCEPTION_EXISTS',
          message: `An exception already exists for this routine entry on ${dto.exceptionDate}`,
        });
      }

      let overrideStartTime: string | null = null;
      let overrideEndTime: string | null = null;
      let overrideStartMinute: number | null = null;
      let overrideEndMinute: number | null = null;
      let overrideRoom: string | null = null;

      if (dto.type === RoutineExceptionType.RESCHEDULED) {
        if (!dto.overrideStartTime || !dto.overrideEndTime) {
          throw new BadRequestException(
            'overrideStartTime and overrideEndTime are required for RESCHEDULED exceptions',
          );
        }
        overrideStartTime = dto.overrideStartTime;
        overrideEndTime = dto.overrideEndTime;
        overrideStartMinute = parseMinutes(overrideStartTime);
        overrideEndMinute = parseMinutes(overrideEndTime);
        if (overrideStartMinute >= overrideEndMinute) {
          throw new BadRequestException('overrideEndTime must be strictly after overrideStartTime');
        }
        overrideRoom = (dto.overrideRoom ?? entry.room).trim();
        const normalizedRoom = overrideRoom.toLowerCase();

        // Check other rescheduled exceptions on the same date
        const sameDateExceptions = await tx.routineException.findMany({
          where: {
            exceptionDate,
            type: RoutineExceptionType.RESCHEDULED,
            routineEntryId: { not: entry.id },
            overrideStartMinute: { lt: overrideEndMinute },
            overrideEndMinute: { gt: overrideStartMinute },
          },
          include: {
            routineEntry: {
              select: { sectionId: true, teacherProfileId: true },
            },
          },
        });
        for (const other of sameDateExceptions) {
          if (other.routineEntry.sectionId === entry.sectionId) {
            throw new ConflictException({
              code: 'ROUTINE_EXCEPTION_CONFLICT_SECTION',
              message: `Section already has a rescheduled class from ${other.overrideStartTime} to ${other.overrideEndTime} on ${dto.exceptionDate}`,
            });
          }
          if (other.routineEntry.teacherProfileId === entry.teacherProfileId) {
            throw new ConflictException({
              code: 'ROUTINE_EXCEPTION_CONFLICT_TEACHER',
              message: `Teacher already has a rescheduled class from ${other.overrideStartTime} to ${other.overrideEndTime} on ${dto.exceptionDate}`,
            });
          }
          if (other.overrideRoom?.trim().toLowerCase() === normalizedRoom) {
            throw new ConflictException({
              code: 'ROUTINE_EXCEPTION_CONFLICT_ROOM',
              message: `Room ${other.overrideRoom} is already reserved by a rescheduled class on ${dto.exceptionDate}`,
            });
          }
        }

        // Check recurring routine entries on that weekday (excluding entries cancelled on that date)
        const targetWeekday = JS_DAY_TO_WEEKDAY[exceptionDate.getUTCDay()];
        const recurring = await tx.routineEntry.findMany({
          where: {
            id: { not: entry.id },
            termId: entry.termId,
            weekday: targetWeekday,
            status: { in: [RoutineStatus.DRAFT, RoutineStatus.PUBLISHED] },
            startMinute: { lt: overrideEndMinute },
            endMinute: { gt: overrideStartMinute },
          },
          include: {
            exceptions: {
              where: { exceptionDate },
              select: { type: true },
            },
            subject: { select: { code: true } },
          },
        });

        for (const rec of recurring) {
          if (rec.exceptions.some((e) => e.type === RoutineExceptionType.CANCELLED)) {
            continue;
          }
          if (rec.sectionId === entry.sectionId) {
            throw new ConflictException({
              code: 'ROUTINE_CONFLICT_SECTION',
              message: `Section already has ${rec.subject.code} scheduled from ${rec.startTime} to ${rec.endTime}`,
            });
          }
          if (rec.teacherProfileId === entry.teacherProfileId) {
            throw new ConflictException({
              code: 'ROUTINE_CONFLICT_TEACHER',
              message: `Teacher is already scheduled (${rec.subject.code}) from ${rec.startTime} to ${rec.endTime}`,
            });
          }
          if (rec.room.trim().toLowerCase() === normalizedRoom) {
            throw new ConflictException({
              code: 'ROUTINE_CONFLICT_ROOM',
              message: `Room ${rec.room} is already occupied (${rec.subject.code}) from ${rec.startTime} to ${rec.endTime}`,
            });
          }
        }
      }

      const created = await tx.routineException.create({
        data: {
          routineEntryId,
          exceptionDate,
          type: dto.type,
          reason: dto.reason?.trim() || null,
          overrideStartTime,
          overrideEndTime,
          overrideStartMinute,
          overrideEndMinute,
          overrideRoom,
          createdById: actorUserId,
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'ROUTINE_EXCEPTION_CREATED',
          entityType: 'routine_exception',
          entityId: created.id,
          metadata: {
            routineEntryId,
            exceptionDate: dto.exceptionDate,
            type: dto.type,
          },
        },
        tx,
      );

      return { created, entry };
    });

    void this.notifyRoutineException(created, entry, dto.exceptionDate).catch(() => undefined);
    return created;
  }

  private async notifyRoutineException(
    exception: { id: string; type: RoutineExceptionType },
    entry: {
      sectionId: string;
      subject: { code: string };
      teacherProfile: { userId: string } | null;
    },
    exceptionDate: string,
  ) {
    const enrollments = await this.prisma.studentEnrollment.findMany({
      where: {
        sectionId: entry.sectionId,
        isActive: true,
        studentProfile: { user: { accountStatus: AccountStatus.VERIFIED, isActive: true } },
      },
      select: { studentProfile: { select: { userId: true } } },
    });

    const label =
      exception.type === RoutineExceptionType.CANCELLED ? 'Class Cancelled' : 'Class Rescheduled';
    const body = `${entry.subject.code} on ${exceptionDate} (${exception.type.toLowerCase()}).`;

    if (enrollments.length > 0) {
      await this.notificationsService.dispatchToUsers({
        recipientUserIds: enrollments.map((e) => e.studentProfile.userId),
        category: NotificationCategory.ROUTINE,
        type: `ROUTINE_${exception.type}`,
        title: label,
        body,
        deepLinkRoute: '/student/routine',
        metadata: { routineExceptionId: exception.id },
        idempotencyKeyPrefix: `routine:exception:${exception.id}`,
      });
    }

    if (entry.teacherProfile?.userId) {
      await this.notificationsService.dispatchToUsers({
        recipientUserIds: [entry.teacherProfile.userId],
        category: NotificationCategory.ROUTINE,
        type: `ROUTINE_${exception.type}`,
        title: label,
        body,
        deepLinkRoute: '/teacher/routine',
        metadata: { routineExceptionId: exception.id },
        idempotencyKeyPrefix: `routine:exception:${exception.id}`,
      });
    }
  }

  async deleteException(actorUserId: string, exceptionId: string) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.routineException.findUnique({
        where: { id: exceptionId },
      });
      if (!existing) {
        throw new NotFoundException('Routine exception not found');
      }

      await tx.routineException.delete({ where: { id: exceptionId } });

      await this.auditService.record(
        {
          actorUserId,
          action: 'ROUTINE_EXCEPTION_DELETED',
          entityType: 'routine_exception',
          entityId: exceptionId,
          metadata: { routineEntryId: existing.routineEntryId },
        },
        tx,
      );

      return { deleted: true, id: exceptionId };
    });
  }
}
