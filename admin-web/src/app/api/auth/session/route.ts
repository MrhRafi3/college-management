import { NextResponse, type NextRequest } from 'next/server';
import { getServerEnv } from '@/lib/env';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
  unsealSession,
} from '@/lib/session-cookie';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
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

  return NextResponse.json(
    {
      success: true,
      data: {
        authenticated: true,
        sessionStartedAt: session.sessionStartedAt,
        lastActivityAt: session.lastActivityAt,
      },
    },
    { status: 200 },
  );
}
