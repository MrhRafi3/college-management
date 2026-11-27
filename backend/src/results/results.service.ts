import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import {
  AccountStatus,
  ExamStatus,
  NotificationCategory,
  Prisma,
} from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PERMISSIONS, SYSTEM_ROLES } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateExamDto,
  CreateGradingScaleDto,
  QueryExamsDto,
  SubmitExamMarksDto,
} from './dto/results.dto.js';

const EXAM_INCLUDE = {
  program: { select: { id: true, code: true, name: true, degreeLevel: true } },
  department: { select: { id: true, code: true, name: true } },
  session: { select: { id: true, code: true, name: true } },
  term: { select: { id: true, name: true, sequenceOrder: true } },
  batch: { select: { id: true, code: true, name: true } },
  section: { select: { id: true, code: true, name: true } },
  subject: { select: { id: true, code: true, name: true } },
  gradingScale: {
    include: { bands: { orderBy: { minPercentage: 'desc' } } },
  },
  components: { orderBy: { sequenceOrder: 'asc' } },
} satisfies Prisma.ExamInclude;

@Injectable()
export class ResultsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createGradingScale(actorUserId: string, dto: CreateGradingScaleDto) {
    const program = await this.prisma.program.findUnique({
      where: { id: dto.programId },
      select: { id: true },
    });
    if (!program) throw new NotFoundException('Program not found');

    for (const band of dto.bands) {
      if (band.minPercentage > band.maxPercentage) {
        throw new BadRequestException(
          `Band ${band.letterGrade}: minPercentage cannot exceed maxPercentage`,
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const scale = await tx.gradingScale.create({
        data: {
          programId: dto.programId,
          name: dto.name.trim(),
          bands: {
            create: dto.bands.map((b) => ({
              minPercentage: new Prisma.Decimal(b.minPercentage),
              maxPercentage: new Prisma.Decimal(b.maxPercentage),
              letterGrade: b.letterGrade.trim(),
              gradePoint: new Prisma.Decimal(b.gradePoint),
            })),
          },
        },
        include: {
          program: { select: { id: true, code: true, name: true } },
          bands: { orderBy: { minPercentage: 'desc' } },
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'GRADING_SCALE_CREATED',
          entityType: 'grading_scale',
          entityId: scale.id,
          metadata: { programId: dto.programId, name: scale.name },
        },
        tx,
      );

      return scale;
    });
  }

  async listGradingScales(programId?: string) {
    return this.prisma.gradingScale.findMany({
      where: { programId: programId || undefined, isActive: true },
      include: {
        program: { select: { id: true, code: true, name: true } },
        bands: { orderBy: { minPercentage: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createExam(actorUserId: string, dto: CreateExamDto) {
    const componentNames = new Set<string>();
    for (const comp of dto.components) {
      const normalized = comp.name.trim().toLowerCase();
      if (componentNames.has(normalized)) {
        throw new BadRequestException(`Duplicate component name: ${comp.name}`);
      }
      componentNames.add(normalized);
    }

    return this.prisma.$transaction(async (tx) => {
      const offering = await tx.subjectOffering.findUnique({
        where: { id: dto.subjectOfferingId },
        include: {
          term: { include: { session: true } },
          section: { include: { batch: { include: { department: true } } } },
        },
      });
      if (!offering || !offering.isActive) {
        throw new NotFoundException('Active subject offering not found');
      }

      const programId = offering.section.batch.department.programId;
      if (dto.gradingScaleId) {
        const scale = await tx.gradingScale.findUnique({
          where: { id: dto.gradingScaleId },
          select: { id: true, programId: true, isActive: true },
        });
        if (!scale || !scale.isActive || scale.programId !== programId) {
          throw new BadRequestException(
            'Selected gradingScaleId does not belong to this offering program',
          );
        }
      }

      const exam = await tx.exam.create({
        data: {
          title: dto.title.trim(),
          programId,
          departmentId: offering.section.batch.departmentId,
          sessionId: offering.term.sessionId,
          termId: offering.termId,
          batchId: offering.section.batchId,
          sectionId: offering.sectionId,
          subjectOfferingId: offering.id,
          subjectId: offering.subjectId,
          gradingScaleId: dto.gradingScaleId ?? null,
          examDateUtc: dto.examDateUtc ? new Date(dto.examDateUtc) : null,
          venue: dto.venue?.trim() || null,
          status: ExamStatus.DRAFT,
          createdById: actorUserId,
          components: {
            create: dto.components.map((c, idx) => ({
              name: c.name.trim(),
              maxMarks: new Prisma.Decimal(c.maxMarks),
              sequenceOrder: c.sequenceOrder ?? idx + 1,
            })),
          },
        },
        include: EXAM_INCLUDE,
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'EXAM_CREATED',
          entityType: 'exam',
          entityId: exam.id,
          metadata: { subjectOfferingId: offering.id, title: exam.title },
        },
        tx,
      );

      return exam;
    });
  }

  async setExamStatus(actorUserId: string, examId: string, nextStatus: ExamStatus) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.exam.findUnique({
        where: { id: examId },
        include: { components: true },
      });
      if (!existing) throw new NotFoundException('Exam not found');

      if (nextStatus === ExamStatus.PUBLISHED && existing.components.length === 0) {
        throw new BadRequestException('Cannot publish an exam with zero components');
      }

      const now = new Date();
      const row = await tx.exam.update({
        where: { id: examId },
        data: {
          status: nextStatus,
          publishedAtUtc: nextStatus === ExamStatus.PUBLISHED ? now : existing.publishedAtUtc,
          archivedAtUtc: nextStatus === ExamStatus.ARCHIVED ? now : existing.archivedAtUtc,
        },
        include: EXAM_INCLUDE,
      });

      await this.auditService.record(
        {
          actorUserId,
          action: `EXAM_STATUS_${nextStatus}`,
          entityType: 'exam',
          entityId: examId,
        },
        tx,
      );

      return row;
    });

    if (nextStatus === ExamStatus.PUBLISHED) {
      void this.notifyExamPublished(updated.id, updated.sectionId, updated.title).catch(
        () => undefined,
      );
    }

    return updated;
  }

  private async notifyExamPublished(examId: string, sectionId: string, title: string) {
    const enrollments = await this.prisma.studentEnrollment.findMany({
      where: {
        sectionId,
        isActive: true,
        studentProfile: { user: { accountStatus: AccountStatus.VERIFIED, isActive: true } },
      },
      select: { studentProfile: { select: { userId: true } } },
    });

    await this.notificationsService.dispatchToUsers({
      recipientUserIds: enrollments.map((e) => e.studentProfile.userId),
      category: NotificationCategory.RESULT,
      type: 'EXAM_RESULT_PUBLISHED',
      title: 'Exam Results Published',
      body: `Results for "${title}" are now available.`,
      deepLinkRoute: '/student/results',
      metadata: { examId },
      idempotencyKeyPrefix: `exam:published:${examId}`,
    });
  }

  async submitMarks(actor: AuthenticatedUser, examId: string, dto: SubmitExamMarksDto) {
    const isAdmin =
      (actor.roles.includes(SYSTEM_ROLES.ADMIN) ||
        actor.roles.includes(SYSTEM_ROLES.SUPER_ADMIN)) &&
      actor.permissions.includes(PERMISSIONS.RESULT_PUBLISH);

    return this.prisma.$transaction(async (tx) => {
      const exam = await tx.exam.findUnique({
        where: { id: examId },
        include: { components: true },
      });
      if (!exam) throw new NotFoundException('Exam not found');

      if (exam.status === ExamStatus.PUBLISHED || exam.status === ExamStatus.ARCHIVED) {
        throw new ForbiddenException({
          code: 'EXAM_LOCKED_PUBLISHED',
          message: `Cannot modify marks when exam status is ${exam.status}`,
        });
      }

      if (!isAdmin) {
        const assignment = await tx.teacherAssignment.findFirst({
          where: {
            teacherProfile: { userId: actor.id, isActive: true },
            subjectOfferingId: exam.subjectOfferingId,
            isActive: true,
          },
        });
        if (!assignment) {
          throw new ForbiddenException('You are not assigned to enter marks for this exam');
        }
      }

      const componentById = new Map(exam.components.map((c) => [c.id, c]));
      const studentIds = [...new Set(dto.marks.map((m) => m.studentProfileId))];

      const enrolled = await tx.studentEnrollment.findMany({
        where: {
          sectionId: exam.sectionId,
          isActive: true,
          studentProfileId: { in: studentIds },
          studentProfile: {
            user: { accountStatus: AccountStatus.VERIFIED, isActive: true },
          },
        },
        select: { studentProfileId: true },
      });
      const enrolledSet = new Set(enrolled.map((e) => e.studentProfileId));
      if (enrolledSet.size !== studentIds.length) {
        throw new BadRequestException(
          'One or more students are not actively enrolled and verified in this exam section',
        );
      }

      for (const entry of dto.marks) {
        const comp = componentById.get(entry.examComponentId);
        if (!comp) {
          throw new BadRequestException(
            `Component ${entry.examComponentId} does not belong to exam`,
          );
        }
        const maxMarks = Number(comp.maxMarks);
        if (entry.marksObtained < 0 || entry.marksObtained > maxMarks) {
          throw new BadRequestException(`Marks for ${comp.name} must be between 0 and ${maxMarks}`);
        }

        await tx.examMark.upsert({
          where: {
            examComponentId_studentProfileId: {
              examComponentId: entry.examComponentId,
              studentProfileId: entry.studentProfileId,
            },
          },
          update: {
            marksObtained: new Prisma.Decimal(entry.marksObtained),
            remarks: entry.remarks?.trim() || null,
            enteredByUserId: actor.id,
          },
          create: {
            examId,
            examComponentId: entry.examComponentId,
            studentProfileId: entry.studentProfileId,
            marksObtained: new Prisma.Decimal(entry.marksObtained),
            remarks: entry.remarks?.trim() || null,
            enteredByUserId: actor.id,
          },
        });
      }

      await this.auditService.record(
        {
          actorUserId: actor.id,
          action: 'EXAM_MARKS_ENTERED',
          entityType: 'exam',
          entityId: examId,
          metadata: { markEntriesCount: dto.marks.length, isAdmin },
        },
        tx,
      );

      return { saved: dto.marks.length, examId };
    });
  }

  async listExamsAdmin(query: QueryExamsDto) {
    return this.prisma.exam.findMany({
      where: {
        programId: query.programId,
        departmentId: query.departmentId,
        termId: query.termId,
        sectionId: query.sectionId,
        status: query.status,
      },
      include: {
        ...EXAM_INCLUDE,
        _count: { select: { marks: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async listTeacherExams(userId: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const assigned = await this.prisma.teacherAssignment.findMany({
      where: { teacherProfileId: teacher.id, isActive: true },
      select: { subjectOfferingId: true },
    });
    const offeringIds = assigned.map((a) => a.subjectOfferingId);

    return this.prisma.exam.findMany({
      where: {
        subjectOfferingId: {
          in: offeringIds.length > 0 ? offeringIds : ['00000000-0000-0000-0000-000000000000'],
        },
      },
      include: EXAM_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getExamDetail(actor: AuthenticatedUser, examId: string) {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        ...EXAM_INCLUDE,
        marks: {
          include: {
            studentProfile: {
              select: { id: true, studentIdNumber: true, user: { select: { fullName: true } } },
            },
          },
        },
      },
    });
    if (!exam) throw new NotFoundException('Exam not found');

    const isAdmin =
      (actor.roles.includes(SYSTEM_ROLES.ADMIN) ||
        actor.roles.includes(SYSTEM_ROLES.SUPER_ADMIN)) &&
      (actor.permissions.includes(PERMISSIONS.REPORTS_READ) ||
        actor.permissions.includes(PERMISSIONS.RESULT_PUBLISH));

    if (!isAdmin) {
      const assigned = await this.prisma.teacherAssignment.findFirst({
        where: {
          teacherProfile: { userId: actor.id, isActive: true },
          subjectOfferingId: exam.subjectOfferingId,
          isActive: true,
        },
      });
      if (!assigned) {
        throw new ForbiddenException('You are not assigned to this exam');
      }
    }

    const enrollments = await this.prisma.studentEnrollment.findMany({
      where: {
        sectionId: exam.sectionId,
        isActive: true,
        studentProfile: { user: { accountStatus: AccountStatus.VERIFIED, isActive: true } },
      },
      select: {
        studentProfile: {
          select: { id: true, studentIdNumber: true, user: { select: { fullName: true } } },
        },
      },
      orderBy: { studentProfile: { studentIdNumber: 'asc' } },
    });

    return {
      exam,
      students: enrollments.map((e) => e.studentProfile),
    };
  }

  async getStudentPublishedResults(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true, sectionId: true },
    });
    if (!profile) throw new NotFoundException('Student profile not found');

    const exams = await this.prisma.exam.findMany({
      where: {
        sectionId: profile.sectionId,
        status: ExamStatus.PUBLISHED,
      },
      include: {
        ...EXAM_INCLUDE,
        marks: {
          where: { studentProfileId: profile.id },
        },
      },
      orderBy: [{ publishedAtUtc: 'desc' }, { createdAt: 'desc' }],
    });

    return exams.map((exam) => {
      const markByComp = new Map(exam.marks.map((m) => [m.examComponentId, m]));
      let totalMax = 0;
      let totalObtained = 0;
      let allEntered = exam.components.length > 0;

      const components = exam.components.map((comp) => {
        const max = Number(comp.maxMarks);
        totalMax += max;
        const mark = markByComp.get(comp.id);
        if (!mark) {
          allEntered = false;
        } else {
          totalObtained += Number(mark.marksObtained);
        }
        return {
          componentId: comp.id,
          name: comp.name,
          maxMarks: max,
          marksObtained: mark ? Number(mark.marksObtained) : null,
          remarks: mark?.remarks ?? null,
        };
      });

      const percentage =
        allEntered && totalMax > 0 ? Math.round((totalObtained / totalMax) * 10000) / 100 : null;

      let letterGrade: string | null = null;
      let gradePoint: number | null = null;
      const gradingConfigured = Boolean(exam.gradingScale && exam.gradingScale.bands.length > 0);

      if (gradingConfigured && percentage !== null && exam.gradingScale) {
        const matched = exam.gradingScale.bands.find(
          (b) => percentage >= Number(b.minPercentage) && percentage <= Number(b.maxPercentage),
        );
        if (matched) {
          letterGrade = matched.letterGrade;
          gradePoint = Number(matched.gradePoint);
        }
      }

      return {
        examId: exam.id,
        title: exam.title,
        publishedAtUtc: exam.publishedAtUtc,
        term: exam.term,
        subject: exam.subject,
        components,
        totalMaxMarks: totalMax,
        totalObtained: allEntered ? totalObtained : null,
        percentage,
        gradingConfigured,
        gradingScaleName: exam.gradingScale?.name ?? null,
        letterGrade,
        gradePoint,
      };
    });
  }

  async getStudentExamSchedule(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true, sectionId: true, termId: true },
    });
    if (!profile) throw new NotFoundException('Student profile not found');

    const exams = await this.prisma.exam.findMany({
      where: {
        sectionId: profile.sectionId,
        termId: profile.termId,
        status: ExamStatus.PUBLISHED,
      },
      include: EXAM_INCLUDE,
      orderBy: [{ examDateUtc: 'asc' }, { createdAt: 'desc' }],
    });

    return exams.map((exam) => ({
      id: exam.id,
      title: exam.title,
      examDateUtc: exam.examDateUtc,
      venue: exam.venue,
      publishedAtUtc: exam.publishedAtUtc,
      program: exam.program,
      department: exam.department,
      term: exam.term,
      section: exam.section,
      subject: exam.subject,
      components: exam.components.map((c) => ({
        id: c.id,
        name: c.name,
        maxMarks: Number(c.maxMarks),
        sequenceOrder: c.sequenceOrder,
      })),
    }));
  }
}
