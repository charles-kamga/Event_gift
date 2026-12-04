import type { Metadata } from 'next';
import { AdminNavShell } from '@/components/admin/AdminNavShell';
import { getAdminSession } from '@/modules/admin/admin-auth';
import { commerceRepo } from '@/shared/data/repository';

export const metadata: Metadata = {
  title: 'Administration Event Gift',
  description: 'Espace back-office exclusif de la boutique Event Gift (Yaoundé).',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [session, settings] = await Promise.all([
    getAdminSession(),
    commerceRepo.getStoreSettings(),
  ]);

  return (
    <AdminNavShell session={session} storeName={settings.storeName}>
      {children}
    </AdminNavShell>
  );
}
