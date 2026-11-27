import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import {
  AccountStatus,
  AssignmentStatus,
  NotificationCategory,
  Prisma,
  SubmissionStatus,
} from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PERMISSIONS, SYSTEM_ROLES } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { FileValidationService } from '../storage/file-validation.service.js';
import { STORAGE_PROVIDER, type StorageProvider } from '../storage/storage.interface.js';
import { generateObjectKey } from '../storage/storage-token.util.js';
import type {
  CreateAssignmentDto,
  GradeSubmissionDto,
  QueryAssignmentsDto,
  ReviewSubmissionDto,
  SubmitAssignmentDto,
} from './dto/assignments.dto.js';

interface UploadedFileInput {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

const ASSIGNMENT_PUBLIC_SELECT = {
  id: true,
  subjectOfferingId: true,
  teacherProfileId: true,
  title: true,
  instructions: true,
  dueAtUtc: true,
  maxMarks: true,
  allowResubmission: true,
  attachmentFilename: true,
  attachmentMimeType: true,
  attachmentSizeBytes: true,
  status: true,
  publishedAtUtc: true,
  createdAt: true,
  subjectOffering: {
    select: {
      id: true,
      subject: { select: { id: true, code: true, name: true } },
      section: { select: { id: true, code: true, name: true } },
      term: { select: { id: true, name: true } },
    },
  },
  teacherProfile: {
    select: { id: true, user: { select: { fullName: true } } },
  },
} satisfies Prisma.AssignmentSelect;

const SUBMISSION_PUBLIC_SELECT = {
  id: true,
  assignmentId: true,
  studentProfileId: true,
  textContent: true,
  attachmentFilename: true,
  attachmentMimeType: true,
  attachmentSizeBytes: true,
  status: true,
  attemptCount: true,
  submittedAtUtc: true,
  marksAwarded: true,
  feedback: true,
  gradedAtUtc: true,
  studentProfile: {
    select: {
      id: true,
      studentIdNumber: true,
      user: { select: { fullName: true } },
    },
  },
} satisfies Prisma.AssignmentSubmissionSelect;

@Injectable()
export class AssignmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly fileValidation: FileValidationService,
    private readonly notificationsService: NotificationsService,
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
  ) {}

  async createAssignment(actorUserId: string, dto: CreateAssignmentDto, file?: UploadedFileInput) {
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
    });
    if (!assignment) {
      throw new ForbiddenException({
        code: 'UNASSIGNED_OFFERING',
        message: 'You are not assigned to this subject offering',
      });
    }

    let attachmentObjectKey: string | null = null;
    let attachmentFilename: string | null = null;
    let attachmentMimeType: string | null = null;
    let attachmentSizeBytes: number | null = null;

    if (file) {
      const validated = await this.fileValidation.validateBuffer({
        category: 'assignment_submission',
        buffer: file.buffer,
        originalFilename: file.originalname,
      });
      attachmentObjectKey = generateObjectKey('assignment_submission', validated.extension);
      await this.storageProvider.putObject({
        key: attachmentObjectKey,
        body: file.buffer,
        contentType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
      });
      attachmentFilename = file.originalname.slice(0, 255);
      attachmentMimeType = validated.mimeType;
      attachmentSizeBytes = validated.sizeBytes;
    }

    const status = dto.status ?? AssignmentStatus.PUBLISHED;
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const row = await tx.assignment.create({
          data: {
            subjectOfferingId: dto.subjectOfferingId,
            teacherProfileId: teacher.id,
            title: dto.title.trim(),
            instructions: dto.instructions.trim(),
            dueAtUtc: new Date(dto.dueAtUtc),
            maxMarks: new Prisma.Decimal(dto.maxMarks),
            allowResubmission: dto.allowResubmission ?? false,
            attachmentObjectKey,
            attachmentFilename,
            attachmentMimeType,
            attachmentSizeBytes,
            status,
            publishedAtUtc: status === AssignmentStatus.PUBLISHED ? new Date() : null,
          },
          select: ASSIGNMENT_PUBLIC_SELECT,
        });

        await this.auditService.record(
          {
            actorUserId,
            action: 'ASSIGNMENT_CREATED',
            entityType: 'assignment',
            entityId: row.id,
            metadata: { subjectOfferingId: dto.subjectOfferingId, status },
          },
          tx,
        );

        return row;
      });

      if (status === AssignmentStatus.PUBLISHED) {
        void this.notifyAssignmentPublished(created.id, dto.subjectOfferingId, created.title).catch(
          () => undefined,
        );
      }

      return created;
    } catch (error) {
      if (attachmentObjectKey) {
        await this.storageProvider.deleteObject(attachmentObjectKey).catch(() => undefined);
      }
      throw error;
    }
  }

  async setAssignmentStatus(actorUserId: string, id: string, status: AssignmentStatus) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const existing = await this.prisma.assignment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Assignment not found');

    const assigned = await this.prisma.teacherAssignment.findFirst({
      where: {
        teacherProfileId: teacher.id,
        subjectOfferingId: existing.subjectOfferingId,
        isActive: true,
      },
    });
    if (!assigned) {
      throw new ForbiddenException('You are not assigned to this assignment');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.assignment.update({
        where: { id },
        data: {
          status,
          publishedAtUtc:
            status === AssignmentStatus.PUBLISHED
              ? (existing.publishedAtUtc ?? new Date())
              : existing.publishedAtUtc,
        },
        select: ASSIGNMENT_PUBLIC_SELECT,
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'ASSIGNMENT_STATUS_UPDATED',
          entityType: 'assignment',
          entityId: id,
          metadata: { status },
        },
        tx,
      );

      return row;
    });

    if (existing.status !== AssignmentStatus.PUBLISHED && status === AssignmentStatus.PUBLISHED) {
      void this.notifyAssignmentPublished(
        updated.id,
        existing.subjectOfferingId,
        updated.title,
      ).catch(() => undefined);
    }

    return updated;
  }

  async listTeacherAssignments(userId: string, subjectOfferingId?: string) {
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
    const allowedIds = assigned.map((a) => a.subjectOfferingId);
    if (subjectOfferingId && !allowedIds.includes(subjectOfferingId)) {
      throw new ForbiddenException('You are not assigned to this subject offering');
    }

    return this.prisma.assignment.findMany({
      where: {
        subjectOfferingId: subjectOfferingId
          ? subjectOfferingId
          : { in: allowedIds.length > 0 ? allowedIds : ['00000000-0000-0000-0000-000000000000'] },
      },
      select: {
        ...ASSIGNMENT_PUBLIC_SELECT,
        _count: { select: { submissions: true } },
      },
      orderBy: { dueAtUtc: 'desc' },
      take: 100,
    });
  }

  async listSubmissionsForTeacher(userId: string, assignmentId: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
      select: ASSIGNMENT_PUBLIC_SELECT,
    });
    if (!assignment) throw new NotFoundException('Assignment not found');

    const assigned = await this.prisma.teacherAssignment.findFirst({
      where: {
        teacherProfileId: teacher.id,
        subjectOfferingId: assignment.subjectOfferingId,
        isActive: true,
      },
    });
    if (!assigned) {
      throw new ForbiddenException('You are not assigned to this assignment');
    }

    const submissions = await this.prisma.assignmentSubmission.findMany({
      where: { assignmentId },
      select: SUBMISSION_PUBLIC_SELECT,
      orderBy: { submittedAtUtc: 'desc' },
    });

    return { assignment, submissions };
  }

  async reviewSubmission(userId: string, submissionId: string, dto: ReviewSubmissionDto) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: { assignment: true },
    });
    if (!submission) throw new NotFoundException('Submission not found');

    const assigned = await this.prisma.teacherAssignment.findFirst({
      where: {
        teacherProfileId: teacher.id,
        subjectOfferingId: submission.assignment.subjectOfferingId,
        isActive: true,
      },
    });
    if (!assigned) {
      throw new ForbiddenException('You are not assigned to review this submission');
    }

    if (submission.status === SubmissionStatus.GRADED) {
      throw new ConflictException({
        code: 'ALREADY_GRADED',
        message: 'Graded submissions cannot be moved back to review',
      });
    }

    if (
      dto.status === SubmissionStatus.RETURNED_FOR_REVISION &&
      (!dto.feedback || dto.feedback.trim().length === 0)
    ) {
      throw new BadRequestException(
        'Feedback is required when returning a submission for revision',
      );
    }

    const nextStatus =
      dto.status === SubmissionStatus.RETURNED_FOR_REVISION
        ? SubmissionStatus.RETURNED_FOR_REVISION
        : SubmissionStatus.UNDER_REVIEW;

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.assignmentSubmission.update({
        where: { id: submissionId },
        data: {
          status: nextStatus,
          feedback: dto.feedback?.trim() ?? submission.feedback,
        },
        select: SUBMISSION_PUBLIC_SELECT,
      });

      await this.auditService.record(
        {
          actorUserId: userId,
          action:
            nextStatus === SubmissionStatus.RETURNED_FOR_REVISION
              ? 'ASSIGNMENT_SUBMISSION_RETURNED'
              : 'ASSIGNMENT_SUBMISSION_UNDER_REVIEW',
          entityType: 'assignment_submission',
          entityId: submissionId,
          metadata: { assignmentId: submission.assignmentId, status: nextStatus },
        },
        tx,
      );

      return updated;
    });

    if (nextStatus === SubmissionStatus.RETURNED_FOR_REVISION) {
      void this.notifySubmissionStudent(
        submission.studentProfileId,
        'ASSIGNMENT_RETURNED',
        'Assignment Returned for Revision',
        `${submission.assignment.title} requires revision.`,
        `submission:returned:${submissionId}:${Date.now()}`,
        { assignmentId: submission.assignmentId, submissionId },
      ).catch(() => undefined);
    }

    return result;
  }

  async gradeSubmission(userId: string, submissionId: string, dto: GradeSubmissionDto) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });
    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: { assignment: true },
    });
    if (!submission) throw new NotFoundException('Submission not found');

    const assigned = await this.prisma.teacherAssignment.findFirst({
      where: {
        teacherProfileId: teacher.id,
        subjectOfferingId: submission.assignment.subjectOfferingId,
        isActive: true,
      },
    });
    if (!assigned) {
      throw new ForbiddenException('You are not assigned to grade this submission');
    }

    if (submission.status === SubmissionStatus.RETURNED_FOR_REVISION) {
      throw new ConflictException({
        code: 'AWAITING_RESUBMISSION',
        message: 'Submissions returned for revision must be resubmitted before grading',
      });
    }

    const maxMarks = Number(submission.assignment.maxMarks);
    if (dto.marksAwarded > maxMarks) {
      throw new BadRequestException(`marksAwarded cannot exceed maxMarks (${maxMarks})`);
    }

    const gradedResult = await this.prisma.$transaction(async (tx) => {
      const graded = await tx.assignmentSubmission.update({
        where: { id: submissionId },
        data: {
          marksAwarded: new Prisma.Decimal(dto.marksAwarded),
          feedback: dto.feedback?.trim() || null,
          status: SubmissionStatus.GRADED,
          gradedByUserId: userId,
          gradedAtUtc: new Date(),
        },
        select: SUBMISSION_PUBLIC_SELECT,
      });

      await this.auditService.record(
        {
          actorUserId: userId,
          action: 'ASSIGNMENT_SUBMISSION_GRADED',
          entityType: 'assignment_submission',
          entityId: submissionId,
          metadata: { marksAwarded: dto.marksAwarded, assignmentId: submission.assignmentId },
        },
        tx,
      );

      return graded;
    });

    void this.notifySubmissionStudent(
      submission.studentProfileId,
      'ASSIGNMENT_GRADED',
      'Assignment Graded',
      `Your submission for "${submission.assignment.title}" has been graded.`,
      `submission:graded:${submissionId}:${gradedResult.gradedAtUtc?.getTime() ?? ''}`,
      { assignmentId: submission.assignmentId, submissionId },
    ).catch(() => undefined);

    return gradedResult;
  }

  private async notifyAssignmentPublished(
    assignmentId: string,
    subjectOfferingId: string,
    title: string,
  ) {
    const offering = await this.prisma.subjectOffering.findUnique({
      where: { id: subjectOfferingId },
      select: { sectionId: true },
    });
    if (!offering) return;

    const enrollments = await this.prisma.studentEnrollment.findMany({
      where: {
        sectionId: offering.sectionId,
        isActive: true,
        studentProfile: { user: { accountStatus: AccountStatus.VERIFIED, isActive: true } },
      },
      select: { studentProfile: { select: { userId: true } } },
    });

    await this.notificationsService.dispatchToUsers({
      recipientUserIds: enrollments.map((e) => e.studentProfile.userId),
      category: NotificationCategory.ASSIGNMENT,
      type: 'ASSIGNMENT_PUBLISHED',
      title: 'New Assignment Posted',
      body: title,
      deepLinkRoute: '/student/assignments',
      metadata: { assignmentId },
      idempotencyKeyPrefix: `assignment:published:${assignmentId}`,
    });
  }

  private async notifySubmissionStudent(
    studentProfileId: string,
    type: string,
    title: string,
    body: string,
    idempotencyKeyPrefix: string,
    metadata: Record<string, unknown>,
  ) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { id: studentProfileId },
      select: { userId: true },
    });
    if (!profile) return;

    await this.notificationsService.dispatchToUsers({
      recipientUserIds: [profile.userId],
      category: NotificationCategory.ASSIGNMENT,
      type,
      title,
      body,
      deepLinkRoute: '/student/assignments',
      metadata,
      idempotencyKeyPrefix,
    });
  }

  async listStudentAssignments(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true, sectionId: true, termId: true },
    });
    if (!profile) throw new NotFoundException('Student profile not found');

    const assignments = await this.prisma.assignment.findMany({
      where: {
        status: AssignmentStatus.PUBLISHED,
        subjectOffering: {
          sectionId: profile.sectionId,
          termId: profile.termId,
          isActive: true,
        },
      },
      select: {
        ...ASSIGNMENT_PUBLIC_SELECT,
        submissions: {
          where: { studentProfileId: profile.id },
          select: SUBMISSION_PUBLIC_SELECT,
          take: 1,
        },
      },
      orderBy: { dueAtUtc: 'asc' },
      take: 100,
    });

    return assignments.map((a) => ({
      ...a,
      mySubmission: a.submissions[0] ?? null,
      submissions: undefined,
    }));
  }

  async submitStudentAssignment(
    userId: string,
    assignmentId: string,
    dto: SubmitAssignmentDto,
    file?: UploadedFileInput,
  ) {
    const textContent = dto.textContent?.trim() || null;
    if (!textContent && !file) {
      throw new BadRequestException('Provide textContent or attach a supported submission file');
    }

    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true, sectionId: true, termId: true },
    });
    if (!profile) throw new NotFoundException('Student profile not found');

    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: { subjectOffering: true },
    });
    if (!assignment) throw new NotFoundException('Assignment not found');

    if (
      assignment.status !== AssignmentStatus.PUBLISHED ||
      assignment.subjectOffering.sectionId !== profile.sectionId ||
      assignment.subjectOffering.termId !== profile.termId
    ) {
      throw new ForbiddenException('You are not eligible to submit to this assignment');
    }

    const now = new Date();
    const isLate = now > assignment.dueAtUtc;

    const existing = await this.prisma.assignmentSubmission.findUnique({
      where: {
        assignmentId_studentProfileId: {
          assignmentId,
          studentProfileId: profile.id,
        },
      },
    });
    if (existing) {
      if (existing.status === SubmissionStatus.GRADED) {
        throw new ConflictException({
          code: 'ALREADY_GRADED',
          message: 'Graded submissions cannot be overwritten',
        });
      }
      const canResubmit =
        assignment.allowResubmission || existing.status === SubmissionStatus.RETURNED_FOR_REVISION;
      if (!canResubmit) {
        throw new ConflictException({
          code: 'RESUBMISSION_NOT_ALLOWED',
          message: 'Resubmission is disabled for this assignment',
        });
      }
      if (isLate && existing.status !== SubmissionStatus.RETURNED_FOR_REVISION) {
        throw new BadRequestException({
          code: 'DEADLINE_PASSED',
          message: 'Assignment resubmission deadline has passed',
        });
      }
    }

    let attachmentObjectKey = existing?.attachmentObjectKey ?? null;
    let attachmentFilename = existing?.attachmentFilename ?? null;
    let attachmentMimeType = existing?.attachmentMimeType ?? null;
    let attachmentSizeBytes = existing?.attachmentSizeBytes ?? null;
    let uploadedKey: string | null = null;

    if (file) {
      const validated = await this.fileValidation.validateBuffer({
        category: 'assignment_submission',
        buffer: file.buffer,
        originalFilename: file.originalname,
      });
      uploadedKey = generateObjectKey('assignment_submission', validated.extension);
      await this.storageProvider.putObject({
        key: uploadedKey,
        body: file.buffer,
        contentType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
      });
      attachmentObjectKey = uploadedKey;
      attachmentFilename = file.originalname.slice(0, 255);
      attachmentMimeType = validated.mimeType;
      attachmentSizeBytes = validated.sizeBytes;
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const saved = existing
          ? await tx.assignmentSubmission.update({
              where: { id: existing.id },
              data: {
                textContent: textContent ?? existing.textContent,
                attachmentObjectKey,
                attachmentFilename,
                attachmentMimeType,
                attachmentSizeBytes,
                status: SubmissionStatus.RESUBMITTED,
                attemptCount: existing.attemptCount + 1,
                submittedAtUtc: now,
              },
              select: SUBMISSION_PUBLIC_SELECT,
            })
          : await tx.assignmentSubmission.create({
              data: {
                assignmentId,
                studentProfileId: profile.id,
                textContent,
                attachmentObjectKey,
                attachmentFilename,
                attachmentMimeType,
                attachmentSizeBytes,
                status: isLate ? SubmissionStatus.LATE_SUBMITTED : SubmissionStatus.SUBMITTED,
                attemptCount: 1,
                submittedAtUtc: now,
              },
              select: SUBMISSION_PUBLIC_SELECT,
            });

        await this.auditService.record(
          {
            actorUserId: userId,
            action: existing ? 'ASSIGNMENT_RESUBMITTED' : 'ASSIGNMENT_SUBMITTED',
            entityType: 'assignment_submission',
            entityId: saved.id,
            metadata: { assignmentId, attemptCount: saved.attemptCount },
          },
          tx,
        );

        return saved;
      });
    } catch (error) {
      if (uploadedKey) {
        await this.storageProvider.deleteObject(uploadedKey).catch(() => undefined);
      }
      throw error;
    }
  }

  async listAdminAssignments(query: QueryAssignmentsDto) {
    return this.prisma.assignment.findMany({
      where: {
        subjectOfferingId: query.subjectOfferingId,
        status: query.status,
      },
      select: {
        ...ASSIGNMENT_PUBLIC_SELECT,
        _count: { select: { submissions: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getAuthorizedSubmissionDownload(actor: AuthenticatedUser, submissionId: string) {
    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: true,
        studentProfile: { select: { userId: true } },
      },
    });
    if (!submission || !submission.attachmentObjectKey) {
      throw new NotFoundException('Submission attachment not found');
    }

    const isAdmin =
      (actor.roles.includes(SYSTEM_ROLES.ADMIN) ||
        actor.roles.includes(SYSTEM_ROLES.SUPER_ADMIN)) &&
      actor.permissions.includes(PERMISSIONS.ASSIGNMENT_CREATE);

    if (!isAdmin && submission.studentProfile.userId !== actor.id) {
      const assigned = await this.prisma.teacherAssignment.findFirst({
        where: {
          teacherProfile: { userId: actor.id, isActive: true },
          subjectOfferingId: submission.assignment.subjectOfferingId,
          isActive: true,
        },
      });
      if (!assigned) {
        throw new ForbiddenException('You are not authorized to download this submission');
      }
    }

    const downloadUrl = await this.storageProvider.getSignedReadUrl(
      submission.attachmentObjectKey,
      { disposition: 'attachment', purpose: 'download' },
    );

    return {
      downloadUrl,
      filename: submission.attachmentFilename ?? 'submission',
      mimeType: submission.attachmentMimeType ?? 'application/octet-stream',
      sizeBytes: submission.attachmentSizeBytes ?? 0,
    };
  }
}
