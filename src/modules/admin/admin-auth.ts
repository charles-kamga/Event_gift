import 'server-only';
import { redirect } from 'next/navigation';
import { isStrictProductionRuntime, isSupabaseConfigured } from '@/shared/supabase/config';
import { createSupabaseServerClient } from '@/shared/supabase/server';

export type AdminAuthMode = 'supabase-owner' | 'local-dev-preview';

export interface AdminSession {
  userId: string;
  email: string;
  role: 'owner';
  mode: AdminAuthMode;
}

export class UnauthorizedOwnerError extends Error {
  public readonly code = 'UNAUTHORIZED_OWNER';

  constructor(
    message = 'Accès refusé : espace strictement réservé au compte administrateur.'
  ) {
    super(message);
    this.name = 'UnauthorizedOwnerError';
  }
}

function hasOwnerAppMetadataRole(appMetadata: unknown): boolean {
  if (!appMetadata || typeof appMetadata !== 'object') {
    return false;
  }
  const record = appMetadata as Record<string, unknown>;
  return record.role === 'owner';
}

/**
 * Verifie la session du compte administrateur cote serveur.
 * - Avec Supabase configure : appelle toujours supabase.auth.getUser() (jamais getSession() seul)
 *   et verifie strictement user.app_metadata.role === 'owner' (jamais user_metadata).
 * - Sans Supabase en production : refuse l'acces (fail closed).
 * - Sans Supabase en developpement local / tests : active un mode apercu dev local explicite.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        return null;
      }

      if (!hasOwnerAppMetadataRole(user.app_metadata)) {
        return null;
      }

      return {
        userId: user.id,
        email: user.email ?? 'admin@event-gift.cm',
        role: 'owner',
        mode: 'supabase-owner',
      };
    } catch {
      return null;
    }
  }

  // En production sans Supabase Auth configure, ne jamais laisser le back-office ouvert
  if (isStrictProductionRuntime() || process.env.NODE_ENV === 'production') {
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
