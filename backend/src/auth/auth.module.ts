import { Global, Module } from '@nestjs/common';
import { PasswordHasherService } from '../common/crypto/password-hasher.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { PermissionsGuard } from './guards/permissions.guard.js';
import { VerifiedStudentGuard } from './guards/verified-student.guard.js';
import { JwtTokenService } from './jwt-token.service.js';

@Global()
@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtTokenService,
    PasswordHasherService,
    JwtAuthGuard,
    PermissionsGuard,
    VerifiedStudentGuard,
  ],
  exports: [
    AuthService,
    JwtTokenService,
    PasswordHasherService,
    JwtAuthGuard,
    PermissionsGuard,
    VerifiedStudentGuard,
  ],
})
export class AuthModule {}
