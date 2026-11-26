import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getServerEnv } from '@/lib/env';
import {
  SESSION_COOKIE_NAME,
  assertSameOrigin,
  buildSessionCookieOptions,
  unsealSession,
} from '@/lib/session-cookie';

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

  if (session) {
    const baseUrl = env.API_BASE_URL.replace(/\/+$/, '');
    try {
      await fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${session.accessToken}`,
          'x-request-id': request.headers.get('x-request-id') ?? randomUUID(),
        },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
        cache: 'no-store',
      });
    } catch {
      // Best-effort upstream revocation; cookie clearing always proceeds.
    }
  }

  const response = NextResponse.json(
    {
      success: true,
      data: { authenticated: false },
    },
    { status: 200 },
  );

  response.cookies.set(SESSION_COOKIE_NAME, '', {
    ...buildSessionCookieOptions(request.nextUrl.protocol, env.COOKIE_SECURE),
    maxAge: 0,
  });

  return response;
}
