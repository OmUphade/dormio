import { NextResponse } from 'next/server';

const PROTECTED_PREFIXES = ['/me', '/stay', '/manage', '/owner', '/guard', '/admin'];
const AUTH_ROUTES = ['/login', '/register', '/reset-password'];

export function middleware(request) {
  const { pathname } = request.nextUrl;

  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;
  const isAuthenticated = Boolean(accessToken || refreshToken);

  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));

  // If trying to access protected route without any token cookie, redirect to login
  if (isProtectedRoute && !isAuthenticated) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If already authenticated and visiting login/register, redirect to marketplace or dashboard
  if (isAuthRoute && isAuthenticated && !request.nextUrl.searchParams.has('registered')) {
    return NextResponse.redirect(new URL('/search', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/me/:path*',
    '/stay/:path*',
    '/manage/:path*',
    '/owner/:path*',
    '/guard/:path*',
    '/admin/:path*',
    '/login',
    '/register',
    '/reset-password',
  ],
};
