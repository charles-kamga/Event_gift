import { AdminShell } from '@/components/admin/AdminShell';
import { requireOwnerAdmin } from '@/modules/admin/admin-auth';
import { commerceRepo } from '@/shared/data/repository';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [session, settings] = await Promise.all([
    requireOwnerAdmin(),
    commerceRepo.getStoreSettings(),
  ]);

  return (
    <AdminShell
      session={session}
      storeName={settings.storeName}
      storageBackend={commerceRepo.isUsingSupabase() ? 'supabase' : 'local'}
    >
      {children}
    </AdminShell>
  );
}
