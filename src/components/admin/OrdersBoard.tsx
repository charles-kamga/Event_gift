'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  Loader2,
  MessageCircle,
  Package,
  Receipt,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { PriceDisplay } from '@/components/storefront/PriceDisplay';
import {
  advanceOrderStatusAction,
  verifyDirectPaymentAction,
} from '@/modules/admin/admin.actions';
import {
  getNextAdminTransitions,
  PAYMENT_OPERATOR_LABELS,
  type OrderStatus,
} from '@/shared/domain/order-state';
import { normalizeSearchText } from '@/shared/domain/product-search';
import type { AdminOrderDTO } from '@/shared/types/commerce';
import { PaymentBadge, StatusBadge } from './StatusBadge';

interface OrdersBoardProps {
  orders: AdminOrderDTO[];
}

type FilterKey = 'verify' | 'prepare' | 'shipped' | 'closed' | 'all';

const FILTERS: { key: FilterKey; label: string; statuses: OrderStatus[] }[] = [
  {
    key: 'verify',
    label: 'À valider',
    statuses: ['PENDING_PAYMENT', 'AWAITING_PAYMENT_VERIFICATION'],
  },
  {
    key: 'prepare',
    label: 'À préparer',
    statuses: ['PAID', 'IN_PREPARATION', 'GIFT_WRAPPED', 'READY_TO_SHIP'],
  },
  { key: 'shipped', label: 'Expédiées / Livrées', statuses: ['SHIPPED', 'DELIVERED'] },
  { key: 'closed', label: 'Annulées', statuses: ['CANCELLED', 'PAYMENT_FAILED'] },
  { key: 'all', label: 'Toutes', statuses: [] },
];

const TRANSITION_LABELS: Partial<Record<OrderStatus, string>> = {
  PAID: 'Confirmer le règlement',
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
  const [filter, setFilter] = useState<FilterKey>(() => {
    const hasPending = orders.some(
      (o) =>
        o.status === 'PENDING_PAYMENT' || o.status === 'AWAITING_PAYMENT_VERIFICATION'
    );
    return hasPending ? 'verify' : 'all';
  });
  const [search, setSearch] = useState('');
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
    let list =
      filter === 'all' || !active
        ? orders
        : orders.filter((order) => active.statuses.includes(order.status));

    const query = normalizeSearchText(search);
    if (query) {
      list = list.filter((order) => {
        const hay = normalizeSearchText(
          `${order.orderNumber} ${order.customerName} ${order.customerPhone ?? ''}`
        );
        return hay.includes(query);
      });
    }

    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [orders, filter, search]);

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
    <div className="space-y-4 sm:space-y-5">
      {/* Recherche + filtres sur 1 ligne mobile */}
      <div className="space-y-3">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="N° commande, nom client, téléphone…"
            className="field pl-10 pr-10"
            aria-label="Rechercher une commande"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-warm hover:text-ink"
              aria-label="Effacer la recherche"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Filtrer par étape de commande"
        >
          {FILTERS.map((item) => {
            const active = filter === item.key;
            const count = counts.get(item.key) ?? 0;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.key)}
                className={`filter-pill ${
                  active ? 'filter-pill-active' : 'filter-pill-inactive'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-surface-warm text-ink'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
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
            className="text-xs font-semibold underline-offset-2 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="card flex flex-col items-center gap-2.5 p-10 text-center sm:p-12">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-warm text-night">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="text-base font-bold text-ink">Aucune commande dans cette vue</p>
          <p className="max-w-sm text-xs text-muted sm:text-sm">
            {orders.length > 0 && filter !== 'all'
              ? 'Consultez l’onglet « Toutes » pour voir l’historique complet.'
              : 'Les commandes transmises par les clients depuis le site apparaîtront ici.'}
          </p>
          {orders.length > 0 && filter !== 'all' && (
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="btn btn-outline btn-sm mt-2"
            >
              Afficher toutes les commandes ({orders.length})
            </button>
          )}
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
  const [confirmDestructive, setConfirmDestructive] = useState<'REJECT' | 'CANCELLED' | null>(
    null
  );

  const payment = order.latestPayment;
  const isAwaitingVerification =
    order.status === 'PENDING_PAYMENT' || order.status === 'AWAITING_PAYMENT_VERIFICATION';
  const hasDirectDepositPayment = isAwaitingVerification && Boolean(payment);

  const hasGiftPackaging = order.packagingFeeXaf > 0 || Boolean(order.giftMessage);

  // Ne filtre PAID/CANCELLED que lorsqu'un objet `payment` exige `verifyDirectPaymentAction`.
  // Pour une commande WhatsApp (`payment === null`), `PAID` et `CANCELLED` restent accessibles !
  const transitions = getNextAdminTransitions(order.status, hasGiftPackaging).filter(
    (status) => !(hasDirectDepositPayment && (status === 'PAID' || status === 'CANCELLED'))
  );

  const primaryTransitions = transitions.filter((status) => status !== 'CANCELLED');
  const canCancel = transitions.includes('CANCELLED');
  const whatsappPhone = order.customerPhone?.replace(/\D/g, '');

  const hasAnyAction =
    hasDirectDepositPayment || primaryTransitions.length > 0 || canCancel || Boolean(whatsappPhone);

  return (
    <li className="card overflow-hidden">
      {/* En-tête commande */}
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-night sm:text-xl">{order.orderNumber}</h2>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="font-semibold text-ink">{order.customerName}</span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-medium text-muted">Montant</p>
          <PriceDisplay amountXaf={order.totalXaf} size="lg" />
        </div>
      </div>

      {/* Corps en 3 blocs empilés proprement sur mobile */}
      <div className="grid gap-px border-y border-line bg-line md:grid-cols-3">
        <div className="bg-paper p-4 sm:p-5">
          <p className="text-xs font-bold text-ink">Articles ({order.items.length})</p>
          <ul className="mt-2 space-y-1.5">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-2 text-xs sm:text-sm">
                <span className="flex items-start gap-1.5 text-ink">
                  <Package
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-night/50"
                    aria-hidden="true"
                  />
                  <span>
                    {item.productNameSnapshot}{' '}
                    <span className="font-semibold text-muted">×{item.quantity}</span>
                  </span>
                </span>
                <PriceDisplay amountXaf={item.lineTotalXaf} size="sm" className="text-xs" />
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-paper p-4 sm:p-5">
          <p className="text-xs font-bold text-ink">Logistique &amp; note</p>
          <dl className="mt-2 space-y-1 text-xs sm:text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Emballage</dt>
              <dd className="text-right font-medium text-ink">
                {order.packagingNameSnapshot || 'À convenir'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Livraison</dt>
              <dd className="text-right font-medium text-ink">
                {order.deliveryZoneNameSnapshot}
              </dd>
            </div>
            {order.giftMessage && (
              <div className="pt-1">
                <dt className="text-muted">Note client</dt>
                <dd className="mt-0.5 rounded-lg bg-surface px-2.5 py-1.5 text-xs text-ink">
                  {order.giftMessage}
                </dd>
              </div>
            )}
            {order.hasFragileItems && (
              <p className="pt-1 text-xs font-semibold text-warning">
                Contient un article fragile (Yaoundé uniquement)
              </p>
            )}
          </dl>
        </div>

        <div className="bg-paper p-4 sm:p-5">
          <p className="text-xs font-bold text-ink">Règlement</p>
          {payment ? (
            <div className="mt-2 space-y-1.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">
                  {PAYMENT_OPERATOR_LABELS[payment.operator]}
                </span>
                <PaymentBadge status={payment.status} />
              </div>
              <p className="text-ink">
                Payeur : <span className="font-semibold">{payment.payerPhone}</span>
              </p>
              {payment.smsReference && (
                <p className="text-ink">
                  Réf. SMS : <span className="font-semibold">{payment.smsReference}</span>
                </p>
              )}
              {payment.hasReceiptImage && (
                <a
                  href={`/api/admin/receipts/${payment.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-night underline-offset-2 hover:underline"
                >
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  Ouvrir la preuve de dépôt
                </a>
              )}
            </div>
          ) : (
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Commande initiée via WhatsApp — confirmez le règlement ci-dessous dès réception du
              dépôt Mobile Money.
            </p>
          )}
        </div>
      </div>

      {/* Détails complémentaires repliables */}
      <div className="px-4 py-3 sm:px-6">
        <details className="group">
          <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-muted hover:text-night">
            <ChevronDown
              className="h-4 w-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
            Coordonnées &amp; adresse
          </summary>
          <div className="mt-2 grid gap-2 pb-1 text-xs text-ink sm:grid-cols-2">
            <p>
              <span className="text-muted">Adresse / Note : </span>
              {order.deliveryAddress}
            </p>
            {order.customerPhone && (
              <p>
                <span className="text-muted">Téléphone : </span>
                {order.customerPhone}
              </p>
            )}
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
          </div>
        </details>
      </div>

      {/* Barre d'actions claire (cibles ≥ 44px + confirmation 2 temps sur refus/annulation) */}
      {hasAnyAction && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line bg-surface px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {hasDirectDepositPayment && (
              <button
                type="button"
                disabled={pending}
                onClick={() => void onVerify('APPROVE')}
                className="btn btn-primary btn-md"
              >
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                Valider le reçu
              </button>
            )}

            {primaryTransitions.map((status, idx) => (
              <button
                key={status}
                type="button"
                disabled={pending}
                onClick={() => void onAdvance(status)}
                className={`btn btn-md ${idx === 0 ? 'btn-primary' : 'btn-outline'}`}
              >
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  idx === 0 && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                {TRANSITION_LABELS[status] ?? status}
              </button>
            ))}

            <Link
              href={`/admin/commandes/${order.id}`}
              className="btn btn-outline btn-md"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Fiche &amp; Reçu PDF
            </Link>

            {whatsappPhone && (
              <a
                href={`https://wa.me/${whatsappPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-md"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp client
              </a>
            )}
          </div>

          {/* Actions destructrices protégées contre les faux clics sur mobile */}
          {(hasDirectDepositPayment || canCancel) && (
            <div className="flex items-center gap-2">
              {confirmDestructive ? (
                <div className="flex items-center gap-1.5 rounded-full border border-error/30 bg-error-soft px-3 py-1">
                  <span className="text-xs font-semibold text-error">Confirmer ?</span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      const mode = confirmDestructive;
                      setConfirmDestructive(null);
                      if (mode === 'REJECT') {
                        void onVerify('REJECT');
                      } else {
                        void onAdvance('CANCELLED');
                      }
                    }}
                    className="rounded-full bg-error px-2.5 py-1 text-xs font-bold text-white"
                  >
                    Oui
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDestructive(null)}
                    className="rounded-full px-2 py-1 text-xs font-semibold text-ink"
                  >
                    Non
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    setConfirmDestructive(hasDirectDepositPayment ? 'REJECT' : 'CANCELLED')
                  }
                  className="btn btn-ghost btn-sm text-error hover:bg-error-soft"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  {hasDirectDepositPayment ? 'Refuser' : 'Annuler'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
