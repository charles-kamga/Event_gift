import { AdminSessionsPanel } from '@/components/admin/AdminSessionsPanel';
import { StoreSettingsForm } from '@/components/admin/StoreSettingsForm';
import { requireOwnerAdmin } from '@/modules/admin/admin-auth';
import { adminService } from '@/modules/admin/admin.service';
import { commerceRepo } from '@/shared/data/repository';
import type { AdminSessionInfoDTO } from '@/shared/types/commerce';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const [session, data, activeSessions] = await Promise.all([
    requireOwnerAdmin('/admin/parametres'),
    adminService.getDashboardData(),
    commerceRepo.listActiveAdminSessions(),
  ]);

  const sessionInfos: AdminSessionInfoDTO[] = activeSessions.map((item) => ({
    id: item.id,
    label: item.label,
    userAgent: item.userAgent,
    ipHint: item.ipHint,
    createdAt: item.createdAt,
    lastSeenAt: item.lastSeenAt,
    expiresAt: item.expiresAt,
    isCurrent: item.id === session.sessionId,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-night sm:text-3xl">
          Identité &amp; paiement
        </h1>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
          Personnalisez l&apos;identité commerciale de la boutique, vos numéros WhatsApp / Mobile
          Money et gérez vos appareils connectés.
        </p>
      </header>

      <StoreSettingsForm settings={data.storeSettings} />

      <AdminSessionsPanel initialSessions={sessionInfos} />
    </div>
  );
}
