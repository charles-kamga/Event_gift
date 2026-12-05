'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Loader2, Lock } from 'lucide-react';
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from '@/shared/supabase/browser';

interface AdminLoginFormProps {
  storeName: string;
  supabaseConfigured: boolean;
}

export function AdminLoginForm({ storeName, supabaseConfigured }: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canUseSupabaseAuth = supabaseConfigured && isBrowserSupabaseConfigured();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!canUseSupabaseAuth) {
      setError("La configuration Supabase Auth n'est pas active sur cet environnement.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError || !data.user) {
        setError('Identifiants invalides. Vérifiez votre adresse e-mail et votre mot de passe.');
        return;
      }

      const appMeta = data.user.app_metadata as Record<string, unknown> | undefined;
      if (appMeta?.role !== 'owner') {
        await supabase.auth.signOut();
        setError('Accès refusé : ce compte ne dispose pas des privilèges administrateur.');
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch {
      setError('Impossible de joindre le service d’authentification. Réessayez.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold/40 bg-white p-2 shadow-[var(--shadow-card)]">
            <img
              src="/brand/event-gift-emblem-transparent.png"
              alt={storeName}
              className="h-full w-full object-contain"
            />
          </span>
          <h1 className="mt-5 font-serif text-3xl font-semibold tracking-tight text-night">
            Espace Administration
          </h1>
          <p className="mt-1.5 text-sm font-medium text-muted">{storeName}</p>
        </div>

        <div className="card mt-8 overflow-hidden">
          <div className="flex items-center justify-center gap-2 border-b border-line bg-night px-6 py-3 text-white">
            <Lock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-wider">
              Accès restreint · Compte unique
            </p>
          </div>

          <div className="p-6 sm:p-7">
            {canUseSupabaseAuth ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="admin-email" className="label">
                    Adresse e-mail
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="admin@event-gift.cm"
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor="admin-password" className="label">
                    Mot de passe
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                    className="field"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-primary btn-md w-full"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Connexion…
                    </>
                  ) : (
                    'Se connecter'
                  )}
                </button>
              </form>
            ) : (
              <div className="space-y-4 text-center">
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-left text-xs font-medium text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Supabase Auth n&apos;est pas configuré sur cet environnement. En
                    développement local sans Supabase, l&apos;accès reste désactivé ici.
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Renseignez les clés <code>NEXT_PUBLIC_SUPABASE_URL</code> et{' '}
                  <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> pour activer la connexion.
                </p>
              </div>
            )}
          </div>
        </div>

        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-night"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour à la boutique
        </Link>
      </div>
    </div>
  );
}
