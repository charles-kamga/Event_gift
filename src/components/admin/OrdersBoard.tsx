'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Loader2,
  MessageCircle,
  Package,
  Receipt,
  XCircle,
} from 'lucide-react';
import {
  advanceOrderStatusAction,
  verifyDirectPaymentAction,
} from '@/modules/admin/admin.actions';
import { formatXAF } from '@/shared/domain/money-xaf';
import {
  getNextAdminTransitions,
  PAYMENT_OPERATOR_LABELS,
  type OrderStatus,
} from '@/shared/domain/order-state';
import type { AdminOrderDTO } from '@/shared/types/commerce';
import { PaymentBadge, StatusBadge } from './StatusBadge';

interface OrdersBoardProps {
  orders: AdminOrderDTO[];
}

type FilterKey = 'verify' | 'prepare' | 'shipped' | 'closed' | 'all';

const FILTERS: { key: FilterKey; label: string; statuses: OrderStatus[] }[] = [
  {
    key: 'verify',
    label: 'À vérifier',
    statuses: ['PENDING_PAYMENT', 'AWAITING_PAYMENT_VERIFICATION'],
  },
  {
    key: 'prepare',
    label: 'À préparer',
    statuses: ['PAID', 'IN_PREPARATION', 'GIFT_WRAPPED', 'READY_TO_SHIP'],
  },
  { key: 'shipped', label: 'Expédiées', statuses: ['SHIPPED', 'DELIVERED'] },
  { key: 'closed', label: 'Annulées', statuses: ['CANCELLED', 'PAYMENT_FAILED'] },
  { key: 'all', label: 'Toutes', statuses: [] },
];

const TRANSITION_LABELS: Partial<Record<OrderStatus, string>> = {
  PAID: 'Confirmer le paiement',
  CANCELLED: 'Annuler la commande',
  IN_PREPARATION: 'Passer en préparation',
  GIFT_WRAPPED: 'Emballage réalisé',
  READY_TO_SHIP: 'Prête pour remise',
  SHIPPED: 'Marquer expédiée',
  DELIVERED: 'Marquer livrée',
};

interface Feedback {
  type: 'success' | 'error';
  message: string;
}

export function OrdersBoard({ orders }: OrdersBoardProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>('verify');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const counts = useMemo(() => {
    const map = new Map<FilterKey, number>();
    for (const item of FILTERS) {
      map.set(
        item.key,
        item.key === 'all'
          ? orders.length
          : orders.filter((order) => item.statuses.includes(order.status)).length
      );
    }
    return map;
  }, [orders]);

  const visible = useMemo(() => {
    const active = FILTERS.find((item) => item.key === filter);
    const list =
      filter === 'all' || !active
        ? orders
        : orders.filter((order) => active.statuses.includes(order.status));

    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [orders, filter]);

  async function runAction(
    orderId: string,
    action: () => Promise<{ ok: true; message: string } | { ok: false; error: string }>
  ) {
    setPendingId(orderId);
    setFeedback(null);
    const result = await action();
    if (result.ok) {
      setFeedback({ type: 'success', message: result.message });
      router.refresh();
    } else {
      setFeedback({ type: 'error', message: result.error });
    }
    setPendingId(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-night text-white'
                  : 'border border-line bg-paper text-muted hover:border-night hover:text-night'
              }`}
            >
              {item.label}
              <span
                className={`rounded-full px-1.5 text-[11px] font-bold ${
                  active ? 'bg-white/15 text-white' : 'bg-night/5 text-night'
                }`}
              >
                {counts.get(item.key) ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="flex-1">{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold uppercase tracking-wide opacity-60 hover:opacity-100"
          >
            Fermer
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-night/5 text-night">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="font-serif text-xl font-semibold text-ink">
            Aucune commande dans cette vue
          </p>
          <p className="max-w-sm text-sm text-muted">
            Les nouvelles commandes transmises depuis le site apparaîtront ici.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {visible.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              pending={pendingId === order.id}
              onVerify={(decision) =>
                runAction(order.id, () =>
                  verifyDirectPaymentAction({ orderId: order.id, decision })
                )
              }
              onAdvance={(nextStatus) =>
                runAction(order.id, () =>
                  advanceOrderStatusAction({ orderId: order.id, nextStatus })
                )
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderCard({
  order,
  pending,
  onVerify,
  onAdvance,
}: {
  order: AdminOrderDTO;
  pending: boolean;
  onVerify: (decision: 'APPROVE' | 'REJECT') => Promise<void>;
  onAdvance: (nextStatus: OrderStatus) => Promise<void>;
}) {
  const payment = order.latestPayment;
  const isAwaitingVerification =
    order.status === 'PENDING_PAYMENT' || order.status === 'AWAITING_PAYMENT_VERIFICATION';
  const hasGiftPackaging = order.packagingFeeXaf > 0 || Boolean(order.giftMessage);
  const transitions = getNextAdminTransitions(order.status, hasGiftPackaging).filter(
    (status) => !(isAwaitingVerification && (status === 'PAID' || status === 'CANCELLED'))
  );
  const whatsappPhone = order.customerPhone?.replace(/\D/g, '');

  return (
    <li className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif text-xl font-semibold text-night">
              {order.orderNumber}
            </h2>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <span className="font-medium text-ink">{order.customerName}</span>
            {whatsappPhone && (
              <a
                href={`https://wa.me/${whatsappPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {order.customerPhone}
              </a>
            )}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-muted">Total articles</p>
          <p className="font-serif text-2xl font-semibold text-night tabular-nums">
            {formatXAF(order.totalXaf)}
          </p>
        </div>
      </div>

      <div className="grid gap-px border-y border-line bg-line sm:grid-cols-3">
        <div className="bg-paper p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Articles
          </p>
          <ul className="mt-2 space-y-1.5">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start gap-2 text-sm text-ink">
                <Package className="mt-0.5 h-3.5 w-3.5 shrink-0 text-night/40" aria-hidden="true" />
                <span className="flex-1">
                  {item.productNameSnapshot}
                  <span className="text-muted"> × {item.quantity}</span>
                </span>
                <span className="shrink-0 font-medium tabular-nums">
                  {formatXAF(item.lineTotalXaf)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-paper p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Emballage &amp; livraison
          </p>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Emballage</dt>
              <dd className="text-right font-medium text-ink">
                {order.packagingNameSnapshot || 'Aucun'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Zone</dt>
              <dd className="text-right font-medium text-ink">
                {order.deliveryZoneNameSnapshot}
              </dd>
            </div>
            {order.giftMessage && (
              <div>
                <dt className="text-muted">Message</dt>
                <dd className="mt-0.5 italic text-ink">« {order.giftMessage} »</dd>
              </div>
            )}
            {order.hasFragileItems && (
              <p className="text-[11px] font-medium text-amber-700">
                Contient un article fragile
              </p>
            )}
          </dl>
        </div>

        <div className="bg-paper p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Règlement
          </p>
          {payment ? (
            <div className="mt-2 space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">
                  {PAYMENT_OPERATOR_LABELS[payment.operator]}
                </span>
                <PaymentBadge status={payment.status} />
              </div>
              <p className="text-ink">
                Payeur : <span className="font-medium">{payment.payerPhone}</span>
              </p>
              {payment.smsReference && (
                <p className="text-ink">
                  Réf. SMS : <span className="font-medium">{payment.smsReference}</span>
                </p>
              )}
              {payment.hasReceiptImage && (
                <a
                  href={`/api/admin/receipts/${payment.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-night hover:underline"
                >
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  Voir le reçu
                </a>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">Aucun règlement enregistré.</p>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted hover:text-night">
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
            Détails de livraison
          </summary>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <p>
              <span className="text-muted">Adresse : </span>
              {order.deliveryAddress}
            </p>
            {order.customerEmail && (
              <p>
                <span className="text-muted">E-mail : </span>
                {order.customerEmail}
              </p>
            )}
            {order.recipientName && (
              <p>
                <span className="text-muted">Destinataire : </span>
                {order.recipientName}
              </p>
            )}
            <p>
              <span className="text-muted">Sous-total : </span>
              {formatXAF(order.subtotalXaf)}
            </p>
          </div>
        </details>
      </div>

      {(isAwaitingVerification && payment) || transitions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-surface/60 px-5 py-4 sm:px-6">
          {isAwaitingVerification && payment && (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => void onVerify('APPROVE')}
                className="btn btn-primary btn-sm"
              >
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                Valider le règlement
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => void onVerify('REJECT')}
                className="btn btn-outline btn-sm text-rose-600 hover:border-rose-300"
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Refuser
              </button>
            </>
          )}

          {transitions.map((status) => (
            <button
              key={status}
              type="button"
              disabled={pending}
              onClick={() => void onAdvance(status)}
              className={`btn btn-sm ${
                status === 'CANCELLED'
                  ? 'btn-outline text-rose-600 hover:border-rose-300'
                  : 'btn-outline'
              }`}
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {TRANSITION_LABELS[status] ?? ORDER_STATUS_LABEL(status)}
            </button>
          ))}
        </div>
      ) : null}
    </li>
  );
}

function ORDER_STATUS_LABEL(status: OrderStatus): string {
  return status.replaceAll('_', ' ').toLowerCase();
}
