import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { JwtTokenService } from '../auth/jwt-token.service.js';
import { PasswordHasherService } from '../common/crypto/password-hasher.service.js';
import { AccountStatus, TeacherInviteStatus } from '../generated/prisma/client.js';
import { SYSTEM_ROLES, TEACHER_ASSIGNABLE_PERMISSIONS } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  ProvisionTeacherDto,
  UpdateTeacherAssignmentsDto,
  UpdateTeacherPermissionsDto,
} from './dto/teachers.dto.js';

const INVITE_TTL_MS = 72 * 3600 * 1000;

@Injectable()
export class TeachersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly jwtTokenService: JwtTokenService,
    private readonly auditService: AuditService,
  ) {}

  private assertTeacherPermissionAllowlist(codes: string[]): void {
    for (const code of codes) {
      if (!TEACHER_ASSIGNABLE_PERMISSIONS.has(code)) {
        throw new BadRequestException(`Permission '${code}' is not assignable to teacher accounts`);
      }
    }
  }

  async provisionTeacher(actorUserId: string, dto: ProvisionTeacherDto) {
    const mode = dto.mode ?? 'invite';
    if (mode === 'password' && !dto.initialPassword) {
      throw new BadRequestException('initialPassword is required when mode is password');
    }

    const permissionCodes = dto.permissionCodes ?? [];
    this.assertTeacherPermissionAllowlist(permissionCodes);

    const department = await this.prisma.department.findUnique({
      where: { id: dto.departmentId },
    });
    if (!department || !department.isActive) {
      throw new NotFoundException('Active department not found');
    }

    const offeringIds = dto.subjectOfferingIds ?? [];
    const offerings =
      offeringIds.length > 0
        ? await this.prisma.subjectOffering.findMany({
            where: { id: { in: offeringIds }, isActive: true },
            select: { id: true, sectionId: true },
          })
        : [];
    if (offerings.length !== offeringIds.length) {
      throw new BadRequestException('One or more subject offerings are invalid or inactive');
    }

    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone?.trim() || null;
    const employeeCode = dto.employeeCode?.trim().toUpperCase() || null;
    const passwordHash =
      mode === 'password' && dto.initialPassword
        ? await this.passwordHasher.hashPassword(dto.initialPassword)
        : null;

    const rawInviteToken = mode === 'invite' ? this.jwtTokenService.generateOpaqueToken() : null;
    const inviteTokenHash = rawInviteToken
      ? this.jwtTokenService.hashOpaqueToken(rawInviteToken)
      : null;
    const inviteExpiresAt = new Date(Date.now() + INVITE_TTL_MS);

    return this.prisma.$transaction(async (tx) => {
      const [existingEmail, existingPhone, existingCode] = await Promise.all([
        tx.user.findUnique({ where: { email }, select: { id: true } }),
        phone ? tx.user.findUnique({ where: { phone }, select: { id: true } }) : null,
        employeeCode
          ? tx.teacherProfile.findUnique({ where: { employeeCode }, select: { id: true } })
          : null,
      ]);

      if (existingEmail) {
        throw new ConflictException({
          code: 'EMAIL_ALREADY_REGISTERED',
          message: 'Email is already in use',
        });
      }
      if (existingPhone) {
        throw new ConflictException({
          code: 'PHONE_ALREADY_REGISTERED',
          message: 'Phone number is already in use',
        });
      }
      if (existingCode) {
        throw new ConflictException({
          code: 'DUPLICATE_EMPLOYEE_CODE',
          message: 'Employee code is already in use',
        });
      }

      const teacherRole = await tx.role.findUniqueOrThrow({
        where: { code: SYSTEM_ROLES.TEACHER },
      });

      const user = await tx.user.create({
        data: {
          email,
          phone,
          fullName: dto.fullName.trim(),
          passwordHash,
          accountStatus: mode === 'password' ? AccountStatus.VERIFIED : AccountStatus.INCOMPLETE,
          emailVerifiedAtUtc: mode === 'password' ? new Date() : null,
          isActive: true,
        },
      });

      await tx.userRole.create({
        data: {
          userId: user.id,
          roleId: teacherRole.id,
          assignedById: actorUserId,
        },
      });

      if (permissionCodes.length > 0) {
        const permissions = await tx.permission.findMany({
          where: { code: { in: permissionCodes } },
          select: { id: true },
        });
        for (const p of permissions) {
          await tx.userPermission.create({
            data: {
              userId: user.id,
              permissionId: p.id,
              grantedById: actorUserId,
            },
          });
        }
      }

      const teacherProfile = await tx.teacherProfile.create({
        data: {
          userId: user.id,
          departmentId: dto.departmentId,
          employeeCode,
          designation: dto.designation.trim(),
          qualification: dto.qualification?.trim() || null,
          isActive: true,
        },
      });

      for (const offering of offerings) {
        await tx.teacherAssignment.create({
          data: {
            teacherProfileId: teacherProfile.id,
            sectionId: offering.sectionId,
            subjectOfferingId: offering.id,
            assignedById: actorUserId,
            isActive: true,
          },
        });
      }

      let inviteId: string | null = null;
      if (inviteTokenHash) {
        const invite = await tx.teacherInvitation.create({
          data: {
            userId: user.id,
            email,
            tokenHash: inviteTokenHash,
            status: TeacherInviteStatus.PENDING,
            expiresAtUtc: inviteExpiresAt,
            invitedById: actorUserId,
          },
        });
        inviteId = invite.id;
      }

      await this.auditService.record(
        {
          actorUserId,
          action: 'TEACHER_PROVISIONED',
          entityType: 'teacher_profile',
          entityId: teacherProfile.id,
          metadata: {
            mode,
            departmentId: dto.departmentId,
            offeringCount: offerings.length,
            permissionCodes,
          },
        },
        tx,
      );

      return {
        teacherProfileId: teacherProfile.id,
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        accountStatus: user.accountStatus,
        mode,
        invitationId: inviteId,
        inviteExpiresAtUtc: inviteId ? inviteExpiresAt.toISOString() : null,
        // Returned only in non-production or for local onboarding handoff; never stored in plaintext.
        inviteToken: process.env.NODE_ENV === 'production' ? null : rawInviteToken,
      };
    });
  }

  async listTeachers() {
    const teachers = await this.prisma.teacherProfile.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            fullName: true,
            accountStatus: true,
            isActive: true,
            userPermissions: {
              select: { permission: { select: { code: true } } },
            },
          },
        },
        department: { select: { id: true, code: true, name: true } },
        assignments: {
          where: { isActive: true },
          include: {
            section: { select: { id: true, code: true, name: true } },
            subjectOffering: {
              include: {
                subject: { select: { id: true, code: true, name: true } },
                term: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    return teachers.map((t) => ({
      id: t.id,
      userId: t.user.id,
      fullName: t.user.fullName,
      email: t.user.email,
      phone: t.user.phone,
      accountStatus: t.user.accountStatus,
      isActive: t.isActive && t.user.isActive,
      employeeCode: t.employeeCode,
      designation: t.designation,
      qualification: t.qualification,
      department: t.department,
      explicitPermissions: t.user.userPermissions.map((up) => up.permission.code),
      assignments: t.assignments.map((a) => ({
        id: a.id,
        section: a.section,
        subjectOfferingId: a.subjectOfferingId,
        subject: a.subjectOffering.subject,
        term: a.subjectOffering.term,
      })),
    }));
  }

  async updateAssignments(
    actorUserId: string,
    teacherProfileId: string,
    dto: UpdateTeacherAssignmentsDto,
  ) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { id: teacherProfileId },
    });
    if (!teacher) {
      throw new NotFoundException('Teacher profile not found');
    }

    const offerings =
      dto.subjectOfferingIds.length > 0
        ? await this.prisma.subjectOffering.findMany({
            where: { id: { in: dto.subjectOfferingIds }, isActive: true },
            select: { id: true, sectionId: true },
          })
        : [];

    if (offerings.length !== dto.subjectOfferingIds.length) {
      throw new BadRequestException('One or more subject offerings are invalid or inactive');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.teacherAssignment.deleteMany({
        where: { teacherProfileId },
      });

      for (const offering of offerings) {
        await tx.teacherAssignment.create({
          data: {
            teacherProfileId,
            sectionId: offering.sectionId,
            subjectOfferingId: offering.id,
            assignedById: actorUserId,
            isActive: true,
          },
        });
      }

      await this.auditService.record(
        {
          actorUserId,
          action: 'TEACHER_ASSIGNMENTS_UPDATED',
          entityType: 'teacher_profile',
          entityId: teacherProfileId,
          metadata: { subjectOfferingIds: dto.subjectOfferingIds },
        },
        tx,
      );

      return { teacherProfileId, assignedCount: offerings.length };
    });
  }

  async updatePermissions(
    actorUserId: string,
    teacherProfileId: string,
    dto: UpdateTeacherPermissionsDto,
  ) {
    this.assertTeacherPermissionAllowlist(dto.permissionCodes);

    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { id: teacherProfileId },
    });
    if (!teacher) {
      throw new NotFoundException('Teacher profile not found');
    }

    const perms =
      dto.permissionCodes.length > 0
        ? await this.prisma.permission.findMany({
            where: { code: { in: dto.permissionCodes } },
            select: { id: true, code: true },
          })
        : [];

    return this.prisma.$transaction(async (tx) => {
      await tx.userPermission.deleteMany({
        where: { userId: teacher.userId },
      });

      for (const perm of perms) {
        await tx.userPermission.create({
          data: {
            userId: teacher.userId,
            permissionId: perm.id,
            grantedById: actorUserId,
          },
        });
      }

      await this.auditService.record(
        {
          actorUserId,
          action: 'TEACHER_PERMISSIONS_UPDATED',
          entityType: 'teacher_profile',
          entityId: teacherProfileId,
          metadata: { permissionCodes: dto.permissionCodes },
        },
        tx,
      );

      return {
        teacherProfileId,
        permissionCodes: perms.map((p) => p.code),
      };
    });
  }

  async getMyAssignments(userId: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      include: {
        department: { select: { id: true, code: true, name: true } },
        assignments: {
          where: { isActive: true },
          include: {
            section: {
              include: {
                batch: { select: { id: true, code: true, name: true } },
              },
            },
            subjectOffering: {
              include: {
                subject: { select: { id: true, code: true, name: true } },
                term: { select: { id: true, name: true, sequenceOrder: true } },
              },
            },
          },
        },
      },
    });

    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    return {
      teacherProfile: {
        id: teacher.id,
        designation: teacher.designation,
        department: teacher.department,
      },
      assignments: teacher.assignments.map((a) => ({
        id: a.id,
        section: a.section,
        subjectOfferingId: a.subjectOfferingId,
        subject: a.subjectOffering.subject,
        term: a.subjectOffering.term,
      })),
    };
  }

  async getAssignedSectionStudents(userId: string, sectionId: string) {
    const teacher = await this.prisma.teacherProfile.findUnique({
      where: { userId },
      select: { id: true, isActive: true },
    });

    if (!teacher || !teacher.isActive) {
      throw new ForbiddenException('Active teacher profile is required');
    }

    const assignment = await this.prisma.teacherAssignment.findFirst({
      where: {
        teacherProfileId: teacher.id,
        sectionId,
        isActive: true,
      },
      include: {
        section: { select: { id: true, code: true, name: true } },
      },
    });

    if (!assignment) {
      throw new ForbiddenException({
        code: 'UNASSIGNED_CLASS',
        message: 'You are not assigned to this class section',
      });
    }

    const enrollments = await this.prisma.studentEnrollment.findMany({
      where: {
        sectionId,
        isActive: true,
        studentProfile: {
          user: {
            accountStatus: AccountStatus.VERIFIED,
            isActive: true,
          },
        },
      },
      select: {
        id: true,
        studentProfile: {
          select: {
            id: true,
            studentIdNumber: true,
            user: {
              select: {
                fullName: true,
              },
            },
          },
        },
      },
    });

    return {
      section: assignment.section,
      students: enrollments.map((e) => ({
        enrollmentId: e.id,
        studentProfileId: e.studentProfile.id,
        studentIdNumber: e.studentProfile.studentIdNumber,
        fullName: e.studentProfile.user.fullName,
      })),
    };
  }

  async getStudentTeacherDirectory(
    userId: string,
    query?: { departmentId?: string; search?: string },
  ) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true, departmentId: true },
    });
    if (!profile) {
      throw new NotFoundException('Student profile not found');
    }

    const search = query?.search?.trim();
    const teachers = await this.prisma.teacherProfile.findMany({
      where: {
        isActive: true,
        user: {
          isActive: true,
          accountStatus: AccountStatus.VERIFIED,
        },
        ...(query?.departmentId ? { departmentId: query.departmentId } : {}),
        ...(search && search.length > 0
          ? {
              OR: [
                { user: { fullName: { contains: search, mode: 'insensitive' } } },
                { designation: { contains: search, mode: 'insensitive' } },
                { department: { code: { contains: search, mode: 'insensitive' } } },
                { department: { name: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        designation: true,
        qualification: true,
        department: {
          select: { id: true, code: true, name: true },
        },
        user: {
          select: { fullName: true },
        },
        assignments: {
          where: { isActive: true },
          select: {
            section: { select: { id: true, code: true, name: true } },
            subjectOffering: {
              select: {
                subject: { select: { id: true, code: true, name: true } },
                term: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
      orderBy: { user: { fullName: 'asc' } },
      take: 200,
    });

    return teachers.map((t) => ({
      id: t.id,
      fullName: t.user.fullName,
      designation: t.designation,
      qualification: t.qualification,
      department: t.department,
      assignedSubjects: t.assignments.map((a) => ({
        subject: a.subjectOffering.subject,
        section: a.section,
        term: a.subjectOffering.term,
      })),
    }));
  }
}
