import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME } from './lib/session-cookie';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/students',
  '/verifications',
  '/academics',
  '/teachers',
  '/routine',
  '/notices',
  '/attendance',
  '/assignments',
  '/results',
  '/reports',
  '/settings',
];

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  const { pathname } = request.nextUrl;

  if (!hasSession && PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/students/:path*',
    '/verifications/:path*',
    '/academics/:path*',
    '/teachers/:path*',
    '/routine/:path*',
    '/notices/:path*',
    '/attendance/:path*',
    '/assignments/:path*',
    '/results/:path*',
    '/reports/:path*',
    '/settings/:path*',
  ],
};
