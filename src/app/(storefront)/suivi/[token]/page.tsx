import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileDown,
  MessageCircle,
  Package,
  XCircle,
} from 'lucide-react';
import { PriceDisplay } from '@/components/storefront/PriceDisplay';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';
import { getPublicOrderByToken } from '@/modules/ordering/ordering.service';
import {
  isOrderPaidOrFulfilling,
  ORDER_STATUS_META,
  type OrderStatus,
} from '@/shared/domain/order-state';
import { getAppBaseUrl } from '@/shared/supabase/config';
import { buildOrderWhatsAppMessage, buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface TrackingPageProps {
  params: Promise<{ token: string }>;
}

const STEPS: { label: string; activeWhen: (status: OrderStatus) => boolean }[] = [
  {
    label: 'Demande reçue',
    activeWhen: (s) => s !== 'CANCELLED' && s !== 'PAYMENT_FAILED',
  },
  {
    label: 'Règlement validé',
    activeWhen: (s) => isOrderPaidOrFulfilling(s),
  },
  {
    label: 'Préparation & emballage',
    activeWhen: (s) =>
      ['IN_PREPARATION', 'GIFT_WRAPPED', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED'].includes(s),
  },
  {
    label: 'Remise / Livraison',
    activeWhen: (s) => s === 'SHIPPED' || s === 'DELIVERED',
  },
];

export default async function TrackingPage({ params }: TrackingPageProps) {
  const { token } = await params;
  const [order, settings] = await Promise.all([
    getPublicOrderByToken(token),
    getCachedStoreSettings(),
  ]);

  if (!order) {
    notFound();
  }

  const status = ORDER_STATUS_META[order.status];
  const trackingUrl = `${getAppBaseUrl()}/suivi/${token}`;
  const whatsappUrl = buildWhatsAppShareUrl(
    buildOrderWhatsAppMessage({
      orderNumber: order.orderNumber,
      totalXaf: order.totalXaf,
      trackingUrl,
    }),
    settings.whatsappPhone
  );

  const isPaid = isOrderPaidOrFulfilling(order.status);
  const isClosed = order.status === 'CANCELLED' || order.status === 'PAYMENT_FAILED';

  return (
    <div className="container-page py-8 sm:py-12">
      <Link
        href="/"
        className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted hover:text-night sm:text-sm"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour à la boutique
      </Link>

      <div className="mt-4 grid gap-6 lg:mt-6 lg:grid-cols-[1fr_360px] lg:gap-8">
        <div className="space-y-5">
          {/* Statut & jalons */}
          <div className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted">Suivi de commande</p>
                <h1 className="mt-0.5 font-display text-3xl font-semibold text-night sm:text-4xl">
                  {order.orderNumber}
                </h1>
              </div>

              <span
                className={`badge ${
                  isPaid
                    ? 'badge-success'
                    : isClosed
                      ? 'badge-error'
                      : 'badge-warning'
                }`}
              >
                {isPaid ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isClosed ? (
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {status.label}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-muted">{status.description}</p>

            {!isClosed && (
              <ol className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {STEPS.map((step, index) => {
                  const done = step.activeWhen(order.status);
                  return (
                    <li
                      key={step.label}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                        done
                          ? 'border-night/25 bg-night-soft text-night'
                          : 'border-line bg-surface text-muted'
                      }`}
                    >
                      <span className="block text-[10px] opacity-70">Étape {index + 1}</span>
                      <span className="mt-0.5 block">{step.label}</span>
                    </li>
                  );
                })}
              </ol>
            )}

            <p className="mt-4 text-xs text-muted">
              Enregistrée le{' '}
              {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          {/* Détail des articles */}
          <div className="card p-5 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-ink">
              Pièces commandées
            </h2>
            <ul className="mt-4 divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3.5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-warm text-night">
                      <Package className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {item.productNameSnapshot}
                      </p>
                      <p className="text-xs text-muted">
                        Quantité : {item.quantity}
                      </p>
                    </div>
                  </div>
                  <PriceDisplay amountXaf={item.lineTotalXaf} size="sm" />
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-sm font-semibold text-ink">Total articles</span>
              <PriceDisplay amountXaf={order.totalXaf} size="lg" />
            </div>
          </div>
        </div>

        {/* Colonne d'actions & informations client */}
        <aside className="space-y-4">
          <div className="card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Informations</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-muted">Client</dt>
                <dd className="mt-0.5 font-semibold text-ink">{order.customerName}</dd>
              </div>
              {order.customerPhone && (
                <div>
                  <dt className="text-xs font-medium text-muted">Téléphone</dt>
                  <dd className="mt-0.5 font-medium text-ink">{order.customerPhone}</dd>
                </div>
              )}
              {order.giftMessage && (
                <div>
                  <dt className="text-xs font-medium text-muted">Précisions transmises</dt>
                  <dd className="mt-0.5 text-ink">{order.giftMessage}</dd>
                </div>
              )}
            </dl>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-lg w-full"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            Échanger sur WhatsApp
          </a>

          {isPaid && (
            <a
              href={`/api/invoices/${token}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-md w-full"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Télécharger la facture PDF
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}
