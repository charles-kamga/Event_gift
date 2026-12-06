import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ADMIN_SESSION_COOKIE,
  isAdminPasswordConfigured,
  verifyAdminSessionToken,
} from '@/shared/auth/admin-session';
import { isStrictProductionRuntime } from '@/shared/supabase/config';

export type AdminAuthMode = 'env-password' | 'local-dev-preview';

export interface AdminSession {
  userId: string;
  email: string;
  role: 'owner';
  mode: AdminAuthMode;
}

/** Identite affichee dans la console : volontairement generique (pas de compte). */
const ADMIN_DISPLAY_EMAIL = 'admin@event-gift.cm';

export class UnauthorizedOwnerError extends Error {
  public readonly code = 'UNAUTHORIZED_OWNER';

  constructor(
    message = 'Accès refusé : espace strictement réservé au compte administrateur.'
  ) {
    super(message);
    this.name = 'UnauthorizedOwnerError';
  }
}

function isProductionRuntime(): boolean {
  // `NODE_ENV === 'production'` couvre aussi la phase de build (pages dynamiques).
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
/* Limitation des tentatives de connexion : DESACTIVEE (dev)          */
/* ------------------------------------------------------------------ */

/** Retourne toujours 0 (pas de delai). */
export function getAdminLoginRetryDelaySeconds(_clientKey: string, _nowMs = Date.now()): number {
  return 0;
}

/** No-op : n'enregistre rien. */
export function recordFailedAdminLogin(_clientKey: string, _nowMs = Date.now()): void {
  // Désactivé
}

/** No-op. */
export function clearAdminLoginAttempts(_clientKey: string): void {
  // Désactivé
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

/* ------------------------------------------------------------------ */
/* Session                                                             */
/* ------------------------------------------------------------------ */

/**
 * Verifie la session administrateur cote serveur a partir du cookie signe.
 * - Cookie valide : acces autorise.
 * - Aucun `ADMIN_PASSWORD` configure et hors production : mode apercu dev local
 *   (uniquement pour les tests et le developpement sans back-office configure).
 * - Production : fail closed.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  } catch {
    // Hors contexte de requete HTTP Next.js (ex: tests Vitest) : aucun cookie present.
    token = undefined;
  }

  if (await verifyAdminSessionToken(token)) {
    return {
      userId: 'env-admin',
      email: ADMIN_DISPLAY_EMAIL,
      role: 'owner',
      mode: 'env-password',
    };
  }

  if (isProductionRuntime()) {
    return null;
  }

  // En developpement, des que le mot de passe est configure, la connexion est obligatoire.
  if (isAdminPasswordConfigured()) {
    return null;
  }

  return {
    userId: 'local-dev-owner',
    email: 'admin.event-gift@local.preview',
    role: 'owner',
    mode: 'local-dev-preview',
  };
}

/**
 * Garde pour les Server Components / pages /admin : redirige vers /admin/login si non autorise.
 */
export async function requireOwnerAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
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
