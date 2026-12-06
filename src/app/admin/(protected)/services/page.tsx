import { ServicesManager } from '@/components/admin/ServicesManager';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminServicesPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-night sm:text-3xl">
          Emballage &amp; livraison
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
          Configurez les formules d&apos;emballage cadeau par taille et les frais de livraison par
          zone.
        </p>
      </header>

      <ServicesManager
        packagingOptions={data.packagingOptions}
        deliveryZones={data.deliveryZones}
      />
    </div>
  );
}
