import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { getAdminSession } from '@/modules/admin/admin-auth';
import { commerceRepo } from '@/shared/data/repository';
import { isSupabaseConfigured } from '@/shared/supabase/config';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session?.mode === 'supabase-owner') {
    redirect('/admin');
  }

  const settings = await commerceRepo.getStoreSettings();

  return (
    <AdminLoginForm
      storeName={settings.storeName}
      supabaseConfigured={isSupabaseConfigured()}
      isProduction={process.env.NODE_ENV === 'production'}
    />
  );
}
