import Link from 'next/link';
import { Gift, Package, ShieldAlert } from 'lucide-react';
import { formatXAF } from '@/shared/domain/money-xaf';
import { PRODUCT_SIZE_TIER_LABELS } from '@/shared/domain/packaging-matrix';
import type { ProductDTO } from '@/shared/types/commerce';
import { AddToCartButton } from './AddToCartButton';

interface ProductCardProps {
  product: ProductDTO;
  priority?: boolean;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="group card-interactive flex h-full flex-col overflow-hidden">
      <Link href={`/produit/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-surface">
        {product.imagePath ? (
          <img
            src={product.imagePath}
            alt={product.name}
            loading={product.priority ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-night/20">
            <Package className="h-12 w-12" aria-hidden="true" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isWeddingGift && (
            <span className="badge badge-gold">
              <Gift className="mr-1 h-3 w-3" aria-hidden="true" />
              Cadeau
            </span>
          )}
          {product.isFragile && (
            <span className="badge badge-warning">
              <ShieldAlert className="mr-1 h-3 w-3" aria-hidden="true" />
              Fragile
            </span>
          )}
          {product.isFeatured && (
            <span className="badge badge-terracotta">
              À la une
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
          {product.categoryName ?? 'Sélection'}
        </p>
        <h3 className="mt-1 line-clamp-2 font-display text-xl font-semibold leading-snug text-ink">
          <Link href={`/produit/${product.slug}`} className="transition-colors hover:text-night">
            {product.name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
          {product.description}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="price price-lg">{formatXAF(product.unitPriceXaf)}</p>
            <p className="text-[11px] text-muted">
              {PRODUCT_SIZE_TIER_LABELS[product.sizeTier]}
            </p>
          </div>
          <AddToCartButton product={product} />
        </div>
      </div>
    </article>
  );
}