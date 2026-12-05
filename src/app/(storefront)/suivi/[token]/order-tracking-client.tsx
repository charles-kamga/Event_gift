'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  XCircle,
  Truck,
  Gift,
  Package,
  ShieldCheck,
  MapPin,
  User,
  Phone,
  ArrowRight,
  ChevronRight,
  ShoppingBag,
} from 'lucide-react';
import { formatXAF } from '@/shared/domain/money-xaf';
import {
  isOrderPaidOrFulfilling,
  ORDER_STATUS_META,
} from '@/shared/domain/order-state';
import type { PublicOrderDTO, StoreSettingsDTO } from '@/shared/types/commerce';
import {
  buildWhatsAppCheckoutMessage,
  buildWhatsAppShareUrl,
} from '@/shared/whatsapp/links';

interface OrderTrackingClientProps {
  initialOrder: PublicOrderDTO;
  trackingToken: string;
  storeSettings: StoreSettingsDTO;
  appBaseUrl: string;
}

const TONE_CLASSES: Record<
  'amber' | 'emerald' | 'rose' | 'slate' | 'indigo',
  string
> = {
  amber: 'badge-warning',
  emerald: 'badge-success',
  rose: 'badge-error',
  slate: 'badge-neutral',
  indigo: 'badge-primary',
};

const STATUS_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  PENDING_PAYMENT: Clock,
  AWAITING_PAYMENT_VERIFICATION: Clock,
  PAID: CheckCircle2,
  PAYMENT_FAILED: XCircle,
  IN_PREPARATION: Package,
  GIFT_WRAPPED: Gift,
  READY_TO_SHIP: Truck,
  SHIPPED: Truck,
  DELIVERED: CheckCircle2,
  CANCELLED: XCircle,
};

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: 'En attente sur WhatsApp',
  AWAITING_PAYMENT_VERIFICATION: 'Vérification en cours',
  PAID: 'Paiement confirmé',
  PAYMENT_FAILED: 'Règlement non abouti',
  IN_PREPARATION: 'En préparation',
  GIFT_WRAPPED: 'Emballage cadeau terminé',
  READY_TO_SHIP: 'Prêt pour l\'expédition',
  SHIPPED: 'En cours d\'acheminement',
  DELIVERED: 'Livré / Remis',
  CANCELLED: 'Annulée',
};

const STATUS_DESCRIPTIONS: Record<string, string> = {
  PENDING_PAYMENT: 'Votre sélection a été envoyée sur WhatsApp. Finalisez le règlement avec l\'équipe.',
  AWAITING_PAYMENT_VERIFICATION: 'Votre reçu a été reçu. Notre équipe vérifie le paiement.',
  PAID: 'Paiement validé. Votre commande est en cours de traitement.',
  PAYMENT_FAILED: 'Le règlement n\'a pas abouti. Contactez-nous pour réessayer.',
  IN_PREPARATION: 'Nous préparons vos articles avec soin.',
  GIFT_WRAPPED: 'Vos articles sont emballés avec la carte de vœux. Prêt pour l\'expédition.',
  READY_TO_SHIP: 'Colis prêt. En attente de remise au transporteur.',
  SHIPPED: 'Votre colis est en route vers vous.',
  DELIVERED: 'Commande livrée avec succès. Merci pour votre confiance !',
  CANCELLED: 'Commande annulée. Les articles ont été remis en stock.',
};

export function OrderTrackingClient({
  initialOrder,
  trackingToken,
  storeSettings,
  appBaseUrl,
}: OrderTrackingClientProps) {
  const [order, setOrder] = useState<PublicOrderDTO>(initialOrder);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrder = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/orders/${trackingToken}`, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { order?: PublicOrderDTO };
        if (data.order) {
          setOrder(data.order);
        }
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setRefreshing(false);
    }
  }, [trackingToken]);

  const statusMeta = ORDER_STATUS_META[order.status];
  const isPaid = isOrderPaidOrFulfilling(order.status);
  const trackingUrl = `${appBaseUrl}/suivi/${trackingToken}`;

  const doctorWhatsAppUrl = useMemo(() => {
    const message = buildWhatsAppCheckoutMessage({
      orderNumber: order.orderNumber,
      items: order.items.map((item) => ({
        name: item.productNameSnapshot,
        quantity: item.quantity,
        unitPriceXaf: item.unitPriceXaf,
        lineTotalXaf: item.lineTotalXaf,
      })),
      totalXaf: order.subtotalXaf,
      customerName: order.customerName,
      customerNote: order.giftMessage,
      trackingUrl,
    });
    return buildWhatsAppShareUrl(message, storeSettings.whatsappPhone);
  }, [order, storeSettings.storeName, storeSettings.whatsappPhone, trackingUrl]);

  const StatusIcon = STATUS_ICONS[order.status] || Package;
  const currentStatusIndex = Object.keys(ORDER_STATUS_META).findIndex(
    (key) => key === order.status
  );

  const allStatuses = Object.keys(ORDER_STATUS_META) as Array<keyof typeof ORDER_STATUS_META>;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Order Header */}
      <div className="card card-elevated p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-night">
              Récapitulatif de commande · {storeSettings.storeName}
            </p>
            <h1 className="text-display-sm font-extrabold tracking-tight text-ink">
              Commande {order.orderNumber}
            </h1>
            <p className="text-body-lg text-ink-muted">{STATUS_DESCRIPTIONS[order.status] || statusMeta.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className={`${TONE_CLASSES[statusMeta.tone]} px-4 py-2 gap-2`}>
              {(order.status === 'PENDING_PAYMENT' ||
                order.status === 'AWAITING_PAYMENT_VERIFICATION') && (
                <Clock className="h-4 w-4" />
              )}
              {isPaid && <CheckCircle2 className="h-4 w-4" />}
              {(order.status === 'PAYMENT_FAILED' || order.status === 'CANCELLED') && (
                <XCircle className="h-4 w-4" />
              )}
              {STATUS_LABELS[order.status] || statusMeta.label}
            </span>

            <button
              type="button"
              onClick={() => void fetchOrder()}
              disabled={refreshing}
              className="btn btn-secondary btn-sm gap-1.5"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
          </div>
        </div>

        {/* Primary WhatsApp Action */}
        <div className="mt-6 border-t border-border/50 pt-5">
          <a
            href={doctorWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-lg w-full gap-2 justify-center"
          >
            <MessageCircle className="h-5 w-5" />
            {isPaid
              ? 'Écrire à l\'équipe Event Gift sur WhatsApp'
              : 'Finaliser le règlement sur le WhatsApp de la boutique'}
            <ExternalLink className="h-4 w-4 opacity-90" />
          </a>
        </div>
      </div>

      {/* Progress Timeline */}
      <div className="card p-6">
        <h2 className="text-lg font-bold text-ink mb-5 flex items-center gap-2">
          <Package className="h-5 w-5 text-brand-night" />
          Suivi de la commande
        </h2>

        <div className="progress-steps">
          {allStatuses.map((statusKey, index) => {
            const isCompleted = index < currentStatusIndex;
            const isCurrent = index === currentStatusIndex;
            const isFuture = index > currentStatusIndex;
            const meta = ORDER_STATUS_META[statusKey];

            return (
              <div key={statusKey} className="progress-step flex-1">
                <div
                  className={`progress-step-circle ${
                    isCompleted ? 'completed' : isCurrent ? 'active' : ''
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <StatusIcon className="h-3.5 w-3.5" />
                  )}
                </div>
                <span className={`progress-step-label ${isCompleted || isCurrent ? 'font-semibold text-ink' : ''}`}>
                  {meta.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Order Details Grid */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Items & Totals */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items List */}
          <div className="card p-6">
            <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <Package className="h-5 w-5 text-brand-night" />
              Liste des articles sélectionnés
            </h2>

            <ul className="divide-y divide-border/50" role="list">
              {order.items.map((item) => (
                <li key={item.id} className="py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{item.productNameSnapshot}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-ink-muted">
                      <span>{item.quantity} × {formatXAF(item.unitPriceXaf)}</span>
                      <span className={`badge ${
                        item.sizeTierSnapshot === 'SMALL' ? 'tier-small' :
                        item.sizeTierSnapshot === 'MEDIUM' ? 'tier-medium' : 'tier-large'
                      } text-micro`}>
                        {item.sizeTierSnapshot}
                      </span>
                      {item.isFragileSnapshot && (
                        <span className="badge badge-error text-micro">Fragile</span>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 font-bold text-ink tabular-nums text-lg">
                    {formatXAF(item.lineTotalXaf)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Totals */}
            <div className="mt-5 space-y-3 border-t border-border/50 pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-body font-semibold text-ink">Total des articles</span>
                <span className="text-2xl font-extrabold text-brand-night tabular-nums">
                  {formatXAF(order.subtotalXaf)}
                </span>
              </div>

              {order.packagingFeeXaf > 0 && (
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-ink-muted flex items-center gap-1">
                    <Gift className="h-4 w-4" />
                    Emballage ({order.packagingNameSnapshot})
                  </span>
                  <span className="font-semibold text-ink tabular-nums">
                    {formatXAF(order.packagingFeeXaf)}
                  </span>
                </div>
              )}

              <div className="flex items-baseline justify-between text-sm">
                <span className="text-ink-muted flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  Livraison ({order.deliveryZoneNameSnapshot})
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatXAF(order.deliveryFeeXaf)}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-border/50 pt-3">
                <span className="text-lg font-bold text-ink">Total à payer</span>
                <span className="text-3xl font-extrabold text-brand-night tabular-nums">
                  {formatXAF(order.totalXaf)}
                </span>
              </div>

              <p className="text-xs text-ink-muted text-center">
                Paiement par Orange Money / MTN MoMo sur WhatsApp
              </p>
            </div>
          </div>

          {/* Gift Message */}
          {order.giftMessage && (
            <div className="card p-6 border-brand-gold/30 bg-brand-gold-light/30">
              <div className="flex items-start gap-3">
                <Gift className="mt-0.5 h-5 w-5 text-brand-gold shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-brand-gold-hover">Message pour le destinataire</p>
                  <p className="mt-1 text-body text-ink-muted italic">« {order.giftMessage} »</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Customer Info Sidebar */}
        <aside className="space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-brand-night" />
              Vos coordonnées
            </h2>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-xs font-medium text-ink-muted">Client</dt>
                <dd className="font-semibold text-ink">{order.customerName}</dd>
              </div>
              {order.customerPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-ink-muted" />
                  <dd className="text-ink">{order.customerPhone}</dd>
                </div>
              )}
              {order.recipientName && (
                <div className="pt-3 border-t border-border/50">
                  <dt className="text-xs font-medium text-ink-muted">Destinataire</dt>
                  <dd className="font-semibold text-ink">{order.recipientName}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Delivery Info */}
          <div className="card p-6">
            <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-brand-night" />
              Livraison
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-brand-night" />
                <span className="text-ink-muted">{order.deliveryZoneNameSnapshot}</span>
              </div>
              <dd className="text-ink-muted ml-6">{order.deliveryAddress}</dd>
              {order.hasFragileItems && (
                <div className="badge badge-error text-xs">
                  <Truck className="h-3 w-3" />
                  Articles fragiles — Livraison Yaoundé uniquement
                </div>
              )}
            </dl>
          </div>

          {/* Invoice Link (if paid) */}
          {order.invoice && (
            <Link
              href={`/api/invoices/${trackingToken}/pdf`}
              className="card p-6 flex items-center gap-3 hover:border-brand-gold/40 transition-colors group"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ShieldCheck className="h-6 w-6 text-brand-night group-hover:text-brand-gold transition-colors" />
              <div>
                <p className="font-semibold text-ink">Facture PDF disponible</p>
                <p className="text-xs text-ink-muted">Numéro {order.invoice.invoiceNumber}</p>
              </div>
              <ArrowRight className="ml-auto h-4 w-4 text-ink-muted group-hover:text-brand-night transition-colors" />
            </Link>
          )}

          <Link
            href="/catalogue"
            className="btn btn-secondary w-full justify-center gap-2"
          >
            <ShoppingBag className="h-4 w-4" />
            Retour au catalogue
          </Link>
        </aside>
      </div>
    </div>
  );
}