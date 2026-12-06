'use client';

import { useState } from 'react';
import { Check, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import type { ProductSizeTier } from '@/shared/domain/packaging-matrix';
import { PriceDisplay } from './PriceDisplay';

interface ProductPurchasePanelProps {
  product: {
    id: string;
    slug: string;
    name: string;
    unitPriceXaf: number;
    imagePath: string | null;
    sizeTier: ProductSizeTier;
    isFragile: boolean;
    isWeddingGift: boolean;
  };
  whatsappQuestionUrl: string;
}

export function ProductPurchasePanel({
  product,
  whatsappQuestionUrl,
}: ProductPurchasePanelProps) {
  const { addItem, openDrawer } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  function handleAddToCart() {
    addItem(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  function handleExpressOrder() {
    addItem(product, quantity);
    openDrawer({ focusCheckout: true });
  }

  return (
    <>
      <div className="mt-6 space-y-4 rounded-2xl border border-line bg-paper p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-muted">Quantité</span>
          <div className="inline-flex items-center rounded-full border border-line-strong bg-surface">
            <button
              type="button"
              onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
              disabled={quantity <= 1}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-night/5 disabled:opacity-40"
              aria-label="Diminuer la quantité"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-9 text-center text-sm font-bold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((prev) => Math.min(50, prev + 1))}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-night/5"
              aria-label="Augmenter la quantité"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExpressOrder}
            className="btn btn-whatsapp btn-lg w-full"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Commander maintenant
          </button>

          <button
            type="button"
            onClick={handleAddToCart}
            className={`btn btn-lg w-full ${added ? 'btn-gold confirm-pulse' : 'btn-primary'}`}
          >
            {added ? (
              <>
                <Check className="h-4 w-4 icon-swap" aria-hidden="true" />
                Ajouté au panier
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Ajouter au panier
              </>
            )}
          </button>
        </div>

        <div className="text-center">
          <a
            href={whatsappQuestionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 py-1 text-xs font-medium text-muted underline-offset-4 hover:text-night hover:underline"
          >
            Poser une question sur cette pièce avant d&apos;acheter
          </a>
        </div>
      </div>

      {/* Barre d'achat fixe en bas d'écran sur mobile (Loi de Fitts : zone naturelle du pouce) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pt-2.5 pb-safe shadow-[var(--shadow-floating)] backdrop-blur-md md:hidden">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted">
              {quantity > 1 ? `Total (${quantity})` : 'Prix unitaire'}
            </p>
            <PriceDisplay amountXaf={product.unitPriceXaf * quantity} size="md" />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              className={`btn h-11 px-3.5 text-xs ${
                added ? 'btn-gold confirm-pulse' : 'btn-outline'
              }`}
              aria-label="Ajouter au panier"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Ajouté
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Panier
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExpressOrder}
              className="btn btn-whatsapp h-11 px-4 text-xs"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Commander
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
