import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { AccountStatus, Prisma } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryAdminStudentsDto, UpdateStudentEnrollmentDto } from './dto/admin-students.dto.js';

@ApiTags('Admin Students')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/students')
export class AdminStudentsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @RequirePermissions(PERMISSIONS.STUDENT_VERIFY)
  @ApiOkResponse({ description: 'List paginated student directory and verification summary' })
  async listStudents(@Query() query: QueryAdminStudentsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const search = query.search?.trim();

    const where: Prisma.StudentProfileWhereInput = {};
    if (query.departmentId) {
      where.departmentId = query.departmentId;
    }
    if (query.programId) {
      where.programId = query.programId;
    }
    if (query.accountStatus) {
      where.user = { accountStatus: query.accountStatus };
    }
    if (search && search.length > 0) {
      where.OR = [
        { studentIdNumber: { contains: search, mode: 'insensitive' } },
        { verifiedStudentIdNumber: { contains: search, mode: 'insensitive' } },
        { user: { fullName: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [
      total,
      profiles,
      allTotal,
      verifiedCount,
      pendingCount,
      underReviewCount,
      rejectedCount,
      suspendedCount,
    ] = await Promise.all([
      this.prisma.studentProfile.count({ where }),
      this.prisma.studentProfile.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          studentIdNumber: true,
          verifiedStudentIdNumber: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              accountStatus: true,
              isActive: true,
              createdAt: true,
            },
          },
          program: { select: { id: true, code: true, name: true, degreeLevel: true } },
          department: { select: { id: true, code: true, name: true } },
          session: { select: { id: true, code: true, name: true } },
          term: { select: { id: true, name: true, sequenceOrder: true } },
          batch: { select: { id: true, code: true, name: true } },
          section: { select: { id: true, code: true, name: true } },
          verificationRequests: {
            orderBy: { submittedAtUtc: 'desc' },
            take: 1,
            select: {
              id: true,
              status: true,
              attemptNumber: true,
              submittedAtUtc: true,
              reviewedAtUtc: true,
              rejectionReason: true,
            },
          },
        },
      }),
      this.prisma.studentProfile.count(),
      this.prisma.studentProfile.count({
        where: { user: { accountStatus: AccountStatus.VERIFIED } },
      }),
      this.prisma.studentProfile.count({
        where: { user: { accountStatus: AccountStatus.PENDING_VERIFICATION } },
      }),
      this.prisma.studentProfile.count({
        where: { user: { accountStatus: AccountStatus.UNDER_REVIEW } },
      }),
      this.prisma.studentProfile.count({
        where: { user: { accountStatus: AccountStatus.REJECTED } },
      }),
      this.prisma.studentProfile.count({
        where: {
          user: {
            accountStatus: { in: [AccountStatus.SUSPENDED, AccountStatus.DEACTIVATED] },
          },
        },
      }),
    ]);

    return {
      items: profiles.map((p) => ({
        profileId: p.id,
        userId: p.user.id,
        fullName: p.user.fullName,
        email: p.user.email,
        phone: p.user.phone,
        accountStatus: p.user.accountStatus,
        isActive: p.user.isActive,
        studentIdNumber: p.studentIdNumber,
        verifiedStudentIdNumber: p.verifiedStudentIdNumber,
        createdAt: p.createdAt,
        program: p.program,
        department: p.department,
        session: p.session,
        term: p.term,
        batch: p.batch,
        section: p.section,
        latestVerification: p.verificationRequests[0] ?? null,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        total: allTotal,
        verified: verifiedCount,
        pendingVerification: pendingCount,
        underReview: underReviewCount,
        rejected: rejectedCount,
        restricted: suspendedCount,
      },
    };
  }

  @Patch(':profileId/enrollment')
  @RequirePermissions(PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE)
  @ApiOkResponse({ description: 'Assign or update student academic cohort enrollment' })
  async updateEnrollment(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('profileId', ParseUUIDPipe) profileId: string,
    @Body() dto: UpdateStudentEnrollmentDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const profile = await tx.studentProfile.findUnique({
        where: { id: profileId },
        select: { id: true, userId: true },
      });
      if (!profile) {
        throw new NotFoundException('Student profile not found');
      }

      const [department, term, batch, section] = await Promise.all([
        tx.department.findUnique({
          where: { id: dto.departmentId },
          select: { id: true, programId: true },
        }),
        tx.academicTerm.findUnique({
          where: { id: dto.termId },
          select: { id: true, sessionId: true },
        }),
        tx.batch.findUnique({
          where: { id: dto.batchId },
          select: { id: true, departmentId: true, termId: true },
        }),
        tx.section.findUnique({
          where: { id: dto.sectionId },
          select: { id: true, batchId: true },
        }),
      ]);

      if (!department || department.programId !== dto.programId) {
        throw new BadRequestException('Department does not belong to selected program');
      }
      if (!term || term.sessionId !== dto.sessionId) {
        throw new BadRequestException('Term does not belong to selected session');
      }
      if (!batch || batch.departmentId !== dto.departmentId || batch.termId !== dto.termId) {
        throw new BadRequestException('Batch does not belong to selected department and term');
      }
      if (!section || section.batchId !== dto.batchId) {
        throw new BadRequestException('Section does not belong to selected batch');
      }

      const updatedProfile = await tx.studentProfile.update({
        where: { id: profileId },
        data: {
          programId: dto.programId,
          departmentId: dto.departmentId,
          sessionId: dto.sessionId,
          termId: dto.termId,
          batchId: dto.batchId,
          sectionId: dto.sectionId,
        },
        select: {
          id: true,
          program: { select: { id: true, code: true, name: true } },
          department: { select: { id: true, code: true, name: true } },
          session: { select: { id: true, code: true, name: true } },
          term: { select: { id: true, name: true, sequenceOrder: true } },
          batch: { select: { id: true, code: true, name: true } },
          section: { select: { id: true, code: true, name: true } },
        },
      });

      await tx.studentEnrollment.updateMany({
        where: {
          studentProfileId: profileId,
          termId: { not: dto.termId },
          isActive: true,
        },
        data: { isActive: false },
      });

      const enrollment = await tx.studentEnrollment.upsert({
        where: {
          studentProfileId_termId: {
            studentProfileId: profileId,
            termId: dto.termId,
          },
        },
        update: {
          sectionId: dto.sectionId,
          isActive: true,
        },
        create: {
          studentProfileId: profileId,
          termId: dto.termId,
          sectionId: dto.sectionId,
          isActive: true,
        },
      });

      await this.auditService.record(
        {
          actorUserId: actor.id,
          action: 'STUDENT_ENROLLMENT_UPDATED',
          entityType: 'student_enrollment',
          entityId: enrollment.id,
          metadata: {
            studentProfileId: profileId,
            sectionId: dto.sectionId,
            termId: dto.termId,
          },
        },
        tx,
      );

      return {
        profileId: updatedProfile.id,
        enrollmentId: enrollment.id,
        program: updatedProfile.program,
        department: updatedProfile.department,
        session: updatedProfile.session,
        term: updatedProfile.term,
        batch: updatedProfile.batch,
        section: updatedProfile.section,
      };
    });
  }
}
