import type { Metadata } from 'next';
import { CartView } from '@/app/(storefront)/panier/cart-view';

export const metadata: Metadata = {
  title: 'Ma sélection',
  description:
    'Vérifiez la liste de vos articles et leur montant total avant d’envoyer votre commande sur WhatsApp.',
};

export default function PanierPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#01255F]">
            Sélection rapide sans compte
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Liste de vos articles
          </h1>
        </div>
        <p className="text-sm text-zinc-600">
          Le récapitulatif et le règlement se finalisent directement sur WhatsApp.
        </p>
      </div>

      <CartView />
    </section>
  );
}
