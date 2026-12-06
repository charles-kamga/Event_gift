import Link from 'next/link';
import {
  Banknote,
  CircleAlert,
  ClipboardList,
  Package,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { PriceDisplay } from '@/components/storefront/PriceDisplay';
import { adminService } from '@/modules/admin/admin.service';
import type { AdminOrderDTO } from '@/shared/types/commerce';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const data = await adminService.getDashboardData();
  const { kpis } = data;

  const sorted = [...data.orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const toVerify = sorted.filter(
    (order) =>
      order.status === 'PENDING_PAYMENT' ||
      order.status === 'AWAITING_PAYMENT_VERIFICATION'
  );
  const recent = sorted.slice(0, 5);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-night sm:text-3xl">
            Bonjour, Dr Kengne
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Synthèse du{' '}
            {new Date().toLocaleDateString('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/produits" className="btn btn-primary btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Produits
          </Link>
          <Link href="/admin/commandes" className="btn btn-outline btn-sm">
            Commandes
          </Link>
        </div>
      </div>

      {/* Grille 2×2 dès le mobile pour voir les 4 indicateurs sans défiler */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          label="À vérifier"
          value={String(kpis.awaitingVerificationCount)}
          hint="Commandes en attente"
          icon={CircleAlert}
          variant="warning"
          href="/admin/commandes"
        />
        <KpiCard
          label="À préparer"
          value={String(kpis.ordersToPrepareCount)}
          hint="Payées à expédier"
          icon={ShoppingBag}
          variant="primary"
          href="/admin/commandes"
        />
        <div className="card flex flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted">Encaissé</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success-soft text-success">
              <Banknote className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <PriceDisplay
              amountXaf={kpis.collectedRevenueXaf}
              size="md"
              className="text-lg sm:text-2xl"
            />
            <p className="mt-0.5 text-[11px] text-muted">
              {kpis.paidOrdersCount} commande{kpis.paidOrdersCount > 1 ? 's' : ''} confirmée
              {kpis.paidOrdersCount > 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <KpiCard
          label="En ligne"
          value={String(kpis.activeProductsCount)}
          hint={`sur ${kpis.totalProductsCount} produits`}
          icon={Package}
          variant="gold"
          href="/admin/produits"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* File prioritaire */}
        <section className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-soft text-warning">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Commandes à valider</h2>
                <p className="text-xs text-muted">
                  {toVerify.length} demande{toVerify.length > 1 ? 's' : ''} en attente de règlement
                </p>
              </div>
            </div>
            <Link href="/admin/commandes" className="btn btn-outline btn-sm">
              Traiter
            </Link>
          </div>

          {toVerify.length === 0 ? (
            <p className="mt-5 rounded-xl bg-surface px-4 py-8 text-center text-sm text-muted">
              Aucune commande en attente de validation.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {toVerify.slice(0, 5).map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </ul>
          )}
        </section>

        {/* Activité récente */}
        <section className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-night-soft text-night">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">Dernières commandes</h2>
                <p className="text-xs text-muted">Historique récent</p>
              </div>
            </div>
            <Link href="/admin/commandes" className="btn btn-ghost btn-sm text-night">
              Tout voir
            </Link>
          </div>

          {recent.length === 0 ? (
            <p className="mt-5 rounded-xl bg-surface px-4 py-8 text-center text-sm text-muted">
              Aucune commande enregistrée pour le moment.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recent.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Raccourcis configuration — Contraste blanc pur sur Bleu Nuit Profond */}
      <section className="rounded-2xl bg-night-deep p-5 text-white sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-white sm:text-xl">
              Tarifs logistiques &amp; coordonnées Mobile Money
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-white/75 sm:text-sm">
              Ajustez les forfaits d&apos;emballage cadeau, les zones de livraison ou vos numéros
              Orange Money / MTN MoMo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/services" className="btn btn-gold btn-md">
              Emballage &amp; livraison
            </Link>
            <Link
              href="/admin/parametres"
              className="btn btn-md border border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              Identité &amp; paiement
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  variant,
  href,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof Package;
  variant: 'primary' | 'warning' | 'gold';
  href: string;
}) {
  const variants: Record<typeof variant, string> = {
    primary: 'bg-night-soft text-night',
    warning: 'bg-warning-soft text-warning',
    gold: 'bg-gold-pale text-gold-ink',
  };

  return (
    <Link
      href={href}
      className="card-interactive flex flex-col justify-between p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">{label}</span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${variants[variant]}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold tabular-nums text-night sm:text-3xl">{value}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted">{hint}</p>
      </div>
    </Link>
  );
}

function OrderRow({ order }: { order: AdminOrderDTO }) {
  return (
    <li>
      <Link
        href="/admin/commandes"
        className="flex min-h-13 items-center justify-between gap-2 py-2.5 hover:opacity-85"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{order.orderNumber}</p>
          <p className="truncate text-xs text-muted">
            {order.customerName} ·{' '}
            {new Date(order.createdAt).toLocaleDateString('fr-FR', {
              day: '2-digit',
              month: 'short',
            })}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2.5">
          <StatusBadge status={order.status} />
          <PriceDisplay amountXaf={order.totalXaf} size="sm" />
        </div>
      </Link>
    </li>
  );
}
