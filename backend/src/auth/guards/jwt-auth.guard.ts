import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AccountStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedUser } from '../auth.types.js';
import { IS_PUBLIC_KEY } from '../decorators/auth.decorators.js';
import { JwtTokenService } from '../jwt-token.service.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtTokenService: JwtTokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Bearer access token is required',
      });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Bearer access token is required',
      });
    }

    const claims = this.jwtTokenService.verifyAccessToken(token);

    // Reload user roles, permissions, and account status from PostgreSQL so
    // revocations, suspensions, and permission edits take effect immediately.
    const user = await this.prisma.user.findUnique({
      where: { id: claims.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        accountStatus: true,
        tokenVersion: true,
        isActive: true,
        userRoles: {
          select: {
            role: {
              select: {
                code: true,
                rolePermissions: {
                  select: {
                    permission: {
                      select: { code: true },
                    },
                  },
                },
              },
            },
          },
        },
        userPermissions: {
          select: {
            permission: {
              select: { code: true },
            },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'User account is inactive or no longer exists',
      });
    }

    if (
      user.accountStatus === AccountStatus.SUSPENDED ||
      user.accountStatus === AccountStatus.DEACTIVATED
    ) {
      throw new ForbiddenException({
        code: 'ACCOUNT_DISABLED',
        message: `Account status ${user.accountStatus} cannot access the platform`,
      });
    }

    if (user.tokenVersion !== claims.tv) {
      throw new UnauthorizedException({
        code: 'TOKEN_REVOKED',
        message: 'Session has been invalidated; please sign in again',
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

    request.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      accountStatus: user.accountStatus,
      tokenVersion: user.tokenVersion,
      roles,
      permissions: [...permissionSet].sort(),
    };

    return true;
  }
}
