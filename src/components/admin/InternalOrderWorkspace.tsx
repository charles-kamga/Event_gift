'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  Package,
  XCircle,
} from 'lucide-react';
import { ReceiptPdfGenerator } from '@/components/admin/ReceiptPdfGenerator';
import { PriceDisplay } from '@/components/storefront/PriceDisplay';
import { advanceOrderStatusAction } from '@/modules/admin/admin.actions';
import {
  getNextAdminTransitions,
  isOrderPaidOrFulfilling,
  ORDER_STATUS_META,
  type OrderStatus,
} from '@/shared/domain/order-state';
import {
  findPackagingMotifByLabel,
  ITEM_PACKAGING_SIZE_LABELS,
} from '@/shared/domain/packaging-motifs';
import type { PublicOrderDTO } from '@/shared/types/commerce';
import { buildOrderWhatsAppMessage, buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface InternalOrderWorkspaceProps {
  order: PublicOrderDTO;
  orderId: string;
  receiptOrderKey: string;
  storeName: string;
  whatsappPhone: string;
  backHref?: string;
  backLabel?: string;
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
    label: 'En préparation',
    activeWhen: (s) =>
      s === 'IN_PREPARATION' ||
      s === 'GIFT_WRAPPED' ||
      s === 'READY_TO_SHIP' ||
      s === 'SHIPPED' ||
      s === 'DELIVERED',
  },
  {
    label: 'Livrée / Retirée',
    activeWhen: (s) => s === 'DELIVERED',
  },
];

const TRANSITION_LABELS: Partial<Record<OrderStatus, string>> = {
  PAID: 'Confirmer le règlement',
  IN_PREPARATION: 'Mettre en préparation',
  GIFT_WRAPPED: 'Emballage cadeau terminé',
  READY_TO_SHIP: 'Prête à expédier / retirer',
  SHIPPED: 'Marquer expédiée',
  DELIVERED: 'Marquer livrée / retirée',
  CANCELLED: 'Annuler la commande',
};

export function InternalOrderWorkspace({
  order,
  orderId,
  receiptOrderKey,
  storeName,
  whatsappPhone,
  backHref = '/admin/commandes',
  backLabel = 'Retour aux commandes',
}: InternalOrderWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  const status = ORDER_STATUS_META[order.status];
  const whatsappUrl = buildWhatsAppShareUrl(
    buildOrderWhatsAppMessage({
      orderNumber: order.orderNumber,
      totalXaf: order.totalXaf,
      storeName,
    }),
    whatsappPhone
  );
  const isPaid = isOrderPaidOrFulfilling(order.status);
  const isClosed = order.status === 'CANCELLED' || order.status === 'PAYMENT_FAILED';
  const nextTransitions = getNextAdminTransitions(order.status);

  function handleAdvance(nextStatus: OrderStatus) {
    setFeedback(null);
    startTransition(async () => {
      const result = await advanceOrderStatusAction({ orderId, nextStatus });
      if (!result.ok) {
        setFeedback(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted hover:text-night sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLabel}
        </Link>

        <span className="rounded-full bg-night-soft px-3 py-1 text-[11px] font-semibold text-night">
          Traitement interne — {storeName}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:gap-8">
        <div className="space-y-5">
          <div className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted">Dossier de commande</p>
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

            {nextTransitions.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                {nextTransitions.map((nextStatus, index) => (
                  <button
                    key={nextStatus}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleAdvance(nextStatus)}
                    className={`btn btn-sm ${
                      nextStatus === 'CANCELLED'
                        ? 'btn-ghost text-error hover:bg-error-soft'
                        : index === 0
                          ? 'btn-primary'
                          : 'btn-outline'
                    }`}
                  >
                    {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                    {TRANSITION_LABELS[nextStatus] ?? nextStatus}
                  </button>
                ))}
              </div>
            )}

            {feedback && (
              <p className="mt-3 flex items-center gap-1.5 rounded-xl border border-error/25 bg-error-soft px-3 py-2 text-xs text-error">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {feedback}
              </p>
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

          <div className="card p-5 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-ink">Pièces commandées</h2>
            <ul className="mt-4 divide-y divide-line">
              {order.items.map((item) => {
                const motif = findPackagingMotifByLabel(item.packagingMotifSnapshot);
                const hasPackaging = item.packagingSizeSnapshot !== 'NONE';
                return (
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
                          {item.isFragileSnapshot ? ' · Fragile' : ''}
                        </p>
                        {hasPackaging ? (
                          <div className="mt-1.5 inline-flex items-center gap-2 rounded-lg border border-line bg-surface-warm px-2 py-1 text-xs">
                            {motif && (
                              <img
                                src={motif.imagePath}
                                alt={motif.label}
                                className="h-5 w-5 rounded object-cover"
                              />
                            )}
                            <span className="font-medium text-ink">
                              Emballage : {ITEM_PACKAGING_SIZE_LABELS[item.packagingSizeSnapshot]}
                              {item.packagingMotifSnapshot
                                ? ` — ${item.packagingMotifSnapshot}`
                                : ''}
                            </span>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-muted">Sans emballage cadeau</p>
                        )}
                      </div>
                    </div>
                    <PriceDisplay amountXaf={item.lineTotalXaf} size="sm" />
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex items-baseline justify-between">
                <span className="text-muted">Sous-total articles</span>
                <PriceDisplay amountXaf={order.subtotalXaf} size="sm" />
              </div>
              {order.packagingFeeXaf > 0 && (
                <div className="flex items-baseline justify-between">
                  <span className="text-muted">Emballages enregistrés</span>
                  <PriceDisplay amountXaf={order.packagingFeeXaf} size="sm" />
                </div>
              )}
              {order.deliveryFeeXaf > 0 && (
                <div className="flex items-baseline justify-between">
                  <span className="text-muted">Livraison enregistrée</span>
                  <PriceDisplay amountXaf={order.deliveryFeeXaf} size="sm" />
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-line pt-2">
                <span className="font-semibold text-ink">Total commande</span>
                <PriceDisplay amountXaf={order.totalXaf} size="lg" />
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Informations</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-muted">Client</dt>
                <dd className="mt-0.5 font-semibold text-ink">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Livraison</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {order.deliveryZoneNameSnapshot}
                </dd>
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
            Contacter sur WhatsApp
          </a>

          <ReceiptPdfGenerator
            token={receiptOrderKey}
            orderNumber={order.orderNumber}
            items={order.items}
            subtotalXaf={order.subtotalXaf}
            deliveryLabel={order.deliveryZoneNameSnapshot}
            initialDeliveryFeeXaf={order.deliveryFeeXaf}
          />
        </aside>
      </div>
    </div>
  );
}
