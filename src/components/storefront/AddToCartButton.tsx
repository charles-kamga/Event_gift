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
  className?: string;
  label?: string;
}

export function AddToCartButton({ product, className, label = 'Ajouter' }: AddToCartButtonProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function handleAdd() {
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={`btn btn-primary btn-sm ${className ?? ''}`}
      aria-label={`Ajouter ${product.name} au panier`}
    >
      {added ? (
        <>
          <Check className="h-4 w-4" aria-hidden="true" />
          Ajouté
        </>
      ) : (
        <>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {label}
        </>
      )}
    </button>
  );
}
