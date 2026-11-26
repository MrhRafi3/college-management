import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getServerEnv } from '@/lib/env';
import {
  SESSION_COOKIE_NAME,
  assertSameOrigin,
  buildSessionCookieOptions,
  sealSession,
} from '@/lib/session-cookie';

interface UpstreamLoginShape {
  success?: boolean;
  data?: {
    accessToken?: string;
    refreshToken?: string;
    user?: unknown;
  };
  error?: {
    code?: string;
    message?: string;
  };
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'CSRF_FORBIDDEN', message: 'Cross-origin request rejected' },
      },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid JSON request body' },
      },
      { status: 400 },
    );
  }

  const credentials = body as { email?: unknown; password?: unknown } | null;
  if (
    !credentials ||
    typeof credentials.email !== 'string' ||
    credentials.email.trim().length === 0 ||
    typeof credentials.password !== 'string' ||
    credentials.password.length === 0
  ) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email and password are required' },
      },
      { status: 400 },
    );
  }

  const env = getServerEnv();
  const baseUrl = env.API_BASE_URL.replace(/\/+$/, '');
  const requestId = request.headers.get('x-request-id') ?? randomUUID();

  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-request-id': requestId,
      },
      body: JSON.stringify({
        email: credentials.email.trim(),
        password: credentials.password,
      }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'BACKEND_UNAVAILABLE', message: 'Authentication service is unreachable' },
      },
      { status: 503 },
    );
  }

  let parsed: UpstreamLoginShape | null = null;
  try {
    parsed = (await upstream.json()) as UpstreamLoginShape;
  } catch {
    parsed = null;
  }

  if (!upstream.ok || !parsed?.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: parsed?.error?.code ?? 'AUTHENTICATION_FAILED',
          message:
            parsed?.error?.message ??
            (upstream.status === 404
              ? 'Backend authentication module is scheduled for Phase 2'
              : 'Authentication failed'),
        },
      },
      { status: upstream.status >= 400 ? upstream.status : 502 },
    );
  }

  const accessToken = parsed.data?.accessToken;
  const refreshToken = parsed.data?.refreshToken;
  if (
    typeof accessToken !== 'string' ||
    accessToken.length === 0 ||
    typeof refreshToken !== 'string' ||
    refreshToken.length === 0
  ) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INVALID_AUTH_RESPONSE',
          message: 'Authentication server returned an incomplete token payload',
        },
      },
      { status: 502 },
    );
  }

  const now = Date.now();
  const sealed = sealSession(
    {
      accessToken,
      refreshToken,
      sessionStartedAt: now,
      lastActivityAt: now,
    },
    env.SESSION_SECRET,
  );

  const response = NextResponse.json(
    {
      success: true,
      data: {
        authenticated: true,
        user: parsed.data?.user ?? null,
      },
    },
    { status: 200 },
  );

  response.cookies.set(
    SESSION_COOKIE_NAME,
    sealed,
    buildSessionCookieOptions(request.nextUrl.protocol, env.COOKIE_SECURE),
  );
  return response;
}
