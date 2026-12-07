import { notFound } from 'next/navigation';
import { InternalOrderWorkspace } from '@/components/admin/InternalOrderWorkspace';
import { requireOwnerAdmin } from '@/modules/admin/admin-auth';
import { commerceRepo } from '@/shared/data/repository';

export const dynamic = 'force-dynamic';

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  await requireOwnerAdmin(`/admin/commandes/${orderId}`);

  const [order, settings] = await Promise.all([
    commerceRepo.getOrderById(orderId, 'service'),
    commerceRepo.getStoreSettings(),
  ]);

  if (!order) {
    notFound();
  }

  return (
    <InternalOrderWorkspace
      order={order}
      orderId={order.id}
      receiptOrderKey={order.id}
      storeName={settings.storeName}
      whatsappPhone={settings.whatsappPhone}
    />
  );
}
