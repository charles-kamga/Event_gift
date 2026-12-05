'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ShoppingBag, Sparkles, Gift } from 'lucide-react';
import { ProductVisual } from '@/components/storefront/ProductVisual';
import { useCart } from '@/shared/cart/cart-context';
import { formatXAF } from '@/shared/domain/money-xaf';
import type { ProductDTO } from '@/shared/types/commerce';

// Animation pulse for add confirmation - respects prefers-reduced-motion
const pulseClass = 'transition-transform duration-200 ease-in-out';

export interface ProductCardProps {
  product: ProductDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleAddToCart = () => {
    addItem({ ...product, isWeddingGift: product.isWeddingGift }, 1);
    setJustAdded(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 1800);
  };

  return (
    <article className="group card card-hover overflow-hidden">
      <Link
        href={`/produit/${product.slug}`}
        className="relative block overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night"
        aria-label={`Voir ${product.name}`}
      >
        <ProductVisual
          name={product.name}
          imagePath={product.imagePath}
          categorySlug={product.categorySlug}
          categoryName={product.categoryName}
          isWeddingGift={product.isWeddingGift}
          aspect="card"
        />

        {/* Badges Overlay */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isWeddingGift && (
            <span className="gift-badge">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Idée Cadeau
            </span>
          )}
          {product.isFeatured && (
            <span className="featured-badge">
              <Gift className="h-3 w-3" aria-hidden="true" />
              Vedette
            </span>
          )}
        </div>

        {/* Quick Add Button on Hover */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleAddToCart();
          }}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 ease-out translate-y-2 group-hover:translate-y-0 btn btn-primary btn-sm shadow-lg whitespace-nowrap"
          aria-label={`Ajouter ${product.name} au panier`}
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>Ajouter au panier</span>
        </button>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link
          href={`/produit/${product.slug}`}
          className="text-base font-semibold leading-snug text-ink transition-colors hover:text-brand-night"
        >
          <span className="line-clamp-2">{product.name}</span>
        </Link>

        {/* Category & Size Tier */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {product.categoryName && (
            <span className="badge badge-neutral text-micro">
              {product.categoryName}
            </span>
          )}
          <span className={`badge ${
            product.sizeTier === 'SMALL' ? 'tier-small' :
            product.sizeTier === 'MEDIUM' ? 'tier-medium' : 'tier-large'
          } text-micro`}>
            {product.sizeTier}
          </span>
        </div> 

        {/* Fragile Indicator */}
        {product.isFragile && (
          <div className="mt-2">
            <span className="fragile-badge">
              Article fragile — Livraison Yaoundé uniquement
            </span>
          </div>
        )}

        {/* Price */}
        <p className="mt-3 text-2xl font-extrabold tracking-tight text-brand-night tabular-nums">
          {formatXAF(product.unitPriceXaf)}
        </p>

        {/* Add to Cart Button */}
        <div className="mt-auto pt-4">
          <button
            type="button"
            onClick={handleAddToCart}
            className={`btn w-full ${
              justAdded
                ? `${pulseClass} bg-success text-white shadow-sm`
                : 'btn-primary'
            }`}
            aria-label={justAdded ? 'Ajouté au panier' : `Ajouter ${product.name} au panier`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Ajouté au panier</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Ajouter au panier</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}