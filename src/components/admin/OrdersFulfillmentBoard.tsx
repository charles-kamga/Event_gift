'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  Package,
  Phone,
  Search,
  User,
  XCircle,
  Truck,
  Gift,
  ShieldCheck,
  MoreVertical,
} from 'lucide-react';
import { advanceOrderStatusAction } from '@/modules/admin/admin.actions';
import { formatXAF } from '@/shared/domain/money-xaf';
import {
  getNextAdminTransitions,
  ORDER_STATUS_META,
  type OrderStatus,
} from '@/shared/domain/order-state';
import type { AdminOrderDTO } from '@/shared/types/commerce';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface OrdersFulfillmentBoardProps {
  initialOrders: AdminOrderDTO[];
}

type OrderFilterKey = 'all' | 'awaiting_whatsapp' | 'confirmed' | 'delivered' | 'cancelled';

const TRANSITION_BUTTON_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'En attente sur WhatsApp',
  AWAITING_PAYMENT_VERIFICATION: 'Vérification en cours',
  PAID: 'Confirmer le paiement',
  PAYMENT_FAILED: 'Règlement non abouti',
  IN_PREPARATION: 'Démarrer la préparation',
  GIFT_WRAPPED: 'Valider l\'emballage',
  READY_TO_SHIP: 'Marquer prête pour remise',
  SHIPPED: 'Marquer en cours d\'acheminement',
  DELIVERED: 'Marquer remise / livrée',
  CANCELLED: 'Annuler (remettre en stock)',
};

const STATUS_ICONS: Record<OrderStatus, React.ComponentType<{ className?: string }>> = {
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

function formatDateTimeFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrdersFulfillmentBoard({ initialOrders }: OrdersFulfillmentBoardProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrderDTO[]>(initialOrders);
  const [filter, setFilter] = useState<OrderFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const counts = useMemo(() => {
    let awaitingWhatsapp = 0;
    let confirmed = 0;
    let delivered = 0;
    let cancelled = 0;

    for (const order of orders) {
      if (
        order.status === 'PENDING_PAYMENT' ||
        order.status === 'AWAITING_PAYMENT_VERIFICATION'
      ) {
        awaitingWhatsapp += 1;
      } else if (order.status === 'DELIVERED') {
        delivered += 1;
      } else if (order.status === 'CANCELLED' || order.status === 'PAYMENT_FAILED') {
        cancelled += 1;
      } else {
        confirmed += 1;
      }
    }

    return {
      all: orders.length,
      awaitingWhatsapp,
      confirmed,
      delivered,
      cancelled,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (
        filter === 'awaiting_whatsapp' &&
        order.status !== 'PENDING_PAYMENT' &&
        order.status !== 'AWAITING_PAYMENT_VERIFICATION'
      ) {
        return false;
      }
      if (
        filter === 'confirmed' &&
        !['PAID', 'IN_PREPARATION', 'GIFT_WRAPPED', 'READY_TO_SHIP', 'SHIPPED'].includes(
          order.status
        )
      ) {
        return false;
      }
      if (filter === 'delivered' && order.status !== 'DELIVERED') {
        return false;
      }
      if (
        filter === 'cancelled' &&
        order.status !== 'CANCELLED' &&
        order.status !== 'PAYMENT_FAILED'
      ) {
        return false;
      }

      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        (order.customerPhone?.toLowerCase().includes(q) ?? false) ||
        (order.giftMessage?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [orders, filter, searchQuery]);

  function handleTransition(orderId: string, nextStatus: OrderStatus) {
    setFeedback(null);
    setBusyOrderId(orderId);

    startTransition(async () => {
      try {
        const result = await advanceOrderStatusAction({ orderId, nextStatus });
        if (!result.ok) {
          setFeedback({ type: 'error', text: result.error });
          return;
        }
        setOrders((prev) =>
          prev.map((item) => (item.id === result.data.id ? result.data : item))
        );
        setFeedback({ type: 'success', text: result.message });
        router.refresh();
      } finally {
        setBusyOrderId(null);
      }
    });
  }

  const filterTabs = [
    { key: 'all' as OrderFilterKey, label: `Toutes (${counts.all})` },
    {
      key: 'awaiting_whatsapp' as OrderFilterKey,
      label: `En attente WhatsApp (${counts.awaitingWhatsapp})`,
    },
    { key: 'confirmed' as OrderFilterKey, label: `Confirmées (${counts.confirmed})` },
    { key: 'delivered' as OrderFilterKey, label: `Terminées (${counts.delivered})` },
    { key: 'cancelled' as OrderFilterKey, label: `Annulées (${counts.cancelled})` },
  ] as const;

  return (
    <section id="commandes" className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">
            Trace des commandes WhatsApp
          </h2>
          <p className="text-sm text-ink-muted">
            Retrouvez chaque sélection envoyée vers WhatsApp, confirmez le règlement ou remettez
            les articles en stock en un clic.
          </p>
        </div>

        <div className="relative w-full sm:w-72 search-input-wrapper">
          <Search className="search-icon" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="N° commande, nom ou téléphone…"
            className="search-input"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="tabs-list">
        {filterTabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`tab-trigger ${active ? 'tab-trigger-active' : 'tab-trigger-inactive'}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium animate-fade-in ${
            feedback.type === 'success'
              ? 'border-success-border bg-success-bg text-success'
              : 'border-error-border bg-error-bg text-error'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="empty-state">
          <Package className="empty-state-icon" />
          <h3 className="empty-state-title">Aucune commande ne correspond à ce filtre.</h3>
          <p className="empty-state-description">
            Dès qu'un client clique sur le bouton WhatsApp de la boutique, sa sélection est
            enregistrée ici.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status];
            const nextTransitions = getNextAdminTransitions(
              order.status,
              order.packagingFeeXaf > 0
            );
            const isUpdatingThis = isPending && busyOrderId === order.id;

            const hasClientPhone = Boolean(order.customerPhone);
            const clientWhatsappUrl = hasClientPhone
              ? buildWhatsAppShareUrl(
                  `Bonjour ${order.customerName}, je fais suite à votre commande ${order.orderNumber} (${formatXAF(order.subtotalXaf)}).`,
                  order.customerPhone
                )
              : null;

            const StatusIcon = STATUS_ICONS[order.status] || Package;

            return (
              <article
                key={order.id}
                className="card card-hover overflow-hidden"
              >
                {/* Order Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 bg-surface/50 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-brand-night">
                      {order.orderNumber}
                    </span>
                    <span className="badge gap-1.5">
                      <StatusIcon className="h-3.5 w-3.5" />
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-xs text-ink-muted hidden sm:inline">
                      {formatDateTimeFr(order.createdAt)}
                    </span>
                    <span className="text-lg font-extrabold text-brand-night tabular-nums">
                      {formatXAF(order.subtotalXaf)}
                    </span>
                  </div>
                </div>

                {/* Order Body */}
                <div className="p-5 grid gap-5 lg:grid-cols-12">
                  {/* Items List */}
                  <div className="lg:col-span-7">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-3">
                      Liste des articles ({order.items.length})
                    </h3>
                    <ul className="divide-y divide-border/50 rounded-xl border border-border/50 bg-surface/50">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">
                              {item.productNameSnapshot}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <p className="text-xs text-ink-muted">
                                {item.quantity} × {formatXAF(item.unitPriceXaf)}
                              </p>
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
                          <span className="shrink-0 font-semibold text-ink tabular-nums">
                            {formatXAF(item.lineTotalXaf)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Customer Info & Actions */}
                  <div className="lg:col-span-5">
                    <div className="card p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted mb-3">
                        <User className="h-3.5 w-3.5 text-brand-night" aria-hidden="true" />
                        Client
                      </div>
                      <p className="font-bold text-ink">{order.customerName}</p>
                      {order.customerPhone && (
                        <p className="flex items-center gap-1.5 text-sm text-ink-muted mt-1">
                          <Phone className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                          {order.customerPhone}
                        </p>
                      )}
                      {order.giftMessage && (
                        <div className="mt-3 p-3 rounded-lg bg-surface border border-border/50">
                          <p className="text-xs font-medium text-ink-muted">Note pour le destinataire</p>
                          <p className="mt-1 text-sm text-ink italic">« {order.giftMessage} »</p>
                        </div>
                      )}

                      {hasClientPhone && clientWhatsappUrl ? (
                        <a
                          href={clientWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 btn btn-whatsapp btn-sm w-full gap-2 justify-center"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Joindre le client sur WhatsApp
                        </a>
                      ) : (
                        <p className="mt-4 text-xs text-ink-muted text-center">
                          Numéro client non enregistré — réponse dans la conversation WhatsApp.
                        </p>
                      )}
                    </div>

                    {/* Status Actions */}
                    {nextTransitions.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-xs text-ink-muted">{statusMeta.description}</p>
                        <div className="flex flex-wrap gap-2">
                          {nextTransitions.map((nextStatus) => {
                            const isCancel = nextStatus === 'CANCELLED';
                            const isConfirmPaid = nextStatus === 'PAID';
                            return (
                              <button
                                key={nextStatus}
                                type="button"
                                disabled={isUpdatingThis}
                                onClick={() => handleTransition(order.id, nextStatus)}
                                className={`btn btn-sm gap-1.5 ${
                                  isCancel
                                    ? 'btn-ghost text-error hover:bg-error-bg border-error-border'
                                    : isConfirmPaid
                                      ? 'btn-success'
                                      : 'btn-primary'
                                }`}
                              >
                                {isUpdatingThis ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : isCancel ? (
                                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : isConfirmPaid ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                <span className="hidden sm:inline">
                                  {TRANSITION_BUTTON_LABELS[nextStatus]}
                                </span>
                                <span className="sm:hidden">
                                  {isCancel ? 'Annuler' : isConfirmPaid ? 'Valider' : 'Suivant'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}