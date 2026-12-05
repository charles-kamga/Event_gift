import type { OrderStatus, PaymentStatus } from '@/shared/domain/order-state';
import { ORDER_STATUS_META } from '@/shared/domain/order-state';

const TONE_CLASSES: Record<string, string> = {
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  emerald: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  rose: 'bg-rose-50 text-rose-800 ring-rose-200',
  slate: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
  indigo: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
        TONE_CLASSES[meta.tone] ?? TONE_CLASSES.slate
      }`}
    >
      {meta.label}
    </span>
  );
}

const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; tone: 'amber' | 'emerald' | 'rose' | 'slate' }
> = {
  INITIATED: { label: 'Initié', tone: 'amber' },
  PENDING: { label: 'En attente', tone: 'amber' },
  AWAITING_VERIFICATION: { label: 'À vérifier', tone: 'amber' },
  CONFIRMED: { label: 'Confirmé', tone: 'emerald' },
  FAILED: { label: 'Échoué', tone: 'rose' },
  EXPIRED: { label: 'Expiré', tone: 'slate' },
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
        TONE_CLASSES[meta.tone] ?? TONE_CLASSES.slate
      }`}
    >
      {meta.label}
    </span>
  );
}
