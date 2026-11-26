import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getServerEnv } from '@/lib/env';
import { withSingleFlightRefresh } from '@/lib/refresh-lock';
import {
  SESSION_COOKIE_NAME,
  assertSameOrigin,
  buildSessionCookieOptions,
  sealSession,
  unsealSession,
} from '@/lib/session-cookie';

interface UpstreamRefreshShape {
  success?: boolean;
  data?: {
    accessToken?: string;
    refreshToken?: string;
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

  const env = getServerEnv();
  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = rawCookie ? unsealSession(rawCookie, env.SESSION_SECRET) : null;

  if (!session) {
    const response = NextResponse.json(
      {
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Session invalid or expired' },
      },
      { status: 401 },
    );
    if (rawCookie) {
      response.cookies.set(SESSION_COOKIE_NAME, '', {
        ...buildSessionCookieOptions(request.nextUrl.protocol, env.COOKIE_SECURE),
        maxAge: 0,
      });
    }
    return response;
  }

  const baseUrl = env.API_BASE_URL.replace(/\/+$/, '');
  const requestId = request.headers.get('x-request-id') ?? randomUUID();

  try {
    const rotated = await withSingleFlightRefresh(session.refreshToken, async () => {
      const upstream = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-request-id': requestId,
        },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
        cache: 'no-store',
      });

      if (!upstream.ok) {
        return null;
      }

      const body = (await upstream.json()) as UpstreamRefreshShape;
      const nextAccess = body?.data?.accessToken;
      const nextRefresh = body?.data?.refreshToken;
      if (
        !body?.success ||
        typeof nextAccess !== 'string' ||
        nextAccess.length === 0 ||
        typeof nextRefresh !== 'string' ||
        nextRefresh.length === 0
      ) {
        return null;
      }

      return { accessToken: nextAccess, refreshToken: nextRefresh };
    });

    if (!rotated) {
      const response = NextResponse.json(
        {
          success: false,
          error: { code: 'UNAUTHENTICATED', message: 'Refresh token rejected or expired' },
        },
        { status: 401 },
      );
      response.cookies.set(SESSION_COOKIE_NAME, '', {
        ...buildSessionCookieOptions(request.nextUrl.protocol, env.COOKIE_SECURE),
        maxAge: 0,
      });
      return response;
    }

    const sealed = sealSession(
      {
        accessToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        sessionStartedAt: session.sessionStartedAt,
        lastActivityAt: Date.now(),
      },
      env.SESSION_SECRET,
    );

    const response = NextResponse.json(
      {
        success: true,
        data: { refreshed: true },
      },
      { status: 200 },
    );
    response.cookies.set(
      SESSION_COOKIE_NAME,
      sealed,
      buildSessionCookieOptions(request.nextUrl.protocol, env.COOKIE_SECURE),
    );
    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'BACKEND_UNAVAILABLE', message: 'Refresh service is unreachable' },
      },
      { status: 503 },
    );
  }
}
