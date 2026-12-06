import { StoreSettingsForm } from '@/components/admin/StoreSettingsForm';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-night sm:text-3xl">
          Identité &amp; paiement
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
          Personnalisez l&apos;identité commerciale de la boutique et vos numéros WhatsApp / Mobile
          Money.
        </p>
      </header>

      <StoreSettingsForm settings={data.storeSettings} />
    </div>
  );
}
