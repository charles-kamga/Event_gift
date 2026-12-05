import Link from 'next/link';
import {
  ArrowRight,
  Banknote,
  CircleAlert,
  ClipboardList,
  Package,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { adminService } from '@/modules/admin/admin.service';
import { formatXAF } from '@/shared/domain/money-xaf';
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
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Vue d&apos;ensemble</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-night sm:text-4xl">
          Bonjour, Dr Kengne
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Voici l&apos;activité de la boutique aujourd&apos;hui.{' '}
          {new Date().toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
          .
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="À vérifier"
          value={String(kpis.awaitingVerificationCount)}
          hint="Règlements en attente"
          icon={CircleAlert}
          tone="amber"
          href="/admin/commandes"
        />
        <KpiCard
          label="À préparer"
          value={String(kpis.ordersToPrepareCount)}
          hint="Commandes payées"
          icon={ShoppingBag}
          tone="indigo"
          href="/admin/commandes"
        />
        <KpiCard
          label="Encaissé"
          value={formatXAF(kpis.collectedRevenueXaf)}
          hint={`${kpis.paidOrdersCount} commande${kpis.paidOrdersCount > 1 ? 's' : ''} payée${kpis.paidOrdersCount > 1 ? 's' : ''}`}
          icon={Banknote}
          tone="emerald"
        />
        <KpiCard
          label="Produits actifs"
          value={String(kpis.activeProductsCount)}
          hint={`sur ${kpis.totalProductsCount} au catalogue`}
          icon={Package}
          tone="night"
          href="/admin/produits"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">
                  Règlements à vérifier
                </h2>
                <p className="text-xs text-muted">
                  {toVerify.length} commande{toVerify.length > 1 ? 's' : ''} en attente
                </p>
              </div>
            </div>
          </div>

          {toVerify.length === 0 ? (
            <p className="mt-6 rounded-xl bg-surface px-4 py-8 text-center text-sm text-muted">
              Aucun règlement en attente. Tout est à jour.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {toVerify.slice(0, 5).map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </ul>
          )}

          <Link
            href="/admin/commandes"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-night hover:gap-3 transition-all"
          >
            Ouvrir les commandes
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        <section className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-night/5 text-night">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-semibold text-ink">
                Dernières commandes
              </h2>
              <p className="text-xs text-muted">Les 5 plus récentes</p>
            </div>
          </div>

          {recent.length === 0 ? (
            <p className="mt-6 rounded-xl bg-surface px-4 py-8 text-center text-sm text-muted">
              Aucune commande pour le moment.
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

      <section className="rounded-3xl bg-night p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Raccourcis
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold">
              Gérez votre boutique en quelques gestes
            </h2>
            <p className="mt-2 text-sm text-white/65">
              Ajoutez un produit, ajustez les tarifs d&apos;emballage ou mettez à jour les
              numéros de règlement.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/produits" className="btn btn-gold btn-md">
              Ajouter un produit
            </Link>
            <Link href="/admin/services" className="btn btn-outline btn-md border-white/20 text-white hover:border-white/40 hover:text-white">
              Emballage &amp; livraison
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
  tone,
  href,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof Package;
  tone: 'amber' | 'indigo' | 'emerald' | 'night';
  href?: string;
}) {
  const tones: Record<string, string> = {
    amber: 'bg-amber-50 text-amber-700',
    indigo: 'bg-indigo-50 text-indigo-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    night: 'bg-night/5 text-night',
  };

  const content = (
    <div className="card flex h-full flex-col p-5 transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-full ${tones[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
          {label}
        </span>
      </div>
      <p className="mt-4 font-serif text-2xl font-semibold text-night tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );

  if (!href) return content;

  return (
    <Link href={href} className="block">
      {content}
    </Link>
  );
}

function OrderRow({ order }: { order: AdminOrderDTO }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">{order.orderNumber}</p>
        <p className="truncate text-xs text-muted">
          {order.customerName} ·{' '}
          {new Date(order.createdAt).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: 'short',
          })}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <StatusBadge status={order.status} />
        <span className="text-sm font-semibold text-night tabular-nums">
          {formatXAF(order.totalXaf)}
        </span>
      </div>
    </li>
  );
}
