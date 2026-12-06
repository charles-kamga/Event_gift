'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { ItemPackagingPicker } from './ItemPackagingPicker';
import { PriceDisplay } from './PriceDisplay';

export function CartView() {
  const {
    items,
    totalItems,
    estimatedSubtotalXaf,
    hasFragileItems,
    hydrated,
    lastOrderConfirmation,
    updateQuantity,
    updatePackaging,
    removeItem,
    clearCart,
    setLastOrderConfirmation,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [wantsDelivery, setWantsDelivery] = useState(false);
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
      setError('Veuillez indiquer votre nom complet (au moins 2 caractères).');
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
            packagingSize: item.packagingSize ?? 'NONE',
            packagingMotifCode:
              item.packagingSize && item.packagingSize !== 'NONE'
                ? item.packagingMotifCode ?? null
                : null,
          })),
          customerName: customerName.trim(),
          customerNote: customerNote.trim() || null,
          wantsDelivery,
          idempotencyKey: crypto.randomUUID(),
        }),
      });

      const payload = (await response.json()) as {
        trackingToken?: string;
        order?: { orderNumber: string; totalXaf: number };
        whatsappUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.whatsappUrl || !payload.order || !payload.trackingToken) {
        setError(payload.error ?? 'Impossible de préparer la commande. Réessayez.');
        return;
      }

      clearCart();
      setLastOrderConfirmation({
        orderNumber: payload.order.orderNumber,
        trackingToken: payload.trackingToken,
        totalXaf: payload.order.totalXaf,
        whatsappUrl: payload.whatsappUrl,
      });
      setCustomerNote('');

      window.open(payload.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Connexion impossible. Vérifiez votre réseau et réessayez.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-2xl bg-line/50" />
          <div className="h-28 animate-pulse rounded-2xl bg-line/50" />
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-line/50" />
      </div>
    );
  }

  if (items.length === 0 && lastOrderConfirmation) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="card-elevated p-6 text-center sm:p-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success text-white confirm-pulse">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-success">
            Demande enregistrée
          </p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-night">
            {lastOrderConfirmation.orderNumber}
          </h2>
          <p className="mt-2">
            <PriceDisplay amountXaf={lastOrderConfirmation.totalXaf} size="lg" />
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Votre sélection a été préparée. Finalisez l&apos;emballage cadeau, l&apos;adresse de
            livraison et le règlement Mobile Money avec notre équipe sur WhatsApp.
          </p>

          <div className="mt-6 space-y-2.5">
            <a
              href={lastOrderConfirmation.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-lg w-full"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              Ouvrir la discussion WhatsApp
            </a>

            <Link
              href={`/suivi/${lastOrderConfirmation.trackingToken}`}
              className="btn btn-outline btn-md w-full"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Suivre l&apos;état de ma commande
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="card mx-auto max-w-md p-10 text-center sm:p-12">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-warm text-night">
          <Package className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-5 font-display text-2xl font-semibold text-ink">
          Votre sélection est vide
        </h2>
        <p className="mt-2 text-sm text-muted">
          Explorez le catalogue et ajoutez les pièces que vous souhaitez offrir ou commander.
        </p>
        <Link href="/catalogue" className="btn btn-primary btn-md mt-6">
          Parcourir le catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_400px] lg:gap-8">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-muted">
            {totalItems} article{totalItems > 1 ? 's' : ''} sélectionné{totalItems > 1 ? 's' : ''}
          </p>
          <button
            type="button"
            onClick={clearCart}
            className="btn btn-ghost btn-sm text-error hover:bg-error-soft"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Tout retirer
          </button>
        </div>

        {hasFragileItems && (
          <div className="alert alert-warning">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Votre sélection contient au moins un article fragile : retrait gratuit ou livraison
              à Yaoundé uniquement.
            </span>
          </div>
        )}

        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.productId} className="card flex gap-3.5 p-3.5 sm:gap-4 sm:p-4">
              <Link
                href={`/produit/${item.slug}`}
                className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-warm sm:h-24 sm:w-24"
              >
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
              </Link>

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/produit/${item.slug}`}
                      className="line-clamp-2 text-sm font-semibold text-ink hover:text-night sm:text-base"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted">
                      <PriceDisplay
                        amountXaf={item.unitPriceXaf}
                        size="sm"
                        tone="ink"
                        className="text-xs font-medium text-muted"
                      />{' '}
                      / unité
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="inline-flex h-11 w-11 -mr-2 -mt-2 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-error-soft hover:text-error"
                    aria-label={`Retirer ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-full border border-line-strong bg-surface">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-night/5"
                      aria-label={`Diminuer la quantité de ${item.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-night/5"
                      aria-label={`Augmenter la quantité de ${item.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <PriceDisplay amountXaf={item.unitPriceXaf * item.quantity} size="md" />
                </div>

                <ItemPackagingPicker
                  productName={item.name}
                  defaultSizeTier={item.sizeTier}
                  packagingSize={item.packagingSize ?? 'NONE'}
                  packagingMotifCode={item.packagingMotifCode ?? null}
                  onChange={(nextSize, nextMotif) =>
                    updatePackaging(item.productId, nextSize, nextMotif)
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="card-elevated p-5 sm:p-6 lg:sticky lg:top-22">
        <h2 className="font-display text-2xl font-semibold text-night">Finaliser ma commande</h2>

        <div className="mt-3 flex items-baseline justify-between gap-2 border-b border-line pb-3.5">
          <span className="text-sm text-muted">Sous-total articles</span>
          <PriceDisplay amountXaf={estimatedSubtotalXaf} size="lg" />
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-muted">
          Aucun paiement ne s&apos;effectue sur le site. Après validation de votre sélection,
          l&apos;emballage cadeau, la livraison et le dépôt se confirment uniquement après échange
          avec notre service client sur WhatsApp.
        </p>

        <form onSubmit={handleCheckout} className="mt-5 space-y-4">
          <div>
            <label htmlFor="customer-name" className="label">
              Votre nom complet
            </label>
            <input
              id="customer-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Ex. Marie Ngono"
              className="field"
            />
          </div>

          <div>
            <span className="label">Souhaitez-vous bénéficier de la livraison ?</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWantsDelivery(false)}
                className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  !wantsDelivery
                    ? 'border-night bg-night text-white'
                    : 'border-line bg-paper text-ink hover:border-night/40'
                }`}
              >
                Non (retrait sur place)
              </button>
              <button
                type="button"
                onClick={() => setWantsDelivery(true)}
                className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  wantsDelivery
                    ? 'border-night bg-night text-white'
                    : 'border-line bg-paper text-ink hover:border-night/40'
                }`}
              >
                Oui, livraison souhaitée
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="customer-note" className="label">
              Précisions <span className="font-normal text-muted">(optionnel)</span>
            </label>
            <textarea
              id="customer-note"
              rows={3}
              maxLength={500}
              value={customerNote}
              onChange={(event) => setCustomerNote(event.target.value)}
              placeholder="Occasion, message pour la carte de vœux, quartier de livraison…"
              className="field resize-none"
            />
          </div>

          {error && (
            <p role="alert" className="alert alert-error text-xs">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-whatsapp btn-lg w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                Préparation…
              </>
            ) : (
              <>
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Finaliser sur WhatsApp
              </>
            )}
          </button>
        </form>

        <Link href="/catalogue" className="btn btn-outline btn-md mt-3 w-full">
          Continuer mes achats
        </Link>
      </aside>
    </div>
  );
}
