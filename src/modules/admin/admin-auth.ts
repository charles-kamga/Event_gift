import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TOUCH_INTERVAL_MS,
  ADMIN_SESSION_TTL_SECONDS,
  hashAdminSessionSecret,
  isAdminPasswordConfigured,
  parseAndVerifyAdminSessionCookie,
} from '@/shared/auth/admin-session';
import { commerceRepo } from '@/shared/data/repository';
import { isStrictProductionRuntime, isTestRuntime } from '@/shared/supabase/config';

export type AdminAuthMode = 'session-db' | 'test-preview';

export interface AdminSession {
  sessionId: string;
  userId: string;
  email: string;
  role: 'owner';
  mode: AdminAuthMode;
  expiresAt?: string;
  lastSeenAt?: string;
}

const ADMIN_DISPLAY_EMAIL = 'admin@electrolux.com';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const SOFT_LOCK_THRESHOLD = 5;
const SOFT_LOCK_DURATION_MS = 5 * 60 * 1000;
const HARD_LOCK_THRESHOLD = 10;
const HARD_LOCK_DURATION_MS = 15 * 60 * 1000;

export class UnauthorizedOwnerError extends Error {
  public readonly code = 'UNAUTHORIZED_OWNER';

  constructor(
    message = 'Accès refusé : espace strictement réservé au gestionnaire de la boutique.'
  ) {
    super(message);
    this.name = 'UnauthorizedOwnerError';
  }
}

function isProductionRuntime(): boolean {
  return isStrictProductionRuntime() || process.env.NODE_ENV === 'production';
}

/**
 * Verifie le mot de passe soumis face a `ADMIN_PASSWORD`.
 * Comparaison a temps constant sur des empreintes SHA-256 (longueurs constantes).
 * Fail-closed si la variable n'est pas configuree.
 */
export function verifyAdminPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected || !candidate) {
    return false;
  }

  const candidateHash = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const expectedHash = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(candidateHash, expectedHash);
}

/* ------------------------------------------------------------------ */
/* Protection persistante contre le brute-force (Supabase + localStore) */
/* ------------------------------------------------------------------ */

export async function getAdminLoginRetryDelaySeconds(
  clientKey: string,
  nowMs = Date.now()
): Promise<number> {
  const attempt = await commerceRepo.getAdminLoginAttempt(clientKey);
  if (!attempt || !attempt.lockedUntil) {
    return 0;
  }
  const lockedUntilMs = Date.parse(attempt.lockedUntil);
  if (!Number.isFinite(lockedUntilMs) || lockedUntilMs <= nowMs) {
    return 0;
  }
  return Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000));
}

export async function recordFailedAdminLogin(
  clientKey: string,
  nowMs = Date.now()
): Promise<void> {
  const nowIso = new Date(nowMs).toISOString();
  const existing = await commerceRepo.getAdminLoginAttempt(clientKey);

  const windowExpired =
    !existing || nowMs - Date.parse(existing.firstFailedAt) > LOGIN_WINDOW_MS;

  const failureCount = windowExpired ? 1 : existing.failureCount + 1;
  const firstFailedAt = windowExpired ? nowIso : existing.firstFailedAt;

  let lockedUntil: string | null = null;
  if (failureCount >= HARD_LOCK_THRESHOLD) {
    lockedUntil = new Date(nowMs + HARD_LOCK_DURATION_MS).toISOString();
  } else if (failureCount >= SOFT_LOCK_THRESHOLD) {
    lockedUntil = new Date(nowMs + SOFT_LOCK_DURATION_MS).toISOString();
  }

  await commerceRepo.upsertAdminLoginAttempt({
    clientKey,
    failureCount,
    firstFailedAt,
    lockedUntil,
    updatedAt: nowIso,
  });
}

export async function clearAdminLoginAttempts(clientKey: string): Promise<void> {
  await commerceRepo.clearAdminLoginAttempt(clientKey);
}

/** Extraction best-effort de l'adresse cliente derriere un proxy. */
export function resolveClientKey(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return headers.get('x-real-ip')?.trim() || 'unknown';
}

export function summarizeUserAgent(userAgent: string | null): string {
  if (!userAgent) return 'Appareil non identifié';
  const ua = userAgent.toLowerCase();

  let os = 'Ordinateur';
  if (ua.includes('iphone')) os = 'iPhone';
  else if (ua.includes('ipad')) os = 'iPad';
  else if (ua.includes('android')) os = 'Android';
  else if (ua.includes('windows')) os = 'Windows';
  else if (ua.includes('mac os') || ua.includes('macintosh')) os = 'Mac';
  else if (ua.includes('linux')) os = 'Linux';

  let browser = 'Navigateur';
  if (ua.includes('edg/')) browser = 'Edge';
  else if (ua.includes('chrome/') && !ua.includes('edg/')) browser = 'Chrome';
  else if (ua.includes('firefox/')) browser = 'Firefox';
  else if (ua.includes('safari/') && !ua.includes('chrome/')) browser = 'Safari';

  return `${browser} · ${os}`;
}

/* ------------------------------------------------------------------ */
/* Session persistante revocable                                       */
/* ------------------------------------------------------------------ */

/**
 * Verifie la session administrateur cote serveur :
 * 1. Controle le cookie signe `electrolux_admin_session` (HMAC + expiration) ;
 * 2. Verifie dans `admin_sessions` que la session n'est ni revoquee ni expiree ;
 * 3. Prolonge en glissant (90 jours) si la derniere activite date de > 15 min.
 *
 * Aucun bypass hors tests unitaires (fail closed en dev, staging et production).
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  } catch {
    token = undefined;
  }

  const parsed = await parseAndVerifyAdminSessionCookie(token);
  if (parsed) {
    try {
      const tokenHash = await hashAdminSessionSecret(parsed.randomSecret);
      const record = await commerceRepo.findActiveAdminSessionByTokenHash(tokenHash);
      if (record && record.id === parsed.sessionId) {
        const nowMs = Date.now();
        const lastSeenMs = Date.parse(record.lastSeenAt);
        if (!Number.isFinite(lastSeenMs) || nowMs - lastSeenMs > ADMIN_SESSION_TOUCH_INTERVAL_MS) {
          const nextExpiresIso = new Date(
            nowMs + ADMIN_SESSION_TTL_SECONDS * 1000
          ).toISOString();
          try {
            await commerceRepo.touchAdminSession(record.id, nextExpiresIso);
          } catch {
            // Non bloquant si le touch echoue ponctuellement
          }
        }
        return {
          sessionId: record.id,
          userId: 'owner',
          email: ADMIN_DISPLAY_EMAIL,
          role: 'owner',
          mode: 'session-db',
          expiresAt: record.expiresAt,
          lastSeenAt: record.lastSeenAt,
        };
      }
    } catch {
      return null;
    }
    return null;
  }

  // En production ou des qu'un serveur ecoute (hors Vitest), fail-closed strict.
  if (isProductionRuntime() || !isTestRuntime() || isAdminPasswordConfigured()) {
    return null;
  }

  // Uniquement dans la suite de tests Vitest lorsque ADMIN_PASSWORD n'est pas fixe.
  return {
    sessionId: '00000000-0000-4000-8000-000000000000',
    userId: 'test-owner',
    email: 'admin.electrolux@test.local',
    role: 'owner',
    mode: 'test-preview',
  };
}

/**
 * Garde pour les Server Components (/admin/* et /suivi/[token]) :
 * redirige vers /admin/login en conservant `next` et en marquant `?revoked=1`
 * si un cookie present a ete rejete en base (evite toute boucle de redirection).
 */
export async function requireOwnerAdmin(nextPath?: string): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    let hadCookie = false;
    try {
      const cookieStore = await cookies();
      hadCookie = Boolean(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
    } catch {
      hadCookie = false;
    }

    const params = new URLSearchParams();
    if (nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')) {
      params.set('next', nextPath);
    }
    if (hadCookie) {
      params.set('revoked', '1');
    }
    const qs = params.toString();
    redirect(qs ? `/admin/login?${qs}` : '/admin/login');
  }
  return session;
}

/**
 * Garde defense en profondeur pour toutes les Server Actions back-office.
 */
export async function assertOwnerAdminAction(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new UnauthorizedOwnerError();
  }
  return session;
}
