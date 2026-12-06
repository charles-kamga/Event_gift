import { RecapGate } from '@/components/admin/RecapGate';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';

interface TrackingPageProps {
  params: Promise<{ token: string }>;
}

export const dynamic = 'force-dynamic';

/**
 * La page de récapitulatif exige le mot de passe administrateur à chaque ouverture,
 * sans conserver de session persistante.
 */
export default async function TrackingPage({ params }: TrackingPageProps) {
  const [{ token }, settings] = await Promise.all([
    params,
    getCachedStoreSettings(),
  ]);

  return <RecapGate token={token} storeName={settings.storeName} />;
}
