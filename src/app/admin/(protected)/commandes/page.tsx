import { OrdersBoard } from '@/components/admin/OrdersBoard';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const data = await adminService.getDashboardData();

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Suivi</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-night sm:text-4xl">
          Commandes
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Validez les règlements reçus, préparez les commandes et suivez chaque étape jusqu&apos;à
          la remise.
        </p>
      </header>

      <OrdersBoard orders={data.orders} />
    </div>
  );
}
