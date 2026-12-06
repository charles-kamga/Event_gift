import { AdminShell } from '@/components/admin/AdminShell';
import { requireOwnerAdmin } from '@/modules/admin/admin-auth';
import { commerceRepo } from '@/shared/data/repository';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [session, settings, orders] = await Promise.all([
    requireOwnerAdmin(),
    commerceRepo.getStoreSettings(),
    commerceRepo.listAllOrdersForAdmin(),
  ]);

  const pendingOrdersCount = orders.filter(
    (order) =>
      order.status === 'PENDING_PAYMENT' ||
      order.status === 'AWAITING_PAYMENT_VERIFICATION'
  ).length;

  return (
    <AdminShell
      session={session}
      storeName={settings.storeName}
      storageBackend={commerceRepo.isUsingSupabase() ? 'supabase' : 'local'}
      pendingOrdersCount={pendingOrdersCount}
    >
      {children}
    </AdminShell>
  );
}
