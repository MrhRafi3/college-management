import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { securityConfig } from '../config/security.config.js';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  tv: number;
  typ: 'access';
  iat: number;
  exp: number;
  jti: string;
}

const JWT_HEADER_B64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
  'base64url',
);

@Injectable()
export class JwtTokenService {
  constructor(
    @Inject(securityConfig.KEY)
    private readonly config: ConfigType<typeof securityConfig>,
  ) {}

  get accessTokenTtlSeconds(): number {
    return this.config.accessTokenTtlSeconds;
  }

  get refreshTokenTtlSeconds(): number {
    return this.config.refreshTokenTtlSeconds;
  }

  signAccessToken(input: { userId: string; email: string; tokenVersion: number }): string {
    const nowSec = Math.floor(Date.now() / 1000);
    const claims: AccessTokenClaims = {
      sub: input.userId,
      email: input.email,
      tv: input.tokenVersion,
      typ: 'access',
      iat: nowSec,
      exp: nowSec + this.config.accessTokenTtlSeconds,
      jti: randomUUID(),
    };

    const payloadB64 = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
    const signingInput = `${JWT_HEADER_B64}.${payloadB64}`;
    const sig = createHmac('sha256', this.config.jwtAccessSecret)
      .update(signingInput)
      .digest('base64url');
    return `${signingInput}.${sig}`;
  }

  verifyAccessToken(token: string): AccessTokenClaims {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Malformed access token',
      });
    }

    const [headerB64, payloadB64, sigB64] = parts;
    if (!headerB64 || !payloadB64 || !sigB64) {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Malformed access token',
      });
    }

    let header: { alg?: string; typ?: string };
    try {
      header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
        alg?: string;
        typ?: string;
      };
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Malformed token header',
      });
    }

    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Unsupported token algorithm',
      });
    }

    const signingInput = `${headerB64}.${payloadB64}`;
    const expectedSig = createHmac('sha256', this.config.jwtAccessSecret)
      .update(signingInput)
      .digest('base64url');

    const providedBuf = Buffer.from(sigB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Invalid access token signature',
      });
    }

    let claims: Partial<AccessTokenClaims>;
    try {
      claims = JSON.parse(
        Buffer.from(payloadB64, 'base64url').toString('utf8'),
      ) as Partial<AccessTokenClaims>;
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Malformed token payload',
      });
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      claims.typ !== 'access' ||
      typeof claims.sub !== 'string' ||
      typeof claims.email !== 'string' ||
      typeof claims.tv !== 'number' ||
      typeof claims.exp !== 'number' ||
      typeof claims.iat !== 'number' ||
      typeof claims.jti !== 'string'
    ) {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Incomplete access token claims',
      });
    }

    if (claims.exp <= nowSec) {
      throw new UnauthorizedException({
        code: 'ACCESS_TOKEN_EXPIRED',
        message: 'Access token has expired',
      });
    }

    return claims as AccessTokenClaims;
  }

  generateOpaqueToken(): string {
    return randomBytes(48).toString('base64url');
  }

  hashOpaqueToken(rawToken: string): string {
    return createHash('sha256').update(rawToken, 'utf8').digest('hex');
  }
}
