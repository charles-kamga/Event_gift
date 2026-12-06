'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { ItemPackagingPicker } from './ItemPackagingPicker';
import { PriceDisplay } from './PriceDisplay';

export function CartDrawer() {
  const {
    items,
    totalItems,
    estimatedSubtotalXaf,
    hasFragileItems,
    hydrated,
    isDrawerOpen,
    focusCheckoutOnOpen,
    lastOrderConfirmation,
    updateQuantity,
    updatePackaging,
    removeItem,
    clearCart,
    closeDrawer,
    setLastOrderConfirmation,
  } = useCart();

  const [mounted, setMounted] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [wantsDelivery, setWantsDelivery] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);

    if (focusCheckoutOnOpen && items.length > 0) {
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 220);
      return () => {
        window.clearTimeout(timer);
        document.body.style.overflow = previousOverflow;
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isDrawerOpen, focusCheckoutOnOpen, items.length, closeDrawer]);

  async function handleCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError('Votre sélection est vide.');
      return;
    }
    if (customerName.trim().length < 2) {
      setError('Indiquez votre nom complet (au moins 2 caractères).');
      nameInputRef.current?.focus();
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
        setError(payload.error ?? 'Impossible d’enregistrer la commande. Veuillez réessayer.');
        return;
      }

      const confirmation = {
        orderNumber: payload.order.orderNumber,
        trackingToken: payload.trackingToken,
        totalXaf: payload.order.totalXaf,
        whatsappUrl: payload.whatsappUrl,
      };

      clearCart();
      setLastOrderConfirmation(confirmation);
      setCustomerNote('');

      // Ouvre la discussion WhatsApp dans un nouvel onglet tout en conservant la confirmation et le lien de suivi
      window.open(payload.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Connexion impossible. Vérifiez votre réseau et réessayez.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!mounted || !hydrated || !isDrawerOpen) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-end md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Isolation du focus (ux-cognitive-ergonomics) */}
      <button
        type="button"
        onClick={closeDrawer}
        aria-label="Fermer le panier"
        className="fixed inset-0 bg-night-deep/55 backdrop-blur-xs animate-[var(--animate-fade-in)]"
      />

      <div className="relative z-10 flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-paper shadow-[var(--shadow-floating)] animate-[var(--animate-slide-up-sheet)] md:h-full md:max-h-none md:max-w-md md:rounded-none md:animate-[var(--animate-slide-in-right)]">
        {/* Poignée visuelle mobile */}
        <div className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-line-strong md:hidden" />

        {/* En-tête */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-night-soft text-night">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="cart-drawer-title" className="text-base font-bold text-ink">
                Votre sélection
              </h2>
              <p className="text-xs text-muted">
                {totalItems > 0
                  ? `${totalItems} article${totalItems > 1 ? 's' : ''}`
                  : lastOrderConfirmation
                    ? 'Commande enregistrée'
                    : 'Aucun article'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            className="btn btn-ghost h-11 w-11 px-0 text-muted hover:text-ink"
            aria-label="Fermer le panneau panier"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Contenu principal défilable */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {lastOrderConfirmation && items.length === 0 ? (
            <div className="space-y-5 py-4">
              <div className="rounded-2xl border border-success/25 bg-success-soft/60 p-5 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success text-white confirm-pulse">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-success">
                  Demande enregistrée
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-night">
                  {lastOrderConfirmation.orderNumber}
                </p>
                <p className="mt-1">
                  <PriceDisplay amountXaf={lastOrderConfirmation.totalXaf} size="md" />
                </p>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Poursuivez la conversation sur WhatsApp pour choisir votre emballage cadeau, la
                  livraison et le règlement Mobile Money.
                </p>
              </div>

              <div className="space-y-2.5">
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
                  onClick={closeDrawer}
                  className="btn btn-outline btn-md w-full"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Voir le suivi de ma commande
                </Link>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-warm text-night">
                <Package className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-2xl font-semibold text-ink">
                Votre sélection est vide
              </p>
              <p className="mt-1.5 max-w-xs text-sm text-muted">
                Ajoutez les cadeaux ou appareils de votre choix pour préparer votre commande.
              </p>
              <Link
                href="/catalogue"
                onClick={closeDrawer}
                className="btn btn-primary btn-md mt-6"
              >
                Parcourir le catalogue
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {hasFragileItems && (
                <div className="alert alert-warning text-xs">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Contient un article fragile : retrait en boutique ou livraison à Yaoundé
                    uniquement.
                  </span>
                </div>
              )}

              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li key={item.productId} className="flex gap-3.5 py-3.5 first:pt-0">
                    <Link
                      href={`/produit/${item.slug}`}
                      onClick={closeDrawer}
                      className="h-18 w-18 shrink-0 overflow-hidden rounded-xl bg-surface-warm"
                    >
                      {item.imagePath ? (
                        <img
                          src={item.imagePath}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-night/25">
                          <Package className="h-6 w-6" aria-hidden="true" />
                        </div>
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/produit/${item.slug}`}
                          onClick={closeDrawer}
                          className="line-clamp-2 text-sm font-semibold leading-snug text-ink hover:text-night"
                        >
                          {item.name}
                        </Link>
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
                          <span className="min-w-7 text-center text-sm font-bold tabular-nums">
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

                        <PriceDisplay
                          amountXaf={item.unitPriceXaf * item.quantity}
                          size="sm"
                        />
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

              {/* Formulaire direct sans changement de page */}
              <form
                id="cart-drawer-form"
                onSubmit={handleCheckout}
                className="space-y-3.5 rounded-2xl border border-line bg-surface p-4"
              >
                <div>
                  <label htmlFor="drawer-customer-name" className="label">
                    Votre nom complet
                  </label>
                  <input
                    ref={nameInputRef}
                    id="drawer-customer-name"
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
                  <span className="label">Souhaitez-vous la livraison ?</span>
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
                      Non (retrait)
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
                      Oui, livraison
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="drawer-customer-note" className="label">
                    Précisions <span className="font-normal text-muted">(optionnel)</span>
                  </label>
                  <textarea
                    id="drawer-customer-note"
                    rows={2}
                    maxLength={500}
                    value={customerNote}
                    onChange={(event) => setCustomerNote(event.target.value)}
                    placeholder="Occasion, emballage cadeau souhaité, quartier de livraison…"
                    className="field resize-none"
                  />
                </div>

                {error && (
                  <p role="alert" className="alert alert-error text-xs">
                    {error}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Pied sticky avec sous-total + CTA WhatsApp */}
        {items.length > 0 && (
          <div className="border-t border-line bg-paper px-5 pt-3.5 pb-safe">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-muted">Sous-total articles</span>
                <p className="text-[11px] text-muted">
                  Emballage &amp; livraison convenus sur WhatsApp
                </p>
              </div>
              <PriceDisplay amountXaf={estimatedSubtotalXaf} size="lg" />
            </div>

            <button
              type="submit"
              form="cart-drawer-form"
              disabled={isSubmitting}
              className="btn btn-whatsapp btn-lg w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  Préparation de la commande…
                </>
              ) : (
                <>
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  Finaliser sur WhatsApp
                </>
              )}
            </button>

            <div className="mt-2 flex items-center justify-between">
              <Link
                href="/panier"
                onClick={closeDrawer}
                className="py-1.5 text-xs font-medium text-muted underline-offset-4 hover:text-night hover:underline"
              >
                Ouvrir en pleine page
              </Link>
              <button
                type="button"
                onClick={clearCart}
                className="py-1.5 text-xs font-medium text-muted hover:text-error"
              >
                Vider la sélection
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
