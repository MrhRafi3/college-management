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
  type SessionPayload,
} from '@/lib/session-cookie';

interface UpstreamRefreshShape {
  success?: boolean;
  data?: {
    accessToken?: string;
    refreshToken?: string;
  };
}

const STRIPPED_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-encoding',
  'set-cookie',
]);

function isSafeProxySegments(segments: string[]): boolean {
  if (segments.length === 0) {
    return false;
  }
  for (const segment of segments) {
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return false;
    }
    if (
      !decoded ||
      decoded === '.' ||
      decoded === '..' ||
      decoded.includes('/') ||
      decoded.includes('\\') ||
      decoded.includes('\0')
    ) {
      return false;
    }
  }
  return true;
}

function buildUpstreamHeaders(
  request: NextRequest,
  accessToken: string,
  requestId: string,
): Headers {
  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  const accept = request.headers.get('accept');
  const range = request.headers.get('range');

  if (contentType) headers.set('content-type', contentType);
  if (accept) headers.set('accept', accept);
  if (range) headers.set('range', range);
  headers.set('authorization', `Bearer ${accessToken}`);
  headers.set('x-request-id', requestId);
  return headers;
}

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path: pathSegments } = await context.params;
  const env = getServerEnv();

  if (!assertSameOrigin(request)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'CSRF_FORBIDDEN', message: 'Cross-origin request rejected' },
      },
      { status: 403 },
    );
  }

  if (!isSafeProxySegments(pathSegments)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INVALID_PROXY_PATH', message: 'Invalid proxy target path' },
      },
      { status: 400 },
    );
  }

  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = rawCookie ? unsealSession(rawCookie, env.SESSION_SECRET) : null;
  if (!session) {
    const res = NextResponse.json(
      {
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Session invalid or expired' },
      },
      { status: 401 },
    );
    if (rawCookie) {
      res.cookies.set(SESSION_COOKIE_NAME, '', {
        ...buildSessionCookieOptions(request.nextUrl.protocol, env.COOKIE_SECURE),
        maxAge: 0,
      });
    }
    return res;
  }

  const baseUrl = env.API_BASE_URL.replace(/\/+$/, '');
  const targetUrl = `${baseUrl}/${pathSegments.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const requestId = request.headers.get('x-request-id') ?? randomUUID();

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const bodyBuffer = hasBody ? await request.arrayBuffer() : undefined;

  let activeSession: SessionPayload = session;
  let upstream: Response;

  try {
    upstream = await fetch(targetUrl, {
      method: request.method,
      headers: buildUpstreamHeaders(request, activeSession.accessToken, requestId),
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: 'no-store',
    });

    if (upstream.status === 401) {
      const rotated = await withSingleFlightRefresh(session.refreshToken, async () => {
        const refreshRes = await fetch(`${baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-request-id': requestId,
          },
          body: JSON.stringify({ refreshToken: session.refreshToken }),
          cache: 'no-store',
        });
        if (!refreshRes.ok) {
          return null;
        }
        const payload = (await refreshRes.json()) as UpstreamRefreshShape;
        const nextAccess = payload?.data?.accessToken;
        const nextRefresh = payload?.data?.refreshToken;
        if (
          !payload?.success ||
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
        const unauthRes = NextResponse.json(
          {
            success: false,
            error: { code: 'UNAUTHENTICATED', message: 'Session refresh failed' },
          },
          { status: 401 },
        );
        unauthRes.cookies.set(SESSION_COOKIE_NAME, '', {
          ...buildSessionCookieOptions(request.nextUrl.protocol, env.COOKIE_SECURE),
          maxAge: 0,
        });
        return unauthRes;
      }

      activeSession = {
        accessToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        sessionStartedAt: session.sessionStartedAt,
        lastActivityAt: Date.now(),
      };

      upstream = await fetch(targetUrl, {
        method: request.method,
        headers: buildUpstreamHeaders(request, activeSession.accessToken, requestId),
        body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
        cache: 'no-store',
      });
    }
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'BACKEND_UNAVAILABLE', message: 'Backend API is unreachable' },
      },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!STRIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  const refreshedSealed = sealSession(
    {
      ...activeSession,
      lastActivityAt: Date.now(),
    },
    env.SESSION_SECRET,
  );

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
  response.cookies.set(
    SESSION_COOKIE_NAME,
    refreshedSealed,
    buildSessionCookieOptions(request.nextUrl.protocol, env.COOKIE_SECURE),
  );
  return response;
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
