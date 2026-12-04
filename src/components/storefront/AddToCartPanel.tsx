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
    addItem(product, clampedQuantity);
    setJustAdded(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 2200);
  };

  const handleOrderNow = () => {
    addItem(product, clampedQuantity);
    router.push('/commande');
  };

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
      {/* Sélecteur de quantité */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="block text-sm font-semibold text-zinc-900">
            Quantité souhaitée
          </span>
          <span className="text-xs text-zinc-600">
            {inCartQty > 0
              ? `${inCartQty} déjà dans votre panier`
              : 'Choisissez votre quantité'}
          </span>
        </div>

        <div className="inline-flex items-center rounded-xl border border-stone-300 bg-[#FAF8F5]">
          <button
            type="button"
            onClick={handleDecrement}
            disabled={clampedQuantity <= 1}
            aria-label="Diminuer la quantité"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-xl text-zinc-800 transition-colors hover:bg-stone-200/70 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <span
            aria-live="polite"
            className="min-w-[44px] text-center text-base font-bold text-zinc-900 tabular-nums"
          >
            {clampedQuantity}
          </span>

          <button
            type="button"
            onClick={handleIncrement}
            disabled={clampedQuantity >= effectiveMax}
            aria-label="Augmenter la quantité"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-zinc-800 transition-colors hover:bg-stone-200/70 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Sous-total dynamique */}
      <div className="flex items-center justify-between border-t border-stone-100 pt-3 text-sm">
        <span className="text-zinc-600">Sous-total articles</span>
        <span className="text-lg font-extrabold text-[#01255F] tabular-nums">
          {formatXAF(product.unitPriceXaf * clampedQuantity)}
        </span>
      </div>

      {/* Boutons d'action */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleAddToCart}
          className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#01255F] ${
            justAdded
              ? 'bg-emerald-700 text-white'
              : 'bg-[#01255F] text-white shadow-xs hover:bg-[#011b47]'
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
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D2932D] px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#b87f22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#01255F]"
        >
          <span>Commander maintenant</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {(justAdded || inCartQty > 0) && (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900">
          <span>
            {inCartQty > 0
              ? `${inCartQty} exemplaire${inCartQty > 1 ? 's' : ''} dans votre panier.`
              : 'Article ajouté à votre panier.'}
          </span>
          <Link
            href="/panier"
            className="font-bold text-[#01255F] underline underline-offset-2 hover:text-[#011b47]"
          >
            Voir le panier
          </Link>
        </div>
      )}
    </div>
  );
}
