'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Loader2, Lock } from 'lucide-react';
import { signInAdminAction } from '@/modules/admin/admin.actions';

interface AdminLoginFormProps {
  storeName: string;
  /** Indique si le serveur a bien un `ADMIN_PASSWORD` configure. */
  passwordConfigured: boolean;
}

export function AdminLoginForm({ storeName, passwordConfigured }: AdminLoginFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const result = await signInAdminAction({ password });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace('/admin');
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
              Accès restreint · Mot de passe unique
            </p>
          </div>

          <div className="p-6 sm:p-7">
            {passwordConfigured ? (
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
                  <label htmlFor="admin-password" className="label">
                    Mot de passe
                  </label>
                  <input
                    id="admin-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    autoFocus
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                    className="field"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || password.length === 0}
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
                    Aucun mot de passe administrateur n&apos;est configuré sur cet environnement.
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Renseignez la variable <code>ADMIN_PASSWORD</code> dans le fichier{' '}
                  <code>.env.local</code> puis redémarrez le serveur pour activer la connexion.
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
