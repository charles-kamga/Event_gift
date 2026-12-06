import { OrdersBoard } from '@/components/admin/OrdersBoard';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-night sm:text-3xl">
          Commandes
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
          Confirmez les règlements reçus (WhatsApp ou preuve de dépôt) et suivez chaque étape
          jusqu&apos;à la remise au client.
        </p>
      </header>

      <OrdersBoard orders={data.orders} />
    </div>
  );
}
