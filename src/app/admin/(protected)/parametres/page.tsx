import { StoreSettingsForm } from '@/components/admin/StoreSettingsForm';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Configuration</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-night sm:text-4xl">
          Identité &amp; paiement
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Personnalisez l&apos;identité de la boutique et les numéros de dépôt Mobile Money.
        </p>
      </header>

      <StoreSettingsForm settings={data.storeSettings} />
    </div>
  );
}
