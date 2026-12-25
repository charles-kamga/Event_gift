import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/shared/auth/admin-session';

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/admin';
  }
  return raw;
}

/**
 * Middleware perimetrique centralise :
 * - Protege toutes les interfaces internes (/admin/*, /suivi/*) et APIs privees
 *   (/api/admin/*, /api/orders/*, /api/invoices/*).
 * - Verifie le cookie de session signe `electrolux_admin_session` (HMAC-SHA256 + expiration).
 *   La revocation serveur est ensuite controlee dans les layouts / Server Actions / APIs
 *   (node runtime via `admin_sessions`).
 * - Redirige les pages vers /admin/login?next=... et repond 401 JSON sur /api/*.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApiRoute = pathname.startsWith('/api/');

  const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const isValidHmac = adminToken ? await verifyAdminSessionToken(adminToken) : false;

  if (pathname === '/admin/login') {
    const wasRevoked = request.nextUrl.searchParams.get('revoked') === '1';
    if (wasRevoked) {
      // Nettoie le cookie revoque cote navigateur pour eviter toute boucle
      const response = NextResponse.next();
      response.cookies.delete(ADMIN_SESSION_COOKIE);
      return response;
    }

    if (isValidHmac) {
      const target = sanitizeNextPath(request.nextUrl.searchParams.get('next'));
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = target.split('?')[0] || '/admin';
      redirectUrl.search = target.includes('?') ? target.slice(target.indexOf('?')) : '';
      return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.next();
  }

  if (!isValidHmac) {
    if (isApiRoute) {
      return NextResponse.json(
        { error: 'Authentification administrateur requise.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/admin/login';
    loginUrl.search = '';
    const requested = `${pathname}${search}`;
    if (requested && requested !== '/admin') {
      loginUrl.searchParams.set('next', requested);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/suivi/:path*',
    '/api/admin/:path*',
    '/api/orders/:path*',
    '/api/invoices/:path*',
  ],
};
