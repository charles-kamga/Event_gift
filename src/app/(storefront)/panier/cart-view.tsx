'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Gift,
  Truck,
} from 'lucide-react';
import { CheckoutModal } from '@/components/storefront/CheckoutModal';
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
  const [confirmingClear, setConfirmingClear] = useState(false);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [itemAnimations, setItemAnimations] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, []);

  function handleClearRequest() {
    if (!confirmingClear) {
      setConfirmingClear(true);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => setConfirmingClear(false), 4000);
      return;
    }
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setConfirmingClear(false);
    clearCart();
  }

  function handleClearCancel() {
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setConfirmingClear(false);
  }

  function handleQuantityChange(productId: string, newQuantity: number) {
    setItemAnimations(prev => ({ ...prev, [productId]: 'updating' }));
    updateQuantity(productId, newQuantity);
    setTimeout(() => {
      setItemAnimations(prev => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    }, 300);
  }

  function handleRemoveItem(productId: string) {
    setItemAnimations(prev => ({ ...prev, [productId]: 'removing' }));
    setTimeout(() => {
      removeItem(productId);
      setItemAnimations(prev => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    }, 200);
  }

  const [checkoutOpen, setCheckoutOpen] = useState(false);

  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
        <div className="skeleton h-64 rounded-2xl border border-border/50" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-night/10 text-brand-night">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h2 className="empty-state-title">Votre sélection est vide</h2>
        <p className="empty-state-description">
          Parcourez le catalogue et ajoutez ce qui vous plaît.
        </p>
        <Link
          href="/catalogue"
          className="btn btn-primary btn-lg gap-2 mt-2"
        >
          Voir le catalogue
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Cart Items */}
        <div className="space-y-4 lg:col-span-2">
          <div className="space-y-2">
            <p className="text-sm text-ink-muted">
              {totalItems} {totalItems > 1 ? 'articles' : 'article'} dans votre panier
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearRequest}
                  aria-label={
                    confirmingClear
                      ? 'Confirmer la suppression de tous les articles'
                      : 'Vider le panier'
                  }
                  className={`btn btn-sm gap-1.5 ${
                    confirmingClear
                      ? 'btn-danger border-error bg-error-bg text-error hover:bg-error-bg/80'
                      : 'btn-ghost text-ink-muted hover:text-error hover:bg-error-bg'
                  }`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {confirmingClear ? 'Confirmer la suppression' : 'Vider le panier'}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3" role="list" aria-label="Articles du panier">
            {items.map((item, index) => {
              const lineTotal = item.unitPriceXaf * item.quantity;
              const animation = itemAnimations[item.productId];

              return (
                <article
                  key={item.productId}
                  className={`card card-hover p-4 relative overflow-hidden transition-all duration-300 ${
                    animation === 'removing' ? 'opacity-0 translate-x-4 scale-95' : ''
                  } ${animation === 'updating' ? 'ring-2 ring-brand-gold/30' : ''}`}
                  role="listitem"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:p-5">
                    {/* Product Image */}
                    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface">
                      {item.imagePath ? (
                        <img
                          src={item.imagePath}
                          alt={item.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <Package className="h-8 w-8 text-brand-night/30" />
                      )}
                      {item.isFragile && (
                        <span className="absolute -top-1 -right-1 badge badge-error badge-neutral text-micro">
                          Fragile
                        </span>
                      )}
                      {item.isWeddingGift && (
                        <span className="absolute -top-1 -left-1 gift-badge text-micro">
                          Cadeau
                        </span>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <Link
                          href={`/produit/${item.slug}`}
                          className="text-base font-semibold text-ink transition-colors hover:text-brand-night"
                        >
                          {item.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <p className="text-sm font-medium text-brand-night">
                            {formatXAF(item.unitPriceXaf)}
                            <span className="font-normal text-ink-muted"> / unité</span>
                          </p>
                          <span className={`badge ${
                            item.sizeTier === 'SMALL' ? 'tier-small' :
                            item.sizeTier === 'MEDIUM' ? 'tier-medium' : 'tier-large'
                          } text-micro`}>
                            {item.sizeTier}
                          </span>
                        </div>
                      </div>

                      {/* Quantity & Actions */}
                      <div className="flex items-center justify-between gap-4 w-full sm:w-auto">
                        <div className="flex items-center gap-2">
                          <div className="quantity-selector">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              aria-label={`Diminuer la quantité de ${item.name}`}
                              className="quantity-btn rounded-l-xl"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span
                              aria-live="polite"
                              className="quantity-value"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                              disabled={item.quantity >= 50}
                              aria-label={`Augmenter la quantité de ${item.name}`}
                              className="quantity-btn rounded-r-xl"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.productId)}
                            aria-label={`Retirer ${item.name} du panier`}
                            className="icon-btn-ghost text-ink-muted hover:text-error hover:bg-error-bg"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="text-right min-w-[100px]">
                          <p className="text-lg font-bold text-ink tabular-nums">
                            {formatXAF(lineTotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="h-fit rounded-2xl border border-border/90 bg-white p-6 shadow-sm lg:sticky lg:top-24 animate-slide-up">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-brand-night" />
            Liste de paiement
          </h2>

          <ul className="mt-4 divide-y divide-border/50 border-b border-border/50 pb-4 text-sm">
            {items.map((item) => (
              <li key={item.productId} className="flex items-start justify-between gap-3 py-3">
                <span className="text-ink-muted">
                  {item.quantity} × {item.name}
                </span>
                <span className="shrink-0 font-semibold text-ink tabular-nums">
                  {formatXAF(item.unitPriceXaf * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          {/* Subtotal */}
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-ink">
              Sous-total ({totalItems} {totalItems > 1 ? 'articles' : 'article'})
            </span>
            <span className="text-2xl font-extrabold text-brand-night tabular-nums">
              {formatXAF(estimatedSubtotalXaf)}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-ink-muted">
            Montant des articles (hors emballage cadeau et livraison).
          </p>

          {/* Estimated extras notice */}
          <div className="mt-4 p-3 rounded-xl bg-brand-gold-light border border-brand-gold/30">
            <div className="flex items-start gap-2">
              <Gift className="mt-0.5 h-4 w-4 text-brand-gold shrink-0" />
              <div className="text-xs text-brand-gold-hover space-y-1">
                <p className="font-semibold">Emballage cadeau</p>
                <p>Sélectionné par article au moment de la commande (Standard ou Premium + carte).</p>
              </div>
            </div>
            <div className="mt-3 flex items-start gap-2">
              <Truck className="mt-0.5 h-4 w-4 text-brand-gold shrink-0" />
              <div className="text-xs text-brand-gold-hover space-y-1">
                <p className="font-semibold">Livraison</p>
                <p>Calculée selon votre zone (Yaoundé ou hors-ville) au moment de la commande.</p>
              </div>
            </div>
          </div>

          {/* Checkout Button */}
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="mt-6 btn btn-whatsapp btn-lg w-full gap-2"
          >
            <MessageCircle className="h-5 w-5" />
            Commander sur WhatsApp
            <ArrowRight className="h-4 w-4" />
          </button>

          <Link
            href="/catalogue"
            className="mt-3 btn btn-secondary w-full gap-2 justify-center"
          >
            <ShoppingBag className="h-4 w-4" />
            Ajouter d'autres articles
          </Link>
        </aside>
      </div>

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </>
  );
}

// Need to import ClipboardList
import { ClipboardList } from 'lucide-react';