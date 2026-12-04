import 'server-only';
import type { PaymentOperator } from '@/shared/domain/order-state';

export interface InitiateMobileMoneyInput {
  orderNumber: string;
  amountXaf: number;
  operator: PaymentOperator;
  payerPhone: string;
  customerName: string;
  customerEmail?: string | null;
  idempotencyKey: string;
  callbackUrl: string;
  smsReference?: string | null;
  hasReceiptImage?: boolean;
}

export interface InitiateMobileMoneyResult {
  provider: 'DIRECT_DEPOSIT' | 'NOTCHPAY' | 'SANDBOX_NOTCHPAY';
  providerReference: string;
  status: 'PENDING' | 'AWAITING_VERIFICATION';
  orderInitialStatus: 'PENDING_PAYMENT' | 'AWAITING_PAYMENT_VERIFICATION';
  checkoutUrl?: string;
  instructions: string;
  isSandbox: boolean;
  requiresManualVerification: boolean;
}

export type PaymentWebhookEventType =
  | 'PAYMENT_CONFIRMED'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_EXPIRED'
  | 'IGNORED';

export interface ParsedPaymentWebhookEvent {
  eventType: PaymentWebhookEventType;
  providerReference: string;
  rawStatus: string;
  amountXaf?: number;
  currency?: string;
}

export interface VerifiedTransactionResult {
  verified: boolean;
  status: 'CONFIRMED' | 'FAILED' | 'EXPIRED' | 'PENDING' | 'UNKNOWN';
  amountXaf?: number;
  currency?: string;
}

/**
 * Port Hexagonal d'integration des paiements Mobile Money (Orange Money & MTN MoMo).
 * Permet d'interchanger DirectDepositReceiptAdapter (defaut sans code marchand),
 * NotchPayAdapter (production agregateur) et SandboxNotchPayAdapter (simulation CI).
 */
export interface PaymentGatewayPort {
  readonly mode: 'direct_deposit' | 'sandbox' | 'live';
  readonly isSandbox: boolean;
  initiateMobileMoney(input: InitiateMobileMoneyInput): Promise<InitiateMobileMoneyResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean;
  parseWebhookEvent(payload: unknown): ParsedPaymentWebhookEvent;
  verifyTransactionStatus(providerReference: string): Promise<VerifiedTransactionResult>;
}
