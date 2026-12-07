'use client';

import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import type { ProductSizeTier } from '@/shared/domain/packaging-matrix';

interface AddToCartButtonProps {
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
  quantity?: number;
  compactOnMobile?: boolean;
  className?: string;
  label?: string;
}

export function AddToCartButton({
  product,
  quantity = 1,
  compactOnMobile = false,
  className = '',
  label = 'Ajouter',
}: AddToCartButtonProps) {
  const { items, addItem } = useCart();
  const [added, setAdded] = useState(false);
  const isInCart = items.some((item) => item.productId === product.id);
  const showAdded = isInCart || added;

  function handleAdd() {
    if (isInCart) {
      return;
    }
    addItem(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={isInCart}
      className={`btn ${showAdded ? 'btn-gold confirm-pulse' : 'btn-primary'} ${
        compactOnMobile
          ? 'h-11 w-11 shrink-0 px-0 sm:w-auto sm:px-4'
          : 'btn-md'
      } ${isInCart ? 'cursor-default' : ''} ${className}`}
      aria-label={showAdded ? `${product.name} déjà dans le panier` : `Ajouter ${product.name} au panier`}
    >
      {showAdded ? (
        <>
          <Check className="h-4 w-4 icon-swap" aria-hidden="true" />
          <span className={compactOnMobile ? 'hidden sm:inline' : ''}>Ajouté</span>
        </>
      ) : (
        <>
          <Plus className="h-4 w-4 icon-swap" aria-hidden="true" />
          <span className={compactOnMobile ? 'hidden sm:inline' : ''}>{label}</span>
        </>
      )}
    </button>
  );
}
