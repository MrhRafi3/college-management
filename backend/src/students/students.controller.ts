import { Controller, Get, NotFoundException, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser, RequirePermissions } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../auth/guards/permissions.guard.js';
import { VerifiedStudentGuard } from '../auth/guards/verified-student.guard.js';
import { PERMISSIONS } from '../prisma/baseline-seed.js';
import { PrismaService } from '../prisma/prisma.service.js';

@ApiTags('Students')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, VerifiedStudentGuard, PermissionsGuard)
@Controller('students')
export class StudentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me/academic')
  @RequirePermissions(PERMISSIONS.STUDENT_PROFILE_READ)
  async getOwnAcademic(@CurrentUser() user: AuthenticatedUser) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        studentIdNumber: true,
        verifiedStudentIdNumber: true,
        program: { select: { id: true, code: true, name: true, degreeLevel: true } },
        department: { select: { id: true, code: true, name: true } },
        session: { select: { id: true, code: true, name: true } },
        term: { select: { id: true, name: true, sequenceOrder: true } },
        batch: { select: { id: true, code: true, name: true } },
        section: {
          select: {
            id: true,
            code: true,
            name: true,
            subjectOfferings: {
              where: { isActive: true },
              select: {
                id: true,
                subject: {
                  select: { id: true, code: true, name: true, creditHours: true },
                },
              },
            },
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Verified student profile not found');
    }

    return profile;
  }
}
