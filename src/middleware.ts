import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { verifyAdminSessionToken, ADMIN_SESSION_COOKIE } from '@/shared/auth/admin-session';

/**
 * Middleware perimetrique Back-Office (/admin/*) :
 * - Verifie le cookie de session admin personnalise (eg_admin_session) via HMAC-SHA256.
 * - Fallback sur Supabase Auth (role owner) si configuré pour compatibilite.
 * - Redirige vers /admin/login si aucune session admin valide.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith('/admin')) {
    return NextResponse.next();
  }

  // 1. Verifier le cookie de session admin personnalise (systeme principal)
  const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const isValidAdminSession = adminToken ? await verifyAdminSessionToken(adminToken) : false;

  if (isValidAdminSession) {
    // Session admin valide : autoriser l'acces
    if (pathname === '/admin/login') {
      const adminUrl = request.nextUrl.clone();
      adminUrl.pathname = '/admin';
      return NextResponse.redirect(adminUrl);
    }
    return NextResponse.next();
  }

  // 2. Fallback : verifier Supabase Auth si configure (pour compatibilite / migrations)
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (supabaseUrl && supabaseAnonKey) {
    let response = NextResponse.next({
      request: {
        headers: request.headers,
      },
    });

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>
        ) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const isOwner =
      Boolean(user) &&
      typeof user?.app_metadata === 'object' &&
      user.app_metadata !== null &&
      (user.app_metadata as Record<string, unknown>).role === 'owner';

    if (!isOwner && pathname !== '/admin/login') {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/admin/login';
      return NextResponse.redirect(loginUrl);
    }

    if (isOwner && pathname === '/admin/login') {
      const adminUrl = request.nextUrl.clone();
      adminUrl.pathname = '/admin';
      return NextResponse.redirect(adminUrl);
    }

    return response;
  }

  // 3. Ni session admin ni Supabase : rediriger vers login (sauf si deja sur login)
  if (pathname !== '/admin/login') {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/admin/login';
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
