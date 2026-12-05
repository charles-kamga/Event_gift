'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Loader2, MessageCircle, Minus, Package, Plus, Trash2 } from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { formatXAF } from '@/shared/domain/money-xaf';

export function CartView() {
  const {
    items,
    totalItems,
    estimatedSubtotalXaf,
    hydrated,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError('Votre panier est vide.');
      return;
    }
    if (customerName.trim().length < 2) {
      setError('Veuillez indiquer votre nom complet.');
      return;
    }

    setIsSubmitting(true);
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
          customerNote: customerNote.trim() || null,
          idempotencyKey: crypto.randomUUID(),
        }),
      });

      const payload = (await response.json()) as {
        whatsappUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.whatsappUrl) {
        setError(payload.error ?? 'Impossible de préparer la commande. Réessayez.');
        return;
      }

      window.location.href = payload.whatsappUrl;
    } catch {
      setError('Connexion impossible. Vérifiez votre réseau et réessayez.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-2xl bg-line/40" />
          <div className="h-28 animate-pulse rounded-2xl bg-line/40" />
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-line/40" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-night/5 text-night">
          <Package className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mt-6 font-serif text-2xl font-semibold text-ink">Votre sélection est vide</h2>
        <p className="mt-2 text-sm text-muted">
          Parcourez le catalogue et ajoutez les cadeaux qui vous plaisent.
        </p>
        <Link href="/catalogue" className="btn btn-primary btn-md mt-6">
          Voir le catalogue
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted">
            {totalItems} article{totalItems > 1 ? 's' : ''} dans votre panier
          </p>
          <button
            type="button"
            onClick={clearCart}
            className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Vider
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.productId} className="card flex gap-4 p-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                {item.imagePath ? (
                  <img
                    src={item.imagePath}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-night/20">
                    <Package className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/produit/${item.slug}`}
                      className="line-clamp-2 font-medium text-ink transition-colors hover:text-night"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-muted">
                      {formatXAF(item.unitPriceXaf)} / unité
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="btn btn-ghost h-8 w-8 shrink-0 px-0 text-muted hover:text-rose-600"
                    aria-label={`Retirer ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-full border border-line">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="btn btn-ghost h-9 w-9 rounded-full px-0"
                      aria-label={`Diminuer la quantité de ${item.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="btn btn-ghost h-9 w-9 rounded-full px-0"
                      aria-label={`Augmenter la quantité de ${item.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-base font-bold text-night tabular-nums">
                    {formatXAF(item.unitPriceXaf * item.quantity)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <aside className="card p-6 lg:sticky lg:top-24">
        <h2 className="font-serif text-2xl font-semibold text-ink">Récapitulatif</h2>
        <div className="mt-4 flex items-baseline justify-between border-b border-line pb-4">
          <span className="text-sm text-muted">Sous-total articles</span>
          <span className="text-2xl font-bold text-night tabular-nums">
            {formatXAF(estimatedSubtotalXaf)}
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Hors emballage cadeau et livraison. Le règlement et les options se finalisent sur
          WhatsApp avec notre équipe.
        </p>

        <form onSubmit={handleCheckout} className="mt-6 space-y-4">
          <div>
            <label htmlFor="customer-name" className="label">
              Votre nom complet
            </label>
            <input
              id="customer-name"
              type="text"
              required
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Ex. Marie Ngono"
              className="field"
            />
          </div>

          <div>
            <label htmlFor="customer-note" className="label">
              Note (optionnel)
            </label>
            <textarea
              id="customer-note"
              rows={3}
              value={customerNote}
              onChange={(event) => setCustomerNote(event.target.value)}
              placeholder="Occasion, message à graver, préférence de livraison…"
              className="field resize-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-gold btn-md w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Préparation…
              </>
            ) : (
              <>
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Finaliser sur WhatsApp
              </>
            )}
          </button>
        </form>

        <Link
          href="/catalogue"
          className="btn btn-outline btn-sm mt-3 w-full"
        >
          Continuer mes achats
        </Link>
      </aside>
    </div>
  );
}
