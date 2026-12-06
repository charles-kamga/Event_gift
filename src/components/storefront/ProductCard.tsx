import Link from 'next/link';
import { Package, ShieldAlert } from 'lucide-react';
import { PRODUCT_SIZE_TIER_LABELS } from '@/shared/domain/packaging-matrix';
import type { ProductDTO } from '@/shared/types/commerce';
import { AddToCartButton } from './AddToCartButton';
import { PriceDisplay } from './PriceDisplay';

interface ProductCardProps {
  product: ProductDTO;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  return (
    <article className="group card-interactive flex h-full flex-col overflow-hidden">
      <Link
        href={`/produit/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-surface-warm"
      >
        {product.imagePath ? (
          <img
            src={product.imagePath}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-night/20">
            <Package className="h-10 w-10" aria-hidden="true" />
          </div>
        )}

        {/* Un seul badge sémantique prioritaire pour préserver l'image produit */}
        {product.isFragile ? (
          <span className="badge badge-warning absolute left-2.5 top-2.5 shadow-2xs">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Fragile · Yaoundé</span>
            <span className="sm:hidden">Fragile</span>
          </span>
        ) : product.isFeatured ? (
          <span className="badge badge-gold absolute left-2.5 top-2.5 shadow-2xs">
            Sélection
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-5">
        <p className="truncate text-[11px] font-medium text-muted">
          {product.categoryName ?? 'Catalogue'}
        </p>

        <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-ink sm:min-h-[2.75rem] sm:text-base">
          <Link href={`/produit/${product.slug}`} className="hover:text-night">
            {product.name}
          </Link>
        </h3>

        <p className="mt-1.5 hidden line-clamp-2 text-xs leading-relaxed text-muted sm:block">
          {product.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3 sm:pt-4">
          <div className="min-w-0">
            <PriceDisplay amountXaf={product.unitPriceXaf} size="md" className="block" />
            <p className="truncate text-[11px] text-muted">
              {PRODUCT_SIZE_TIER_LABELS[product.sizeTier]}
            </p>
          </div>

          <AddToCartButton product={product} compactOnMobile />
        </div>
      </div>
    </article>
  );
}
