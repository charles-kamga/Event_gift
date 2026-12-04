/**
 * Machine a etats stricte des commandes (DIAG-08, RG-07).
 * Une commande ne peut jamais entrer en preparation ou expedition sans paiement confirme (PAID).
 */

export const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'AWAITING_PAYMENT_VERIFICATION',
  'PAID',
  'PAYMENT_FAILED',
  'CANCELLED',
  'IN_PREPARATION',
  'GIFT_WRAPPED',
  'READY_TO_SHIP',
  'SHIPPED',
  'DELIVERED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_OPERATORS = ['ORANGE_MONEY', 'MTN_MOMO'] as const;
export type PaymentOperator = (typeof PAYMENT_OPERATORS)[number];

export const PAYMENT_STATUSES = [
  'INITIATED',
  'PENDING',
  'AWAITING_VERIFICATION',
  'CONFIRMED',
  'FAILED',
  'EXPIRED',
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: ['AWAITING_PAYMENT_VERIFICATION', 'PAID', 'PAYMENT_FAILED', 'CANCELLED'],
  AWAITING_PAYMENT_VERIFICATION: ['PAID', 'PAYMENT_FAILED', 'CANCELLED'],
  PAYMENT_FAILED: ['PENDING_PAYMENT', 'AWAITING_PAYMENT_VERIFICATION', 'CANCELLED'],
  PAID: ['IN_PREPARATION'],
  IN_PREPARATION: ['GIFT_WRAPPED', 'READY_TO_SHIP'],
  GIFT_WRAPPED: ['READY_TO_SHIP'],
  READY_TO_SHIP: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; tone: 'amber' | 'emerald' | 'rose' | 'slate' | 'indigo' }
> = {
  PENDING_PAYMENT: {
    label: 'En attente sur WhatsApp',
    description:
      'Sélection transmise sur WhatsApp. Le règlement se finalise directement avec l’équipe Event Gift.',
    tone: 'amber',
  },
  AWAITING_PAYMENT_VERIFICATION: {
    label: 'Vérification en cours',
    description: 'L’équipe Event Gift vérifie le règlement de votre commande.',
    tone: 'amber',
  },
  PAID: {
    label: 'Règlement confirmé',
    description: 'Règlement validé. Commande prête à être préparée.',
    tone: 'emerald',
  },
  PAYMENT_FAILED: {
    label: 'Règlement non abouti',
    description: 'Le règlement n’a pas été finalisé. Les articles ont été remis en stock.',
    tone: 'rose',
  },
  CANCELLED: {
    label: 'Annulée',
    description: 'Commande annulée définitivement et articles remis en stock.',
    tone: 'slate',
  },
  IN_PREPARATION: {
    label: 'En préparation',
    description: 'L’équipe Event Gift prépare vos articles avec soin.',
    tone: 'indigo',
  },
  GIFT_WRAPPED: {
    label: 'Emballage réalisé',
    description: 'Commande préparée avec soin.',
    tone: 'indigo',
  },
  READY_TO_SHIP: {
    label: 'Prête pour remise',
    description: 'Commande prête pour le retrait ou l’expédition convenue sur WhatsApp.',
    tone: 'indigo',
  },
  SHIPPED: {
    label: 'En cours d’acheminement',
    description: 'Votre commande est en route ou disponible au retrait.',
    tone: 'emerald',
  },
  DELIVERED: {
    label: 'Remise / Livrée',
    description: 'Commande remise au client. Merci pour votre confiance !',
    tone: 'emerald',
  },
};

export const PAYMENT_OPERATOR_LABELS: Record<PaymentOperator, string> = {
  ORANGE_MONEY: 'Orange Money',
  MTN_MOMO: 'MTN Mobile Money',
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export function assertValidOrderTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransitionOrderStatus(from, to)) {
    throw new Error(
      `Transition de statut interdite (RG-07) : impossible de passer de ${from} vers ${to}.`
    );
  }
}

export function isOrderPaidOrFulfilling(status: OrderStatus): boolean {
  return (
    status === 'PAID' ||
    status === 'IN_PREPARATION' ||
    status === 'GIFT_WRAPPED' ||
    status === 'READY_TO_SHIP' ||
    status === 'SHIPPED' ||
    status === 'DELIVERED'
  );
}

/** Transitions manuelles autorisees dans le back-office administrateur */
export function getNextAdminTransitions(
  status: OrderStatus,
  hasGiftPackaging = false
): OrderStatus[] {
  switch (status) {
    case 'PENDING_PAYMENT':
    case 'AWAITING_PAYMENT_VERIFICATION':
      return ['PAID', 'CANCELLED'];
    case 'PAID':
      return ['IN_PREPARATION'];
    case 'IN_PREPARATION':
      return hasGiftPackaging ? ['GIFT_WRAPPED', 'READY_TO_SHIP'] : ['READY_TO_SHIP'];
    case 'GIFT_WRAPPED':
      return ['READY_TO_SHIP'];
    case 'READY_TO_SHIP':
      return ['SHIPPED'];
    case 'SHIPPED':
      return ['DELIVERED'];
    case 'PAYMENT_FAILED':
      return ['CANCELLED'];
    default:
      return [];
  }
}
