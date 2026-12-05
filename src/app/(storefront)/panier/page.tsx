import type { Metadata } from 'next';
import { CartView } from '@/components/storefront/CartView';

export const metadata: Metadata = {
  title: 'Mon panier',
  description: 'Vérifiez votre sélection et finalisez votre commande sur WhatsApp.',
};

export default function CartPage() {
  return (
    <div className="container-page py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Votre sélection</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-night sm:text-5xl">
          Mon panier
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          Vérifiez les articles, ajustez les quantités puis finalisez votre commande directement
          avec notre équipe sur WhatsApp.
        </p>
      </div>

      <div className="mt-10">
        <CartView />
      </div>
    </div>
  );
}
