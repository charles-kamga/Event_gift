'use client';

import { usePathname } from 'next/navigation';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { PriceDisplay } from './PriceDisplay';

export function MobileCartBar() {
  const pathname = usePathname();
  const { totalItems, estimatedSubtotalXaf, hydrated, isDrawerOpen, openDrawer } = useCart();

  // Masqué sur la fiche produit (qui possède sa propre barre d'achat fixe) et sur /panier
  if (
    !hydrated ||
    totalItems === 0 ||
    isDrawerOpen ||
    pathname === '/panier' ||
    pathname.startsWith('/produit/') ||
    pathname.startsWith('/suivi/')
  ) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pt-2.5 pb-safe shadow-[var(--shadow-floating)] backdrop-blur-md md:hidden">
      <button
        type="button"
        onClick={() => openDrawer()}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl bg-night px-4 py-2.5 text-left text-white active:scale-[0.99]"
      >
        <span className="flex items-center gap-2.5">
          <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-gold px-1.5 text-xs font-bold text-night-deep">
            {totalItems}
          </span>
          <span className="text-sm font-semibold">Voir ma sélection</span>
        </span>

        <PriceDisplay amountXaf={estimatedSubtotalXaf} size="sm" tone="white" />
      </button>
    </div>
  );
}
