import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { InternalOrderWorkspace } from '@/components/admin/InternalOrderWorkspace';
import { requireOwnerAdmin } from '@/modules/admin/admin-auth';
import { getInternalOrderByTokenOrId } from '@/modules/ordering/ordering.service';
import { commerceRepo } from '@/shared/data/repository';

export const dynamic = 'force-dynamic';

export default async function InternalTrackingOrderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const session = await requireOwnerAdmin(`/suivi/${token}`);

  const [resolved, settings, orders] = await Promise.all([
    getInternalOrderByTokenOrId(token),
    commerceRepo.getStoreSettings(),
    commerceRepo.listAllOrdersForAdmin(),
  ]);

  if (!resolved) {
    notFound();
  }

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
      <InternalOrderWorkspace
        order={resolved.order}
        orderId={resolved.id}
        receiptOrderKey={resolved.token ?? resolved.id}
        storeName={settings.storeName}
        whatsappPhone={settings.whatsappPhone}
      />
    </AdminShell>
  );
}
