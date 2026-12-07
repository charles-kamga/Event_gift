import Link from 'next/link';
import { Package, ShieldAlert } from 'lucide-react';
import type { ProductDTO } from '@/shared/types/commerce';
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

        {/* Seule la mention Fragile est affichée sur la carte pour garder un visuel épuré */}
        {product.isFragile ? (
          <span className="badge badge-warning absolute left-2.5 top-2.5 shadow-2xs">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Fragile · Yaoundé</span>
            <span className="sm:hidden">Fragile</span>
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-5">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-ink sm:min-h-[2.75rem] sm:text-base">
          <Link href={`/produit/${product.slug}`} className="hover:text-night">
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3 sm:pt-4">
          <div className="min-w-0">
            <PriceDisplay amountXaf={product.unitPriceXaf} size="md" className="block" />
          </div>

          <Link href={`/produit/${product.slug}`} className="btn btn-primary btn-sm shrink-0">
            Choisir
          </Link>
        </div>
      </div>
    </article>
  );
}
