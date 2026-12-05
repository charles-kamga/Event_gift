import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { commerceRepo } from '@/shared/data/repository';
import { isAdminPasswordConfigured } from '@/shared/auth/admin-session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Connexion administrateur',
};

export default async function AdminLoginPage() {
  const settings = await commerceRepo.getStoreSettings();

  return (
    <AdminLoginForm
      storeName={settings.storeName}
      passwordConfigured={isAdminPasswordConfigured()}
    />
  );
}
