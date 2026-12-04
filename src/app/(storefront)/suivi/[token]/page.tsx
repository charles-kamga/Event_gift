import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderTrackingClient } from '@/app/(storefront)/suivi/[token]/order-tracking-client';
import { getPublicOrderByToken } from '@/modules/ordering/ordering.service';
import { commerceRepo } from '@/shared/data/repository';
import { getAppBaseUrl } from '@/shared/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Récapitulatif de commande',
  description:
    'Consultez la liste de vos articles sélectionnés et poursuivez votre règlement sur WhatsApp avec l’équipe Event Gift.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function SuiviCommandePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const order = await getPublicOrderByToken(token);

  if (!order) {
    notFound();
  }

  const storeSettings = await commerceRepo.getStoreSettings();
  const appBaseUrl = getAppBaseUrl();

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <OrderTrackingClient
        initialOrder={order}
        trackingToken={token}
        storeSettings={storeSettings}
        appBaseUrl={appBaseUrl}
      />
    </section>
  );
}
