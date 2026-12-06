'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { signInAdminAction } from '@/modules/admin/admin.actions';

interface AdminLoginFormProps {
  storeName: string;
  passwordConfigured: boolean;
  nextPath?: string;
}

export function AdminLoginForm({
  storeName,
  passwordConfigured,
  nextPath = '/admin',
}: AdminLoginFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const shortName = storeName.split('—')[0]?.trim() || 'Event Gift';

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
      const target =
        nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/admin';
      router.replace(target);
      router.refresh();
    } catch {
      setError('Impossible de joindre le service d’authentification. Réessayez.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center">
          <span className="mx-auto flex h-15 w-15 items-center justify-center rounded-2xl border border-gold/40 bg-paper p-2 shadow-[var(--shadow-card)]">
            <img
              src="/brand/event-gift-emblem-transparent.png"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain"
            />
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold text-night">
            Administration {shortName}
          </h1>
          <p className="mt-1 text-sm text-muted">Accès réservé à la direction de la boutique</p>
        </div>

        <div className="card-elevated mt-7 overflow-hidden">
          <div className="flex items-center justify-center gap-2 bg-night-deep px-5 py-3 text-white">
            <Lock className="h-3.5 w-3.5 text-gold-soft" aria-hidden="true" />
            <p className="text-xs font-semibold">Session sécurisée · Mot de passe unique</p>
          </div>

          <div className="p-6 sm:p-7">
            {passwordConfigured ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div role="alert" className="alert alert-error text-xs">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="admin-password" className="label">
                    Mot de passe administrateur
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      autoFocus
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Saisissez le mot de passe"
                      className="field pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-1 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface-warm hover:text-ink"
                      aria-label={
                        showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || password.length === 0}
                  className="btn btn-primary btn-lg w-full"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Vérification…
                    </>
                  ) : (
                    'Ouvrir la console'
                  )}
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="alert alert-warning text-xs">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Aucun mot de passe administrateur n&apos;est configuré sur cet environnement.
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Renseignez la variable <code>ADMIN_PASSWORD</code> dans <code>.env.local</code>{' '}
                  puis redémarrez le serveur.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-medium text-muted hover:text-night"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Retour à la boutique
          </Link>
        </div>
      </div>
    </div>
  );
}
