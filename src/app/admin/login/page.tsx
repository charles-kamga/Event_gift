import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { commerceRepo } from '@/shared/data/repository';
import { isAdminPasswordConfigured } from '@/shared/auth/admin-session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Connexion administrateur',
};

interface AdminLoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

function sanitizeNextPath(raw: string | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/admin';
  }
  return raw;
}

export default async function AdminLoginPage({ searchParams }: AdminLoginPageProps) {
  const [{ next }, settings] = await Promise.all([
    searchParams,
    commerceRepo.getStoreSettings(),
  ]);

  return (
    <AdminLoginForm
      storeName={settings.storeName}
      passwordConfigured={isAdminPasswordConfigured()}
      nextPath={sanitizeNextPath(next)}
    />
  );
}
