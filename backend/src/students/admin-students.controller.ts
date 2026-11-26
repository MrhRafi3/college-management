import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { AccountStatus, Prisma } from '../generated/prisma/client.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryAdminStudentsDto } from './dto/admin-students.dto.js';

@ApiTags('Admin Students')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/students')
export class AdminStudentsController {
  constructor(private readonly prisma: PrismaService) {}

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
}
