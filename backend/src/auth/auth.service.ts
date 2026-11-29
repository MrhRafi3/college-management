import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service.js';
import { PasswordHasherService } from '../common/crypto/password-hasher.service.js';
import { AccountStatus, TeacherInviteStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedUser } from './auth.types.js';
import type {
  AcceptTeacherInviteDto,
  AuthTokensDto,
  AuthUserSummaryDto,
  ChangePasswordDto,
  LoginDto,
  LogoutDto,
  RefreshResponseDto,
  RefreshTokenDto,
  UpdateProfileDto,
} from './dto/auth.dto.js';
import { JwtTokenService } from './jwt-token.service.js';

const DEMO_LOGIN_EMAILS = new Set<string>([
  'admin@saic.local',
  'teacher@saic.local',
  'student@saic.local',
]);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly jwtTokenService: JwtTokenService,
    private readonly auditService: AuditService,
  ) {}

  private isDemoLoginBypassAllowed(normalizedEmail: string, password: string): boolean {
    return (
      process.env.NODE_ENV === 'development' &&
      process.env.DEMO_LOGIN_ENABLED === 'true' &&
      password.trim().length > 0 &&
      DEMO_LOGIN_EMAILS.has(normalizedEmail)
    );
  }

  async login(
    dto: LoginDto,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthTokensDto> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
        userPermissions: {
          include: { permission: true },
        },
      },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const demoBypassAllowed = this.isDemoLoginBypassAllowed(email, dto.password);
    const passwordMatches = demoBypassAllowed
      ? true
      : await this.passwordHasher.verifyPassword(user.passwordHash, dto.password);
    if (!passwordMatches) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    if (!user.isActive) {
      throw new ForbiddenException({
        code: 'ACCOUNT_DISABLED',
        message: 'Account is inactive',
      });
    }

    if (
      user.accountStatus === AccountStatus.SUSPENDED ||
      user.accountStatus === AccountStatus.DEACTIVATED ||
      user.accountStatus === AccountStatus.INCOMPLETE
    ) {
      throw new ForbiddenException({
        code: 'ACCOUNT_STATUS_BLOCKED',
        message: `Account status ${user.accountStatus} is not permitted to sign in`,
      });
    }

    const roles = user.userRoles.map((ur) => ur.role.code);
    const permissionSet = new Set<string>();
    for (const ur of user.userRoles) {
      for (const rp of ur.role.rolePermissions) {
        permissionSet.add(rp.permission.code);
      }
    }
    for (const up of user.userPermissions) {
      permissionSet.add(up.permission.code);
    }

    const rawRefreshToken = this.jwtTokenService.generateOpaqueToken();
    const tokenHash = this.jwtTokenService.hashOpaqueToken(rawRefreshToken);
    const expiresAtUtc = new Date(Date.now() + this.jwtTokenService.refreshTokenTtlSeconds * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.refreshSession.create({
        data: {
          userId: user.id,
          familyId: randomUUID(),
          tokenHash,
          expiresAtUtc,
          userAgent: meta?.userAgent?.slice(0, 250),
          ipAddress: meta?.ipAddress?.slice(0, 64),
        },
      });

      await this.auditService.record(
        {
          actorUserId: user.id,
          action: 'AUTH_LOGIN',
          entityType: 'user',
          entityId: user.id,
          metadata: { roles },
        },
        tx,
      );
    });

    const accessToken = this.jwtTokenService.signAccessToken({
      userId: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
    });

    const summary: AuthUserSummaryDto = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      accountStatus: user.accountStatus,
      roles,
      permissions: [...permissionSet].sort(),
    };

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresInSeconds: this.jwtTokenService.accessTokenTtlSeconds,
      user: summary,
    };
  }

  async refresh(
    dto: RefreshTokenDto,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<RefreshResponseDto> {
    const tokenHash = this.jwtTokenService.hashOpaqueToken(dto.refreshToken);
    const now = new Date();

    const outcome = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.refreshSession.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (!existing) {
        return { kind: 'invalid' as const };
      }

      if (existing.revokedAtUtc !== null) {
        // Reuse detection: revoke entire token family and commit before throwing 401.
        await tx.refreshSession.updateMany({
          where: { familyId: existing.familyId, revokedAtUtc: null },
          data: {
            revokedAtUtc: now,
            revokedReason: 'REUSE_DETECTED',
          },
        });
        await this.auditService.record(
          {
            actorUserId: existing.userId,
            action: 'AUTH_REFRESH_REUSE_DETECTED',
            entityType: 'refresh_session',
            entityId: existing.familyId,
          },
          tx,
        );
        return { kind: 'reused' as const };
      }

      if (existing.expiresAtUtc <= now) {
        await tx.refreshSession.update({
          where: { id: existing.id },
          data: { revokedAtUtc: now, revokedReason: 'EXPIRED' },
        });
        return { kind: 'expired' as const };
      }

      if (
        !existing.user.isActive ||
        existing.user.accountStatus === AccountStatus.SUSPENDED ||
        existing.user.accountStatus === AccountStatus.DEACTIVATED
      ) {
        return { kind: 'disabled' as const };
      }

      const nextRawRefresh = this.jwtTokenService.generateOpaqueToken();
      const nextHash = this.jwtTokenService.hashOpaqueToken(nextRawRefresh);
      const nextExpiresAt = new Date(
        Date.now() + this.jwtTokenService.refreshTokenTtlSeconds * 1000,
      );

      const nextSession = await tx.refreshSession.create({
        data: {
          userId: existing.userId,
          familyId: existing.familyId,
          tokenHash: nextHash,
          expiresAtUtc: nextExpiresAt,
          userAgent: meta?.userAgent?.slice(0, 250),
          ipAddress: meta?.ipAddress?.slice(0, 64),
        },
      });

      const rotatedCount = await tx.refreshSession.updateMany({
        where: { id: existing.id, revokedAtUtc: null },
        data: {
          revokedAtUtc: now,
          revokedReason: 'ROTATED',
          replacedBySessionId: nextSession.id,
        },
      });

      if (rotatedCount.count !== 1) {
        return { kind: 'reused' as const };
      }

      const accessToken = this.jwtTokenService.signAccessToken({
        userId: existing.user.id,
        email: existing.user.email,
        tokenVersion: existing.user.tokenVersion,
      });

      return {
        kind: 'ok' as const,
        payload: {
          accessToken,
          refreshToken: nextRawRefresh,
          expiresInSeconds: this.jwtTokenService.accessTokenTtlSeconds,
        },
      };
    });

    switch (outcome.kind) {
      case 'invalid':
        throw new UnauthorizedException({
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Refresh token is invalid',
        });
      case 'reused':
        throw new UnauthorizedException({
          code: 'REFRESH_TOKEN_REUSED',
          message: 'Refresh token has already been rotated or revoked',
        });
      case 'expired':
        throw new UnauthorizedException({
          code: 'REFRESH_TOKEN_EXPIRED',
          message: 'Refresh token has expired',
        });
      case 'disabled':
        throw new ForbiddenException({
          code: 'ACCOUNT_DISABLED',
          message: 'User account is disabled',
        });
      case 'ok':
        return outcome.payload;
    }
  }

  async logout(user: AuthenticatedUser, dto: LogoutDto): Promise<{ loggedOut: boolean }> {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      if (dto.allSessions) {
        await tx.refreshSession.updateMany({
          where: { userId: user.id, revokedAtUtc: null },
          data: { revokedAtUtc: now, revokedReason: 'USER_LOGOUT_ALL' },
        });
      } else if (dto.refreshToken) {
        const tokenHash = this.jwtTokenService.hashOpaqueToken(dto.refreshToken);
        await tx.refreshSession.updateMany({
          where: { userId: user.id, tokenHash, revokedAtUtc: null },
          data: { revokedAtUtc: now, revokedReason: 'USER_LOGOUT' },
        });
      } else {
        await tx.refreshSession.updateMany({
          where: { userId: user.id, revokedAtUtc: null },
          data: { revokedAtUtc: now, revokedReason: 'USER_LOGOUT' },
        });
      }

      await this.auditService.record(
        {
          actorUserId: user.id,
          action: 'AUTH_LOGOUT',
          entityType: 'user',
          entityId: user.id,
        },
        tx,
      );
    });

    return { loggedOut: true };
  }

  async getMe(user: AuthenticatedUser) {
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        accountStatus: true,
        createdAt: true,
        studentProfile: {
          select: {
            id: true,
            studentIdNumber: true,
            verifiedStudentIdNumber: true,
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
                rejectionReason: true,
                attemptNumber: true,
                submittedAtUtc: true,
                reviewedAtUtc: true,
              },
            },
          },
        },
        teacherProfile: {
          select: {
            id: true,
            employeeCode: true,
            designation: true,
            qualification: true,
            department: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });

    if (!dbUser) {
      throw new NotFoundException('User not found');
    }

    return {
      user: {
        id: dbUser.id,
        email: dbUser.email,
        phone: dbUser.phone,
        fullName: dbUser.fullName,
        accountStatus: dbUser.accountStatus,
        roles: user.roles,
        permissions: user.permissions,
        createdAt: dbUser.createdAt,
      },
      studentProfile: dbUser.studentProfile,
      teacherProfile: dbUser.teacherProfile,
    };
  }

  async acceptTeacherInvite(dto: AcceptTeacherInviteDto) {
    const tokenHash = this.jwtTokenService.hashOpaqueToken(dto.token);
    const now = new Date();
    const passwordHash = await this.passwordHasher.hashPassword(dto.password);

    return this.prisma.$transaction(async (tx) => {
      const invite = await tx.teacherInvitation.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (!invite) {
        throw new BadRequestException({
          code: 'INVALID_INVITE_TOKEN',
          message: 'Teacher invitation token is invalid',
        });
      }

      if (invite.status !== TeacherInviteStatus.PENDING) {
        throw new BadRequestException({
          code: 'INVITE_ALREADY_CONSUMED',
          message: `Invitation status is ${invite.status}`,
        });
      }

      if (invite.expiresAtUtc <= now) {
        await tx.teacherInvitation.update({
          where: { id: invite.id },
          data: { status: TeacherInviteStatus.EXPIRED },
        });
        throw new BadRequestException({
          code: 'INVITE_EXPIRED',
          message: 'Teacher invitation has expired',
        });
      }

      await tx.user.update({
        where: { id: invite.userId },
        data: {
          passwordHash,
          phone: dto.phone?.trim() || undefined,
          accountStatus: AccountStatus.VERIFIED,
          emailVerifiedAtUtc: now,
          isActive: true,
        },
      });

      if (dto.qualification !== undefined) {
        await tx.teacherProfile.updateMany({
          where: { userId: invite.userId },
          data: { qualification: dto.qualification.trim() || null },
        });
      }

      await tx.teacherInvitation.update({
        where: { id: invite.id },
        data: {
          status: TeacherInviteStatus.ACCEPTED,
          acceptedAtUtc: now,
        },
      });

      await this.auditService.record(
        {
          actorUserId: invite.userId,
          action: 'TEACHER_INVITE_ACCEPTED',
          entityType: 'teacher_invitation',
          entityId: invite.id,
        },
        tx,
      );

      return {
        activated: true,
        email: invite.user.email,
      };
    });
  }

  async updateMyProfile(user: AuthenticatedUser, dto: UpdateProfileDto) {
    const phone = dto.phone.trim();

    await this.prisma.$transaction(async (tx) => {
      const existingPhone = await tx.user.findFirst({
        where: { phone, id: { not: user.id } },
        select: { id: true },
      });
      if (existingPhone) {
        throw new ConflictException({
          code: 'PHONE_ALREADY_REGISTERED',
          message: 'Phone number is already in use',
        });
      }

      await tx.user.update({
        where: { id: user.id },
        data: { phone },
      });

      await this.auditService.record(
        {
          actorUserId: user.id,
          action: 'AUTH_PROFILE_UPDATED',
          entityType: 'user',
          entityId: user.id,
          metadata: { fields: ['phone'] },
        },
        tx,
      );
    });

    return this.getMe(user);
  }

  async changeMyPassword(user: AuthenticatedUser, dto: ChangePasswordDto) {
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true, isActive: true },
    });
    if (!dbUser || !dbUser.isActive) {
      throw new NotFoundException('User not found');
    }
    if (!dbUser.passwordHash) {
      throw new BadRequestException('Password login is not configured for this account');
    }

    const validCurrent = await this.passwordHasher.verifyPassword(
      dbUser.passwordHash,
      dto.currentPassword,
    );
    if (!validCurrent) {
      throw new UnauthorizedException({
        code: 'INVALID_CURRENT_PASSWORD',
        message: 'Current password is incorrect',
      });
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from current password');
    }

    const nextHash = await this.passwordHasher.hashPassword(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: nextHash, tokenVersion: { increment: 1 } },
      });
      await tx.refreshSession.updateMany({
        where: { userId: user.id, revokedAtUtc: null },
        data: { revokedAtUtc: new Date(), revokedReason: 'PASSWORD_CHANGED' },
      });

      await this.auditService.record(
        {
          actorUserId: user.id,
          action: 'AUTH_PASSWORD_CHANGED',
          entityType: 'user',
          entityId: user.id,
        },
        tx,
      );
    });

    return { passwordChanged: true };
  }
}
