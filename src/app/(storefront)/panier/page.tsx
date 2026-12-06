import type { Metadata } from 'next';
import { CartView } from '@/components/storefront/CartView';

export const metadata: Metadata = {
  title: 'Mon panier',
  description: 'Vérifiez votre sélection et finalisez votre commande Event Gift sur WhatsApp.',
};

export default function CartPage() {
  return (
    <div className="container-page py-8 sm:py-12">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-semibold text-night sm:text-5xl">
          Mon panier
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
          Ajustez votre sélection puis transmettez votre demande en un geste sur WhatsApp.
        </p>
      </div>

      <div className="mt-6 sm:mt-8">
        <CartView />
      </div>
    </div>
  );
}
