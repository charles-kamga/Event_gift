import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';
import { requireOwnerAdmin } from '@/modules/admin/admin-auth';
import { adminService } from '@/modules/admin/admin.service';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  await requireOwnerAdmin();
  const data = await adminService.getDashboardData();

  return <AdminDashboardClient data={data} />;
}
