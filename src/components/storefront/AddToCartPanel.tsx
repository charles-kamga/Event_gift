'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { formatXAF } from '@/shared/domain/money-xaf';
import type { ProductDTO } from '@/shared/types/commerce';

export interface AddToCartPanelProps {
  product: ProductDTO;
}

export function AddToCartPanel({ product }: AddToCartPanelProps) {
  const router = useRouter();
  const { items, addItem, hydrated } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const inCartQty = hydrated
    ? (items.find((item) => item.productId === product.id)?.quantity ?? 0)
    : 0;
  const effectiveMax = 50;
  const clampedQuantity = Math.min(Math.max(1, quantity), effectiveMax);

  const handleDecrement = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncrement = () => {
    setQuantity((prev) => Math.min(effectiveMax, prev + 1));
  };

  const handleAddToCart = () => {
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        unitPriceXaf: product.unitPriceXaf,
        imagePath: product.imagePath,
        sizeTier: product.sizeTier,
        isFragile: product.isFragile,
        isWeddingGift: product.isWeddingGift,
      },
      clampedQuantity
    );
    setJustAdded(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 2200);
  };

  const handleOrderNow = () => {
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        unitPriceXaf: product.unitPriceXaf,
        imagePath: product.imagePath,
        sizeTier: product.sizeTier,
        isFragile: product.isFragile,
        isWeddingGift: product.isWeddingGift,
      },
      clampedQuantity
    );
    router.push('/commande');
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-xs">
      {/* Sélecteur de quantité */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="block text-sm font-semibold text-ink">
            Quantité souhaitée
          </span>
          <span className="text-xs text-ink-muted">
            {inCartQty > 0
              ? `${inCartQty} déjà dans votre panier`
              : 'Choisissez votre quantité'}
          </span>
        </div>

        <div className="inline-flex items-center rounded-xl border border-border bg-surface">
          <button
            type="button"
            onClick={handleDecrement}
            disabled={clampedQuantity <= 1}
            aria-label="Diminuer la quantité"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-xl text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <span
            aria-live="polite"
            className="min-w-[44px] text-center text-base font-bold text-ink tabular-nums"
          >
            {clampedQuantity}
          </span>

          <button
            type="button"
            onClick={handleIncrement}
            disabled={clampedQuantity >= effectiveMax}
            aria-label="Augmenter la quantité"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Sous-total dynamique */}
      <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
        <span className="text-ink-muted">Sous-total articles</span>
        <span className="text-lg font-extrabold text-brand-night tabular-nums">
          {formatXAF(product.unitPriceXaf * clampedQuantity)}
        </span>
      </div>

      {/* Boutons d'action */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleAddToCart}
          className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night ${
            justAdded
              ? 'bg-success text-white'
              : 'btn-primary'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Ajouté au panier !</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Ajouter au panier</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleOrderNow}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-gold px-4 text-sm font-bold text-white shadow-gold-xs transition-colors hover:bg-brand-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night"
        >
          <span>Commander maintenant</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {(justAdded || inCartQty > 0) && (
        <div className="flex items-center justify-between rounded-xl bg-success-bg px-3.5 py-2 text-xs font-medium text-success border border-success-border">
          <span>
            {inCartQty > 0
              ? `${inCartQty} exemplaire${inCartQty > 1 ? 's' : ''} dans votre panier.`
              : 'Article ajouté à votre panier.'}
          </span>
          <Link
            href="/panier"
            className="font-bold text-brand-night underline underline-offset-2 hover:text-brand-night-hover"
          >
            Voir le panier
          </Link>
        </div>
      )}
    </div>
  );
}
