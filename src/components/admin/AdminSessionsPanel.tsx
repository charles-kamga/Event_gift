'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, LogOut, ShieldCheck, Smartphone, AlertTriangle } from 'lucide-react';
import { revokeOtherAdminSessionsAction } from '@/modules/admin/admin.actions';
import type { AdminSessionInfoDTO } from '@/shared/types/commerce';

interface AdminSessionsPanelProps {
  initialSessions: AdminSessionInfoDTO[];
}

export function AdminSessionsPanel({ initialSessions }: AdminSessionsPanelProps) {
  const router = useRouter();
  const [sessions, setSessions] = useState<AdminSessionInfoDTO[]>(initialSessions);
  const [isRevoking, setIsRevoking] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const otherSessionsCount = sessions.filter((item) => !item.isCurrent).length;

  async function handleRevokeOthers() {
    setIsRevoking(true);
    setFeedback(null);
    const result = await revokeOtherAdminSessionsAction();
    setIsRevoking(false);

    if (result.ok) {
      setSessions(result.data.remainingSessions);
      setFeedback({ type: 'success', message: result.message });
      router.refresh();
    } else {
      setFeedback({ type: 'error', message: result.error });
    }
  }

  return (
    <section className="card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-night-soft text-night">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-ink sm:text-lg">
              Sécurité &amp; appareils connectés
            </h2>
            <p className="text-xs text-muted">
              Sessions persistantes (90 jours glissants). Révoquez à distance si un téléphone est
              perdu ou remplacé.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isRevoking || otherSessionsCount === 0}
          onClick={() => void handleRevokeOthers()}
          className="btn btn-outline btn-sm text-error hover:border-error hover:bg-error-soft disabled:opacity-45"
        >
          {isRevoking ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-4 w-4" aria-hidden="true" />
          )}
          Déconnecter les autres appareils ({otherSessionsCount})
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`alert mb-4 text-xs ${
            feedback.type === 'success' ? 'alert-success' : 'alert-error'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {sessions.length === 0 ? (
        <p className="rounded-xl bg-surface px-4 py-6 text-center text-xs text-muted">
          Aucune session enregistrée en base pour le moment.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {sessions.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-warm text-night">
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{item.label}</span>
                    {item.isCurrent && (
                      <span className="badge badge-success">Cet appareil</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    Dernière activité :{' '}
                    {new Date(item.lastSeenAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                    {item.ipHint ? ` · IP ${item.ipHint}` : ''}
                  </p>
                </div>
              </div>

              <span className="text-[11px] text-muted">
                Expire le{' '}
                {new Date(item.expiresAt).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
