import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AccountStatus } from '../../generated/prisma/client.js';
import { SYSTEM_ROLES } from '../../prisma/baseline-seed.js';
import type { AuthenticatedUser } from '../auth.types.js';

@Injectable()
export class VerifiedStudentGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user || !user.roles.includes(SYSTEM_ROLES.STUDENT)) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Student role is required',
      });
    }

    if (user.accountStatus !== AccountStatus.VERIFIED) {
      throw new ForbiddenException({
        code: 'ACCOUNT_NOT_VERIFIED',
        message: `Student account status is ${user.accountStatus}; admin verification is required`,
      });
    }

    return true;
  }
}
