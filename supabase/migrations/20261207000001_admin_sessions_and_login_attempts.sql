-- ============================================================================
-- Migration 000007 : Sessions administratives persistantes revocables
--                    et protection persistante anti brute-force
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  actor_role text NOT NULL DEFAULT 'owner' CHECK (actor_role IN ('owner')),
  label text NOT NULL DEFAULT 'Appareil administrateur',
  user_agent text,
  ip_hint text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_active
  ON public.admin_sessions (token_hash)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at
  ON public.admin_sessions (expires_at);

-- RLS activee sans aucune policy pour anon/authenticated :
-- seul le backend via service_role (SUPABASE_SECRET_KEY) peut lire/ecrire.
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.admin_login_attempts (
  client_key text PRIMARY KEY,
  failure_count integer NOT NULL DEFAULT 0 CHECK (failure_count >= 0),
  first_failed_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_login_attempts ENABLE ROW LEVEL SECURITY;
