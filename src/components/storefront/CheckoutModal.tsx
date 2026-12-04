'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MessageCircle, X, Truck, Gift, ShieldCheck } from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { formatXAF } from '@/shared/domain/money-xaf';
import type { PublicOrderDTO } from '@/shared/types/commerce';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const randomPart = `${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
  return `idem_${Date.now()}_${randomPart}`.slice(0, 48);
}

/**
 * Premium checkout modal with order summary and WhatsApp redirect
 */
export function CheckoutModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, totalItems, estimatedSubtotalXaf, hydrated, clearCart } = useCart();
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [idempotencyKey] = useState<string>(() => createIdempotencyKey());
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Auto-focus + escape to close
  useEffect(() => {
    if (!open) return;
    nameInputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [open]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting || !hydrated || items.length === 0) return;
      setSubmitting(true);
      setErrorMessage(null);

      try {
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
            customerName: customerName.trim(),
            idempotencyKey,
          }),
        });

        const payload = (await response.json()) as {
          order?: PublicOrderDTO;
          whatsappUrl?: string;
          error?: string;
          fieldErrors?: Record<string, string[]>;
        };

        if (!response.ok || !payload.whatsappUrl || !payload.order) {
          const fieldMsg = Object.values(payload.fieldErrors ?? {}).flat().join(' ');
          setErrorMessage(fieldMsg || payload.error || 'Impossible de préparer la commande.');
          setSubmitting(false);
          return;
        }

        clearCart();
        // Direct redirect to WhatsApp
        window.location.assign(payload.whatsappUrl);
      } catch {
        setErrorMessage(
          'Erreur réseau lors de la connexion au serveur. Vérifiez votre connexion et réessayez.'
        );
        setSubmitting(false);
      }
    },
    [submitting, hydrated, items, customerName, idempotencyKey, clearCart]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-modal flex items-end justify-center bg-overlay/60 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Commander sur WhatsApp"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`w-full max-w-md rounded-3xl border border-brand-gold/30 bg-white p-6 shadow-2xl ${
          reducedMotion ? '' : 'animate-checkout-modal-in'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-whatsapp-light text-whatsapp">
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-ink">Commander sur WhatsApp</h2>
              <p className="text-xs text-ink-muted">
                {totalItems} {totalItems > 1 ? 'articles' : 'article'} dans votre panier
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="icon-btn-ghost shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Order Items Summary */}
        {hydrated && items.length > 0 && (
          <ul className="mt-5 divide-y divide-border/50 rounded-2xl border border-border/50 bg-surface p-1">
            {items.map((item) => (
              <li key={item.productId} className="flex items-center justify-between gap-3 px-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{item.name}</p>
                  <p className="text-xs text-ink-muted">
                    {item.quantity} × {formatXAF(item.unitPriceXaf)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-ink tabular-nums">
                  {formatXAF(item.unitPriceXaf * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* Subtotal */}
        <div className="mt-4 flex items-baseline justify-between rounded-2xl bg-brand-night px-4 py-3.5 text-white">
          <span className="text-sm font-medium text-white/85">Total des articles</span>
          <span className="text-xl font-extrabold tabular-nums">
            {formatXAF(estimatedSubtotalXaf)}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-ink-muted text-center">
          Hors emballage cadeau et livraison — se finalise dans la conversation WhatsApp.
        </p>

        {/* Info badges */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-brand-gold-light p-3 text-xs text-brand-gold-hover">
            <Gift className="h-4 w-4 shrink-0" />
            <span>Emballage choisi par article</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-whatsapp-light p-3 text-xs text-whatsapp">
            <Truck className="h-4 w-4 shrink-0" />
            <span>Livraison selon votre zone</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="checkout-modal-name"
              className="label"
            >
              Votre nom <span className="text-error">*</span>
            </label>
            <input
              ref={nameInputRef}
              id="checkout-modal-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Mme / M. ..."
              className="input input-lg"
              autoComplete="name"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-error-border bg-error-bg px-4 py-3 text-sm font-medium text-error animate-fade-in"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="btn btn-whatsapp btn-lg w-full gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                Préparation de la commande…
              </>
            ) : (
              <>
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Commander sur WhatsApp
              </>
            )}
          </button>

          {!submitting && items.length > 0 && (
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Votre commande est enregistrée sur le site avant l'envoi.
            </p>
          )}

          {/* Trust indicators */}
          <div className="pt-2 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-surface p-3">
              <ShieldCheck className="mx-auto h-5 w-5 text-brand-night mb-1" />
              <p className="text-micro font-medium text-ink">Paiement sécurisé</p>
              <p className="text-micro text-ink-muted">Orange Money / MTN MoMo</p>
            </div>
            <div className="rounded-xl bg-surface p-3">
              <Truck className="mx-auto h-5 w-5 text-brand-night mb-1" />
              <p className="text-micro font-medium text-ink">Livraison garantie</p>
              <p className="text-micro text-ink-muted">Yaoundé & tout le Cameroun</p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}