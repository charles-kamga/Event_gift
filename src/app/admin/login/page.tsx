import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { getAdminSession } from '@/modules/admin/admin-auth';
import { commerceRepo } from '@/shared/data/repository';
import { isSupabaseConfigured } from '@/shared/supabase/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Connexion administrateur',
};

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect('/admin');
  }

  const settings = await commerceRepo.getStoreSettings();

  return (
    <AdminLoginForm
      storeName={settings.storeName}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}
