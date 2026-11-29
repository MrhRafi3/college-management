import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { AccountStatus, AttendanceStatus, Prisma } from '../generated/prisma/client.js';
import { PERMISSIONS, SYSTEM_ROLES } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CorrectAttendanceSessionDto,
  QueryAttendanceSessionsDto,
  SubmitAttendanceSessionDto,
} from './dto/attendance.dto.js';

function parseCalendarDate(yyyyMmDd: string): Date {
  const parsed = new Date(`${yyyyMmDd}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Invalid sessionDate');
  }
  return parsed;
}

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async submitSession(actorUserId: string, dto: SubmitAttendanceSessionDto) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const sessionDate = parseCalendarDate(dto.sessionDate);

    return this.prisma.$transaction(async (tx) => {
      const assignment = await tx.teacherAssignment.findFirst({
        where: {
          teacherProfileId: teacher.id,
          subjectOfferingId: dto.subjectOfferingId,
          isActive: true,
        },
        include: { subjectOffering: true },
      });
      if (!assignment) {
        throw new ForbiddenException({
          code: 'UNASSIGNED_OFFERING',
          message: 'You are not assigned to this subject offering',
        });
      }

      const duplicate = await tx.attendanceSession.findUnique({
        where: {
          subjectOfferingId_sessionDate: {
            subjectOfferingId: dto.subjectOfferingId,
            sessionDate,
          },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException({
          code: 'ATTENDANCE_SESSION_EXISTS',
          message:
            'An attendance session already exists for this subject offering and date. Use the correction workflow to update records.',
        });
      }

      const uniqueIds = [...new Set(dto.records.map((r) => r.studentProfileId))];
      if (uniqueIds.length !== dto.records.length) {
        throw new BadRequestException('Duplicate studentProfileId in attendance records');
      }

      const validEnrollments = await tx.studentEnrollment.findMany({
        where: {
          sectionId: assignment.sectionId,
          isActive: true,
          studentProfileId: { in: uniqueIds },
          studentProfile: {
            user: { accountStatus: AccountStatus.VERIFIED, isActive: true },
          },
        },
        select: { studentProfileId: true },
      });
      const validSet = new Set(validEnrollments.map((e) => e.studentProfileId));
      if (validSet.size !== uniqueIds.length) {
        throw new BadRequestException(
          'One or more students are not actively enrolled and verified in this section',
        );
      }

      const session = await tx.attendanceSession.create({
        data: {
          subjectOfferingId: dto.subjectOfferingId,
          sectionId: assignment.sectionId,
          teacherProfileId: teacher.id,
          sessionDate,
          notes: dto.notes?.trim() || null,
          createdById: actorUserId,
          lastModifiedById: actorUserId,
          records: {
            create: dto.records.map((r) => ({
              studentProfileId: r.studentProfileId,
              status: r.status,
              remarks: r.remarks?.trim() || null,
              markedById: actorUserId,
            })),
          },
        },
        include: {
          records: true,
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'ATTENDANCE_SESSION_SUBMITTED',
          entityType: 'attendance_session',
          entityId: session.id,
          metadata: {
            subjectOfferingId: dto.subjectOfferingId,
            sessionDate: dto.sessionDate,
            recordCount: dto.records.length,
          },
        },
        tx,
      );

      return session;
    });
  }

  async correctSession(
    actor: AuthenticatedUser,
    sessionId: string,
    dto: CorrectAttendanceSessionDto,
  ) {
    const isAdmin =
      actor.roles.includes(SYSTEM_ROLES.ADMIN) || actor.roles.includes(SYSTEM_ROLES.SUPER_ADMIN);

    return this.prisma.$transaction(async (tx) => {
      const session = await tx.attendanceSession.findUnique({
        where: { id: sessionId },
        include: { records: true },
      });
      if (!session) {
        throw new NotFoundException('Attendance session not found');
      }

      if (!isAdmin) {
        const teacher = await tx.teacherProfile.findUnique({
          where: { userId: actor.id },
          select: { id: true, isActive: true },
        });
        if (!teacher || !teacher.isActive) {
          throw new ForbiddenException('Active teacher profile is required');
        }
        const assignment = await tx.teacherAssignment.findFirst({
          where: {
            teacherProfileId: teacher.id,
            subjectOfferingId: session.subjectOfferingId,
            isActive: true,
          },
        });
        if (!assignment) {
          throw new ForbiddenException('You are not assigned to this attendance session');
        }
      } else if (!actor.permissions.includes(PERMISSIONS.ATTENDANCE_MANAGE)) {
        throw new ForbiddenException('Missing attendance.manage permission');
      }

      const uniqueIds = [...new Set(dto.records.map((record) => record.studentProfileId))];
      if (uniqueIds.length !== dto.records.length) {
        throw new BadRequestException('Duplicate studentProfileId in attendance records');
      }

      const validEnrollments = await tx.studentEnrollment.findMany({
        where: {
          sectionId: session.sectionId,
          isActive: true,
          studentProfileId: { in: uniqueIds },
          studentProfile: {
            user: { accountStatus: AccountStatus.VERIFIED, isActive: true },
          },
        },
        select: { studentProfileId: true },
      });
      if (validEnrollments.length !== uniqueIds.length) {
        throw new BadRequestException(
          'One or more students are not actively enrolled and verified in this section',
        );
      }

      const now = new Date();
      for (const rec of dto.records) {
        await tx.attendanceRecord.upsert({
          where: {
            attendanceSessionId_studentProfileId: {
              attendanceSessionId: sessionId,
              studentProfileId: rec.studentProfileId,
            },
          },
          update: {
            status: rec.status,
            remarks: rec.remarks?.trim() || null,
            markedById: actor.id,
            markedAtUtc: now,
          },
          create: {
            attendanceSessionId: sessionId,
            studentProfileId: rec.studentProfileId,
            status: rec.status,
            remarks: rec.remarks?.trim() || null,
            markedById: actor.id,
            markedAtUtc: now,
          },
        });
      }

      await tx.attendanceSession.update({
        where: { id: sessionId },
        data: { lastModifiedById: actor.id },
      });

      await this.auditService.record(
        {
          actorUserId: actor.id,
          action: 'ATTENDANCE_SESSION_CORRECTED',
          entityType: 'attendance_session',
          entityId: sessionId,
          metadata: {
            reason: dto.reason.trim(),
            updatedCount: dto.records.length,
            isAdminOversight: isAdmin,
          },
        },
        tx,
      );

      return tx.attendanceSession.findUnique({
        where: { id: sessionId },
        include: {
          records: {
            include: {
              studentProfile: {
                select: {
                  id: true,
                  studentIdNumber: true,
                  user: { select: { fullName: true } },
                },
              },
            },
          },
        },
      });
    });
  }

  async listTeacherSessions(userId: string, subjectOfferingId?: string) {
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
    const allowedOfferingIds = assignments.map((a) => a.subjectOfferingId);
    if (subjectOfferingId && !allowedOfferingIds.includes(subjectOfferingId)) {
      throw new ForbiddenException('You are not assigned to this subject offering');
    }

    const sessions = await this.prisma.attendanceSession.findMany({
      where: {
        subjectOfferingId: subjectOfferingId
          ? subjectOfferingId
          : {
              in:
                allowedOfferingIds.length > 0
                  ? allowedOfferingIds
                  : ['00000000-0000-0000-0000-000000000000'],
            },
      },
      orderBy: { sessionDate: 'desc' },
      take: 100,
      include: {
        subjectOffering: {
          select: {
            id: true,
            subject: { select: { code: true, name: true } },
            section: { select: { id: true, code: true, name: true } },
          },
        },
        records: { select: { status: true } },
      },
    });

    return sessions.map((s) => this.summarizeSession(s));
  }

  async listAdminSessions(query: QueryAttendanceSessionsDto) {
    const where: Prisma.AttendanceSessionWhereInput = {};
    if (query.subjectOfferingId) where.subjectOfferingId = query.subjectOfferingId;
    if (query.sectionId) where.sectionId = query.sectionId;
    if (query.departmentId) where.section = { batch: { departmentId: query.departmentId } };

    const sessions = await this.prisma.attendanceSession.findMany({
      where,
      orderBy: { sessionDate: 'desc' },
      take: 100,
      include: {
        teacherProfile: {
          select: { id: true, user: { select: { fullName: true } } },
        },
        subjectOffering: {
          select: {
            id: true,
            subject: { select: { code: true, name: true } },
            section: {
              select: {
                id: true,
                code: true,
                name: true,
                batch: {
                  select: { code: true, department: { select: { code: true, name: true } } },
                },
              },
            },
          },
        },
        records: { select: { status: true } },
      },
    });

    return sessions.map((s) => ({
      ...this.summarizeSession(s),
      teacherName: s.teacherProfile.user.fullName,
    }));
  }

  async getSessionDetail(actor: AuthenticatedUser, sessionId: string) {
    const session = await this.prisma.attendanceSession.findUnique({
      where: { id: sessionId },
      include: {
        teacherProfile: { select: { userId: true, user: { select: { fullName: true } } } },
        subjectOffering: {
          select: {
            id: true,
            subject: { select: { code: true, name: true } },
            section: { select: { id: true, code: true, name: true } },
          },
        },
        records: {
          include: {
            studentProfile: {
              select: {
                id: true,
                studentIdNumber: true,
                user: { select: { fullName: true } },
              },
            },
          },
          orderBy: { studentProfile: { studentIdNumber: 'asc' } },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('Attendance session not found');
    }

    const isAdmin =
      actor.roles.includes(SYSTEM_ROLES.ADMIN) || actor.roles.includes(SYSTEM_ROLES.SUPER_ADMIN);
    if (!isAdmin) {
      const assignment = await this.prisma.teacherAssignment.findFirst({
        where: {
          teacherProfile: { userId: actor.id, isActive: true },
          subjectOfferingId: session.subjectOfferingId,
          isActive: true,
        },
      });
      if (!assignment) {
        throw new ForbiddenException('You are not assigned to this attendance session');
      }
    }

    return session;
  }

  async getStudentSummary(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new NotFoundException('Student profile not found');
    }

    const records = await this.prisma.attendanceRecord.findMany({
      where: { studentProfileId: profile.id },
      orderBy: { attendanceSession: { sessionDate: 'desc' } },
      take: 250,
      include: {
        attendanceSession: {
          select: {
            id: true,
            sessionDate: true,
            subjectOfferingId: true,
            subjectOffering: {
              select: {
                subject: { select: { id: true, code: true, name: true } },
              },
            },
          },
        },
      },
    });

    const bySubject = new Map<
      string,
      {
        subjectOfferingId: string;
        subjectCode: string;
        subjectName: string;
        total: number;
        present: number;
        late: number;
        absent: number;
        excused: number;
      }
    >();

    let totalAll = 0;
    let attendedAll = 0;

    for (const rec of records) {
      const offId = rec.attendanceSession.subjectOfferingId;
      const sub = rec.attendanceSession.subjectOffering.subject;
      const bucket = bySubject.get(offId) ?? {
        subjectOfferingId: offId,
        subjectCode: sub.code,
        subjectName: sub.name,
        total: 0,
        present: 0,
        late: 0,
        absent: 0,
        excused: 0,
      };
      bucket.total += 1;
      totalAll += 1;
      if (rec.status === AttendanceStatus.PRESENT) {
        bucket.present += 1;
        attendedAll += 1;
      } else if (rec.status === AttendanceStatus.LATE) {
        bucket.late += 1;
        attendedAll += 1;
      } else if (rec.status === AttendanceStatus.EXCUSED) {
        bucket.excused += 1;
        attendedAll += 1;
      } else {
        bucket.absent += 1;
      }
      bySubject.set(offId, bucket);
    }

    const subjects = [...bySubject.values()].map((b) => ({
      ...b,
      percentage: b.total > 0 ? Math.round(((b.present + b.late + b.excused) / b.total) * 100) : 0,
    }));

    return {
      overall: {
        totalSessions: totalAll,
        attendedSessions: attendedAll,
        percentage: totalAll > 0 ? Math.round((attendedAll / totalAll) * 100) : 0,
      },
      subjects,
      recentRecords: records.slice(0, 30).map((r) => ({
        id: r.id,
        sessionDate: r.attendanceSession.sessionDate,
        subjectCode: r.attendanceSession.subjectOffering.subject.code,
        subjectName: r.attendanceSession.subjectOffering.subject.name,
        status: r.status,
        remarks: r.remarks,
      })),
    };
  }

  private summarizeSession<
    T extends {
      id: string;
      subjectOfferingId: string;
      sectionId: string;
      sessionDate: Date;
      notes: string | null;
      records: Array<{ status: AttendanceStatus }>;
      subjectOffering: unknown;
    },
  >(s: T) {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    for (const r of s.records) {
      if (r.status === AttendanceStatus.PRESENT) present += 1;
      else if (r.status === AttendanceStatus.ABSENT) absent += 1;
      else if (r.status === AttendanceStatus.LATE) late += 1;
      else excused += 1;
    }
    return {
      id: s.id,
      subjectOfferingId: s.subjectOfferingId,
      sectionId: s.sectionId,
      sessionDate: s.sessionDate,
      notes: s.notes,
      subjectOffering: s.subjectOffering,
      counts: { total: s.records.length, present, absent, late, excused },
    };
  }
}
