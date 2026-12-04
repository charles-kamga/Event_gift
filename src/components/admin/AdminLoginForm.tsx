'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Lock,
} from 'lucide-react';
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from '@/shared/supabase/browser';

interface AdminLoginFormProps {
  storeName: string;
  supabaseConfigured: boolean;
  isProduction: boolean;
}

export function AdminLoginForm({
  storeName,
  supabaseConfigured,
  isProduction,
}: AdminLoginFormProps) {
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
        setError(
          'Accès refusé : ce compte ne dispose pas des privilèges administrateur.'
        );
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D2932D]/40 bg-white p-2 shadow-md">
            <img
              src="/brand/event-gift-emblem-transparent.png"
              alt={storeName}
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900">
            Espace Administration
          </h1>
          <p className="mt-1 text-sm font-medium text-[#01255F]">{storeName}</p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-100 bg-[#01255F] px-6 py-3.5 text-center">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-white">
              <Lock className="h-3.5 w-3.5 text-[#D2932D]" aria-hidden="true" />
              Accès restreint — Compte administrateur unique
            </p>
          </div>

          <div className="p-6">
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

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Adresse e-mail administrateur
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@exemple.cm"
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#01255F] focus:outline-none focus:ring-2 focus:ring-[#01255F]/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Mot de passe
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#01255F] focus:outline-none focus:ring-2 focus:ring-[#01255F]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#01255F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#011b47] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Vérification sécurisée…
                    </>
                  ) : (
                    <>
                      Se connecter au back-office
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>

                <p className="pt-2 text-center text-[11px] text-zinc-500">
                  Les inscriptions publiques sont désactivées. Seul le compte doté du rôle
                  serveur <code className="font-mono">owner</code> est autorisé.
                </p>
              </form>
            ) : isProduction ? (
              <div className="space-y-3 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-700">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="text-sm font-bold text-zinc-900">
                  Authentification Supabase non configurée
                </h2>
                <p className="text-xs text-zinc-600">
                  Par sécurité, le back-office est verrouillé en production tant que{' '}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> et{' '}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> ne sont pas
                  configurées avec un compte <code className="font-mono">owner</code>.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#D2932D]/50 bg-[#fdf8ec] p-4 text-xs text-zinc-800">
                  <p className="font-bold text-[#8a5e14]">
                    Mode Aperçu Développement Local actif
                  </p>
                  <p className="mt-1 leading-relaxed text-zinc-700">
                    Les clés Supabase ne sont pas encore renseignées dans{' '}
                    <code className="font-mono">.env.local</code>. Hors production, vous pouvez
                    accéder à l’interface d’administration sur le dépôt local pré-rempli. En
                    production, l’authentification Supabase Auth (
                    <code className="font-mono">app_metadata.role = &apos;owner&apos;</code>)
                    est strictement obligatoire.
                  </p>
                </div>

                <Link
                  href="/admin"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#01255F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#011b47]"
                >
                  Ouvrir le back-office (aperçu dev local)
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 transition hover:text-[#01255F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Retourner sur la boutique publique
          </Link>
        </div>
      </div>
    </div>
  );
}
