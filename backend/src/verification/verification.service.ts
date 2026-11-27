import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { PasswordHasherService } from '../common/crypto/password-hasher.service.js';
import {
  AccountStatus,
  NotificationCategory,
  Prisma,
  VerificationDecisionStatus,
} from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { SYSTEM_ROLES } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { FileValidationService } from '../storage/file-validation.service.js';
import { generateObjectKey } from '../storage/storage-token.util.js';
import { STORAGE_PROVIDER, type StorageProvider } from '../storage/storage.interface.js';
import type {
  ApproveVerificationDto,
  RegisterStudentDto,
  RejectVerificationDto,
  ResubmitVerificationDto,
} from './dto/verification.dto.js';

interface UploadedFileInput {
  buffer: Buffer;
  originalname: string;
}

@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly fileValidation: FileValidationService,
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async validateAcademicPlacement(input: {
    programId: string;
    departmentId: string;
    sessionId: string;
    termId: string;
    batchId: string;
    sectionId: string;
  }) {
    const section = await this.prisma.section.findUnique({
      where: { id: input.sectionId },
      include: {
        batch: {
          include: {
            department: {
              include: {
                program: {
                  include: { institution: true },
                },
              },
            },
            term: {
              include: {
                session: true,
              },
            },
          },
        },
      },
    });

    if (!section || !section.isActive) {
      throw new BadRequestException('Selected section is invalid or inactive');
    }
    const { batch } = section;
    if (!batch.isActive) {
      throw new BadRequestException('Selected batch is inactive');
    }
    if (batch.id !== input.batchId) {
      throw new BadRequestException('Section does not belong to selected batch');
    }
    if (batch.departmentId !== input.departmentId || !batch.department.isActive) {
      throw new BadRequestException('Batch does not belong to selected active department');
    }
    if (batch.termId !== input.termId || !batch.term.isActive) {
      throw new BadRequestException('Batch does not belong to selected active term');
    }
    if (batch.term.sessionId !== input.sessionId || !batch.term.session.isActive) {
      throw new BadRequestException('Term does not belong to selected active session');
    }
    if (
      batch.department.programId !== input.programId ||
      batch.term.session.programId !== input.programId ||
      !batch.department.program.isActive
    ) {
      throw new BadRequestException(
        'Department and session must belong to selected active program',
      );
    }

    return {
      institutionId: batch.department.program.institutionId,
    };
  }

  async registerStudent(dto: RegisterStudentDto, file?: UploadedFileInput) {
    if (!file) {
      throw new BadRequestException('College ID card image is required');
    }

    const validatedFile = await this.fileValidation.validateBuffer({
      category: 'college_id',
      buffer: file.buffer,
      originalFilename: file.originalname,
    });

    const { institutionId } = await this.validateAcademicPlacement(dto);
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone.trim();
    const studentIdNumber = dto.studentIdNumber.trim().toUpperCase();
    const passwordHash = await this.passwordHasher.hashPassword(dto.password);

    const objectKey = generateObjectKey('college_id', validatedFile.extension);
    await this.storageProvider.putObject({
      key: objectKey,
      body: file.buffer,
      contentType: validatedFile.mimeType,
      sizeBytes: validatedFile.sizeBytes,
    });

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const [existingEmail, existingPhone, existingStudentId] = await Promise.all([
            tx.user.findUnique({ where: { email }, select: { id: true } }),
            tx.user.findUnique({ where: { phone }, select: { id: true } }),
            tx.studentProfile.findFirst({
              where: {
                institutionId,
                OR: [
                  { verifiedStudentIdNumber: studentIdNumber },
                  {
                    studentIdNumber,
                    user: {
                      accountStatus: {
                        in: [
                          AccountStatus.VERIFIED,
                          AccountStatus.PENDING_VERIFICATION,
                          AccountStatus.UNDER_REVIEW,
                        ],
                      },
                    },
                  },
                ],
              },
              select: { id: true },
            }),
          ]);

          if (existingEmail) {
            throw new ConflictException({
              code: 'EMAIL_ALREADY_REGISTERED',
              message: 'An account with this email already exists',
            });
          }
          if (existingPhone) {
            throw new ConflictException({
              code: 'PHONE_ALREADY_REGISTERED',
              message: 'An account with this phone number already exists',
            });
          }
          if (existingStudentId) {
            throw new ConflictException({
              code: 'DUPLICATE_STUDENT_ID',
              message: 'Student ID is already registered or pending verification',
            });
          }

          const studentRole = await tx.role.findUniqueOrThrow({
            where: { code: SYSTEM_ROLES.STUDENT },
          });

          const user = await tx.user.create({
            data: {
              email,
              phone,
              fullName: dto.fullName.trim(),
              passwordHash,
              accountStatus: AccountStatus.PENDING_VERIFICATION,
              isActive: true,
            },
          });

          await tx.userRole.create({
            data: {
              userId: user.id,
              roleId: studentRole.id,
            },
          });

          const profile = await tx.studentProfile.create({
            data: {
              userId: user.id,
              institutionId,
              studentIdNumber,
              programId: dto.programId,
              departmentId: dto.departmentId,
              sessionId: dto.sessionId,
              termId: dto.termId,
              batchId: dto.batchId,
              sectionId: dto.sectionId,
              collegeIdObjectKey: objectKey,
              collegeIdMimeType: validatedFile.mimeType,
              collegeIdSizeBytes: validatedFile.sizeBytes,
            },
          });

          await tx.studentEnrollment.create({
            data: {
              studentProfileId: profile.id,
              sectionId: dto.sectionId,
              termId: dto.termId,
              isActive: true,
            },
          });

          const verificationRequest = await tx.verificationRequest.create({
            data: {
              studentProfileId: profile.id,
              submittedStudentIdNumber: studentIdNumber,
              collegeIdObjectKey: objectKey,
              status: VerificationDecisionStatus.PENDING_VERIFICATION,
              attemptNumber: 1,
            },
          });

          await this.auditService.record(
            {
              actorUserId: user.id,
              action: 'STUDENT_REGISTRATION_SUBMITTED',
              entityType: 'verification_request',
              entityId: verificationRequest.id,
              metadata: { studentIdNumber },
            },
            tx,
          );

          return {
            user: {
              id: user.id,
              email: user.email,
              fullName: user.fullName,
              accountStatus: user.accountStatus,
            },
            verificationRequestId: verificationRequest.id,
            verificationStatus: verificationRequest.status,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      await this.storageProvider.deleteObject(objectKey).catch(() => undefined);
      throw error;
    }
  }

  async getOwnStatus(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      include: {
        user: { select: { accountStatus: true, fullName: true, email: true } },
        program: { select: { id: true, code: true, name: true } },
        department: { select: { id: true, code: true, name: true } },
        session: { select: { id: true, code: true, name: true } },
        term: { select: { id: true, name: true, sequenceOrder: true } },
        batch: { select: { id: true, code: true, name: true } },
        section: { select: { id: true, code: true, name: true } },
        verificationRequests: {
          orderBy: { submittedAtUtc: 'desc' },
          take: 5,
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Student profile not found');
    }

    const latest = profile.verificationRequests[0] ?? null;
    const collegeIdSignedUrl = await this.storageProvider.getSignedReadUrl(
      profile.collegeIdObjectKey,
      { disposition: 'inline' },
    );

    return {
      accountStatus: profile.user.accountStatus,
      studentIdNumber: profile.studentIdNumber,
      verifiedStudentIdNumber: profile.verifiedStudentIdNumber,
      academicPlacement: {
        program: profile.program,
        department: profile.department,
        session: profile.session,
        term: profile.term,
        batch: profile.batch,
        section: profile.section,
      },
      latestRequest: latest
        ? {
            id: latest.id,
            status: latest.status,
            attemptNumber: latest.attemptNumber,
            rejectionReason: latest.rejectionReason,
            submittedAtUtc: latest.submittedAtUtc,
            reviewedAtUtc: latest.reviewedAtUtc,
          }
        : null,
      collegeIdSignedUrl,
    };
  }

  async resubmitVerification(
    userId: string,
    dto: ResubmitVerificationDto,
    file?: UploadedFileInput,
  ) {
    const existingProfile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      include: {
        user: true,
        verificationRequests: {
          orderBy: { attemptNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!existingProfile) {
      throw new NotFoundException('Student profile not found');
    }

    if (
      existingProfile.user.accountStatus !== AccountStatus.REJECTED &&
      existingProfile.user.accountStatus !== AccountStatus.INCOMPLETE
    ) {
      throw new BadRequestException(
        `Cannot resubmit while account status is ${existingProfile.user.accountStatus}`,
      );
    }

    const placement = {
      programId: dto.programId ?? existingProfile.programId,
      departmentId: dto.departmentId ?? existingProfile.departmentId,
      sessionId: dto.sessionId ?? existingProfile.sessionId,
      termId: dto.termId ?? existingProfile.termId,
      batchId: dto.batchId ?? existingProfile.batchId,
      sectionId: dto.sectionId ?? existingProfile.sectionId,
    };
    await this.validateAcademicPlacement(placement);

    let nextObjectKey = existingProfile.collegeIdObjectKey;
    let nextMime = existingProfile.collegeIdMimeType;
    let nextSize = existingProfile.collegeIdSizeBytes;
    let uploadedNewKey: string | null = null;

    if (file) {
      const validated = await this.fileValidation.validateBuffer({
        category: 'college_id',
        buffer: file.buffer,
        originalFilename: file.originalname,
      });
      uploadedNewKey = generateObjectKey('college_id', validated.extension);
      await this.storageProvider.putObject({
        key: uploadedNewKey,
        body: file.buffer,
        contentType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
      });
      nextObjectKey = uploadedNewKey;
      nextMime = validated.mimeType;
      nextSize = validated.sizeBytes;
    }

    const nextStudentId = (dto.studentIdNumber ?? existingProfile.studentIdNumber)
      .trim()
      .toUpperCase();
    const nextAttempt = (existingProfile.verificationRequests[0]?.attemptNumber ?? 0) + 1;

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const conflicting = await tx.studentProfile.findFirst({
            where: {
              id: { not: existingProfile.id },
              institutionId: existingProfile.institutionId,
              OR: [
                { verifiedStudentIdNumber: nextStudentId },
                {
                  studentIdNumber: nextStudentId,
                  user: {
                    accountStatus: {
                      in: [
                        AccountStatus.VERIFIED,
                        AccountStatus.PENDING_VERIFICATION,
                        AccountStatus.UNDER_REVIEW,
                      ],
                    },
                  },
                },
              ],
            },
            select: { id: true },
          });

          if (conflicting) {
            throw new ConflictException({
              code: 'DUPLICATE_STUDENT_ID',
              message: 'Student ID is already registered or pending verification',
            });
          }

          await tx.user.update({
            where: { id: userId },
            data: { accountStatus: AccountStatus.PENDING_VERIFICATION },
          });

          await tx.studentProfile.update({
            where: { id: existingProfile.id },
            data: {
              studentIdNumber: nextStudentId,
              ...placement,
              collegeIdObjectKey: nextObjectKey,
              collegeIdMimeType: nextMime,
              collegeIdSizeBytes: nextSize,
            },
          });

          await tx.studentEnrollment.upsert({
            where: {
              studentProfileId_termId: {
                studentProfileId: existingProfile.id,
                termId: placement.termId,
              },
            },
            update: {
              sectionId: placement.sectionId,
              isActive: true,
            },
            create: {
              studentProfileId: existingProfile.id,
              sectionId: placement.sectionId,
              termId: placement.termId,
              isActive: true,
            },
          });

          const createdRequest = await tx.verificationRequest.create({
            data: {
              studentProfileId: existingProfile.id,
              submittedStudentIdNumber: nextStudentId,
              collegeIdObjectKey: nextObjectKey,
              status: VerificationDecisionStatus.PENDING_VERIFICATION,
              attemptNumber: nextAttempt,
            },
          });

          await this.auditService.record(
            {
              actorUserId: userId,
              action: 'STUDENT_VERIFICATION_RESUBMITTED',
              entityType: 'verification_request',
              entityId: createdRequest.id,
              metadata: { attemptNumber: nextAttempt, studentIdNumber: nextStudentId },
            },
            tx,
          );

          return {
            verificationRequestId: createdRequest.id,
            status: createdRequest.status,
            attemptNumber: createdRequest.attemptNumber,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (uploadedNewKey) {
        await this.storageProvider.deleteObject(uploadedNewKey).catch(() => undefined);
      }
      throw error;
    }
  }

  async listAdminRequests(status?: VerificationDecisionStatus) {
    const requests = await this.prisma.verificationRequest.findMany({
      where: status ? { status } : undefined,
      orderBy: { submittedAtUtc: 'desc' },
      take: 100,
      include: {
        studentProfile: {
          include: {
            user: {
              select: { id: true, email: true, phone: true, fullName: true, accountStatus: true },
            },
            program: { select: { id: true, code: true, name: true } },
            department: { select: { id: true, code: true, name: true } },
            session: { select: { id: true, code: true, name: true } },
            term: { select: { id: true, name: true } },
            batch: { select: { id: true, code: true, name: true } },
            section: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });

    // Check duplicate Student ID conflicts efficiently in one batch query.
    const submittedIds = [...new Set(requests.map((r) => r.submittedStudentIdNumber))];
    const activeProfiles =
      submittedIds.length > 0
        ? await this.prisma.studentProfile.findMany({
            where: {
              OR: [
                { verifiedStudentIdNumber: { in: submittedIds } },
                {
                  studentIdNumber: { in: submittedIds },
                  user: {
                    accountStatus: {
                      in: [
                        AccountStatus.VERIFIED,
                        AccountStatus.PENDING_VERIFICATION,
                        AccountStatus.UNDER_REVIEW,
                      ],
                    },
                  },
                },
              ],
            },
            select: { id: true, studentIdNumber: true, verifiedStudentIdNumber: true },
          })
        : [];

    const countByStudentId = new Map<string, Set<string>>();
    for (const p of activeProfiles) {
      const idVal = p.verifiedStudentIdNumber ?? p.studentIdNumber;
      const set = countByStudentId.get(idVal) ?? new Set<string>();
      set.add(p.id);
      countByStudentId.set(idVal, set);
    }

    return requests.map((req) => {
      const matches = countByStudentId.get(req.submittedStudentIdNumber);
      const hasDuplicateConflict = matches ? matches.size > 1 : false;

      return {
        id: req.id,
        status: req.status,
        attemptNumber: req.attemptNumber,
        submittedStudentIdNumber: req.submittedStudentIdNumber,
        submittedAtUtc: req.submittedAtUtc,
        reviewedAtUtc: req.reviewedAtUtc,
        rejectionReason: req.rejectionReason,
        hasDuplicateConflict,
        student: {
          profileId: req.studentProfile.id,
          userId: req.studentProfile.user.id,
          fullName: req.studentProfile.user.fullName,
          email: req.studentProfile.user.email,
          phone: req.studentProfile.user.phone,
          accountStatus: req.studentProfile.user.accountStatus,
          program: req.studentProfile.program,
          department: req.studentProfile.department,
          session: req.studentProfile.session,
          term: req.studentProfile.term,
          batch: req.studentProfile.batch,
          section: req.studentProfile.section,
        },
      };
    });
  }

  async getAdminRequestDetail(requestId: string) {
    const req = await this.prisma.verificationRequest.findUnique({
      where: { id: requestId },
      include: {
        studentProfile: {
          include: {
            user: {
              select: { id: true, email: true, phone: true, fullName: true, accountStatus: true },
            },
            program: { select: { id: true, code: true, name: true } },
            department: { select: { id: true, code: true, name: true } },
            session: { select: { id: true, code: true, name: true } },
            term: { select: { id: true, name: true } },
            batch: { select: { id: true, code: true, name: true } },
            section: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });

    if (!req) {
      throw new NotFoundException('Verification request not found');
    }

    const collegeIdSignedUrl = await this.storageProvider.getSignedReadUrl(req.collegeIdObjectKey, {
      disposition: 'inline',
    });

    return {
      id: req.id,
      status: req.status,
      attemptNumber: req.attemptNumber,
      submittedStudentIdNumber: req.submittedStudentIdNumber,
      submittedAtUtc: req.submittedAtUtc,
      reviewedAtUtc: req.reviewedAtUtc,
      rejectionReason: req.rejectionReason,
      reviewNotes: req.reviewNotes,
      collegeIdSignedUrl,
      student: {
        profileId: req.studentProfile.id,
        userId: req.studentProfile.user.id,
        fullName: req.studentProfile.user.fullName,
        email: req.studentProfile.user.email,
        phone: req.studentProfile.user.phone,
        accountStatus: req.studentProfile.user.accountStatus,
        program: req.studentProfile.program,
        department: req.studentProfile.department,
        session: req.studentProfile.session,
        term: req.studentProfile.term,
        batch: req.studentProfile.batch,
        section: req.studentProfile.section,
      },
    };
  }

  async markUnderReview(actorUserId: string, requestId: string) {
    return this.prisma.$transaction(async (tx) => {
      const req = await tx.verificationRequest.findUnique({
        where: { id: requestId },
        include: { studentProfile: true },
      });
      if (!req) {
        throw new NotFoundException('Verification request not found');
      }
      if (req.status !== VerificationDecisionStatus.PENDING_VERIFICATION) {
        throw new BadRequestException(`Cannot transition from ${req.status} to UNDER_REVIEW`);
      }

      const updated = await tx.verificationRequest.update({
        where: { id: req.id },
        data: { status: VerificationDecisionStatus.UNDER_REVIEW, reviewedById: actorUserId },
      });

      await tx.user.update({
        where: { id: req.studentProfile.userId },
        data: { accountStatus: AccountStatus.UNDER_REVIEW },
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'VERIFICATION_MARKED_UNDER_REVIEW',
          entityType: 'verification_request',
          entityId: req.id,
        },
        tx,
      );

      return updated;
    });
  }

  async approveRequest(actorUserId: string, requestId: string, dto: ApproveVerificationDto) {
    const now = new Date();
    return this.prisma
      .$transaction(
        async (tx) => {
          const req = await tx.verificationRequest.findUnique({
            where: { id: requestId },
            include: { studentProfile: { include: { user: true } } },
          });
          if (!req) {
            throw new NotFoundException('Verification request not found');
          }
          if (
            req.status !== VerificationDecisionStatus.PENDING_VERIFICATION &&
            req.status !== VerificationDecisionStatus.UNDER_REVIEW
          ) {
            throw new BadRequestException(`Cannot approve request with status ${req.status}`);
          }

          const duplicate = await tx.studentProfile.findFirst({
            where: {
              id: { not: req.studentProfileId },
              verifiedStudentIdNumber: req.submittedStudentIdNumber,
            },
            select: { id: true },
          });

          if (duplicate) {
            throw new ConflictException({
              code: 'DUPLICATE_STUDENT_ID',
              message: `Student ID ${req.submittedStudentIdNumber} is already verified for another student`,
            });
          }

          await tx.studentProfile.update({
            where: { id: req.studentProfileId },
            data: {
              studentIdNumber: req.submittedStudentIdNumber,
              verifiedStudentIdNumber: req.submittedStudentIdNumber,
            },
          });

          await tx.user.update({
            where: { id: req.studentProfile.userId },
            data: { accountStatus: AccountStatus.VERIFIED },
          });

          const updated = await tx.verificationRequest.update({
            where: { id: req.id },
            data: {
              status: VerificationDecisionStatus.VERIFIED,
              reviewedById: actorUserId,
              reviewedAtUtc: now,
              reviewNotes: dto.reviewNotes?.trim() || null,
              rejectionReason: null,
            },
          });

          await this.auditService.record(
            {
              actorUserId,
              action: 'VERIFICATION_APPROVED',
              entityType: 'verification_request',
              entityId: req.id,
              metadata: {
                studentUserId: req.studentProfile.userId,
                studentIdNumber: req.submittedStudentIdNumber,
              },
            },
            tx,
          );

          return {
            id: updated.id,
            status: updated.status,
            verifiedStudentIdNumber: req.submittedStudentIdNumber,
            studentUserId: req.studentProfile.userId,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      )
      .then((result) => {
        void this.notificationsService
          .dispatchToUsers({
            recipientUserIds: [result.studentUserId],
            category: NotificationCategory.VERIFICATION,
            type: 'VERIFICATION_APPROVED',
            title: 'Account Verified',
            body: 'Your student verification request has been approved.',
            deepLinkRoute: '/student',
            metadata: { requestId: result.id },
            idempotencyKeyPrefix: `verification:approved:${result.id}`,
          })
          .catch(() => undefined);

        return {
          id: result.id,
          status: result.status,
          verifiedStudentIdNumber: result.verifiedStudentIdNumber,
        };
      });
  }

  async rejectRequest(actorUserId: string, requestId: string, dto: RejectVerificationDto) {
    const now = new Date();
    return this.prisma
      .$transaction(async (tx) => {
        const req = await tx.verificationRequest.findUnique({
          where: { id: requestId },
          include: { studentProfile: true },
        });
        if (!req) {
          throw new NotFoundException('Verification request not found');
        }
        if (req.status === VerificationDecisionStatus.VERIFIED) {
          throw new BadRequestException('Cannot reject an already verified request');
        }

        await tx.studentProfile.update({
          where: { id: req.studentProfileId },
          data: { verifiedStudentIdNumber: null },
        });

        await tx.user.update({
          where: { id: req.studentProfile.userId },
          data: { accountStatus: AccountStatus.REJECTED },
        });

        const updated = await tx.verificationRequest.update({
          where: { id: req.id },
          data: {
            status: VerificationDecisionStatus.REJECTED,
            reviewedById: actorUserId,
            reviewedAtUtc: now,
            rejectionReason: dto.rejectionReason.trim(),
            reviewNotes: dto.reviewNotes?.trim() || null,
          },
        });

        await this.auditService.record(
          {
            actorUserId,
            action: 'VERIFICATION_REJECTED',
            entityType: 'verification_request',
            entityId: req.id,
            metadata: {
              studentUserId: req.studentProfile.userId,
              rejectionReason: updated.rejectionReason,
            },
          },
          tx,
        );

        return {
          id: updated.id,
          status: updated.status,
          rejectionReason: updated.rejectionReason,
          studentUserId: req.studentProfile.userId,
        };
      })
      .then((result) => {
        void this.notificationsService
          .dispatchToUsers({
            recipientUserIds: [result.studentUserId],
            category: NotificationCategory.VERIFICATION,
            type: 'VERIFICATION_REJECTED',
            title: 'Verification Update',
            body: 'Your verification request requires correction and resubmission.',
            deepLinkRoute: '/student',
            metadata: { requestId: result.id },
            idempotencyKeyPrefix: `verification:rejected:${result.id}`,
          })
          .catch(() => undefined);

        return {
          id: result.id,
          status: result.status,
          rejectionReason: result.rejectionReason,
        };
      });
  }
}
