import { ServicesManager } from '@/components/admin/ServicesManager';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminServicesPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Logistique</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-night sm:text-4xl">
          Emballage &amp; livraison
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Ajustez la grille d&apos;emballage cadeau et les frais de livraison par zone.
        </p>
      </header>

      <ServicesManager
        packagingOptions={data.packagingOptions}
        deliveryZones={data.deliveryZones}
      />
    </div>
  );
}
