import 'server-only';
import crypto from 'node:crypto';
import { DirectDepositReceiptAdapter } from '@/modules/payment/direct-deposit.adapter';
import type {
  InitiateMobileMoneyInput,
  InitiateMobileMoneyResult,
  ParsedPaymentWebhookEvent,
  PaymentGatewayPort,
  VerifiedTransactionResult,
} from '@/modules/payment/payment-gateway.port';
import { MoneyXAF } from '@/shared/domain/money-xaf';
import type { PaymentOperator } from '@/shared/domain/order-state';
import { verifyHmacSha256 } from '@/shared/security/crypto';
import { getNotchPayHashKey, getPaymentGatewayMode } from '@/shared/supabase/config';

const DEFAULT_NOTCHPAY_API_URL = 'https://api.notchpay.co';
const EXTERNAL_FETCH_TIMEOUT_MS = 10_000;

function getOperatorUssdInstructions(operator: PaymentOperator): string {
  if (operator === 'ORANGE_MONEY') {
    return 'Validez la demande Orange Money sur votre téléphone ou composez #150# pour confirmer le paiement (frais opérateur inclus dans le prix affiché).';
  }
  return 'Validez la demande MTN Mobile Money sur votre téléphone ou composez *126# pour confirmer le paiement (frais opérateur inclus dans le prix affiché).';
}

function getNotchPayChannel(operator: PaymentOperator): 'cm.orange' | 'cm.mtn' {
  return operator === 'ORANGE_MONEY' ? 'cm.orange' : 'cm.mtn';
}

function verifyNotchPaySignature(rawBody: string, signatureHeader: string | null): boolean {
  try {
    const secret = getNotchPayHashKey();
    return verifyHmacSha256(rawBody, signatureHeader, secret);
  } catch {
    return false;
  }
}

function parseStrictXafAmount(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const num = typeof raw === 'string' ? Number(raw) : typeof raw === 'number' ? raw : NaN;
  try {
    return MoneyXAF.of(num).toNumber();
  } catch {
    return -1;
  }
}

function parseNotchPayWebhookEvent(payload: unknown): ParsedPaymentWebhookEvent {
  if (!payload || typeof payload !== 'object') {
    return { eventType: 'IGNORED', providerReference: '', rawStatus: 'invalid_payload' };
  }

  const root = payload as Record<string, unknown>;
  const eventName = typeof root.event === 'string' ? root.event.trim().toLowerCase() : '';
  const data =
    root.data && typeof root.data === 'object'
      ? (root.data as Record<string, unknown>)
      : root;

  if (eventName && !eventName.startsWith('payment.')) {
    return {
      eventType: 'IGNORED',
      providerReference: '',
      rawStatus: eventName,
    };
  }

  const refCandidate =
    (typeof data.reference === 'string' && data.reference.trim()) ||
    (typeof data.merchant_reference === 'string' && data.merchant_reference.trim()) ||
    (typeof root.reference === 'string' && root.reference.trim()) ||
    '';

  const rawStatusCandidate =
    (typeof data.status === 'string' && data.status.trim().toLowerCase()) ||
    eventName ||
    'unknown';

  const amountXaf = parseStrictXafAmount(data.amount ?? data.converted_amount);
  const currencyRaw =
    typeof data.currency === 'string' && data.currency.trim()
      ? data.currency.trim().toUpperCase()
      : undefined;

  if (!refCandidate) {
    return {
      eventType: 'IGNORED',
      providerReference: '',
      rawStatus: rawStatusCandidate,
      amountXaf,
      currency: currencyRaw,
    };
  }

  if (
    eventName === 'payment.complete' ||
    (!eventName &&
      (rawStatusCandidate === 'complete' ||
        rawStatusCandidate === 'completed' ||
        rawStatusCandidate === 'confirmed'))
  ) {
    return {
      eventType: 'PAYMENT_CONFIRMED',
      providerReference: refCandidate,
      rawStatus: rawStatusCandidate,
      amountXaf,
      currency: currencyRaw,
    };
  }

  if (eventName === 'payment.expired' || (!eventName && rawStatusCandidate === 'expired')) {
    return {
      eventType: 'PAYMENT_EXPIRED',
      providerReference: refCandidate,
      rawStatus: rawStatusCandidate,
      amountXaf,
      currency: currencyRaw,
    };
  }

  if (
    eventName === 'payment.failed' ||
    eventName === 'payment.canceled' ||
    eventName === 'payment.cancelled' ||
    (!eventName &&
      (rawStatusCandidate === 'failed' ||
        rawStatusCandidate === 'canceled' ||
        rawStatusCandidate === 'cancelled' ||
        rawStatusCandidate === 'rejected'))
  ) {
    return {
      eventType: 'PAYMENT_FAILED',
      providerReference: refCandidate,
      rawStatus: rawStatusCandidate,
      amountXaf,
      currency: currencyRaw,
    };
  }

  return {
    eventType: 'IGNORED',
    providerReference: refCandidate,
    rawStatus: rawStatusCandidate,
    amountXaf,
    currency: currencyRaw,
  };
}

/**
 * Adaptateur Sandbox Notch Pay (tests & simulation CI HMAC-SHA256).
 */
export class SandboxNotchPayAdapter implements PaymentGatewayPort {
  public readonly mode = 'sandbox' as const;
  public readonly isSandbox = true;

  public async initiateMobileMoney(
    input: InitiateMobileMoneyInput
  ): Promise<InitiateMobileMoneyResult> {
    MoneyXAF.of(input.amountXaf);

    const suffix = crypto
      .createHash('sha256')
      .update(`${input.orderNumber}:${input.idempotencyKey}`)
      .digest('hex')
      .slice(0, 12);

    const providerReference = `sbx_${input.orderNumber}_${suffix}`;

    return {
      provider: 'SANDBOX_NOTCHPAY',
      providerReference,
      status: 'PENDING',
      orderInitialStatus: 'PENDING_PAYMENT',
      instructions: getOperatorUssdInstructions(input.operator),
      isSandbox: true,
      requiresManualVerification: false,
    };
  }

  public verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
    return verifyNotchPaySignature(rawBody, signatureHeader);
  }

  public parseWebhookEvent(payload: unknown): ParsedPaymentWebhookEvent {
    return parseNotchPayWebhookEvent(payload);
  }

  public async verifyTransactionStatus(
    _providerReference: string
  ): Promise<VerifiedTransactionResult> {
    return { verified: true, status: 'CONFIRMED', currency: 'XAF' };
  }
}

/**
 * Adaptateur Notch Pay (disponible pour activation des obtention du code marchand).
 */
export class NotchPayAdapter implements PaymentGatewayPort {
  public readonly mode = 'live' as const;
  public readonly isSandbox = false;
  private readonly apiUrl: string;
  private readonly publicKey: string;
  private readonly privateKey: string;

  constructor(config?: { apiUrl?: string; publicKey?: string; privateKey?: string }) {
    this.apiUrl = (
      config?.apiUrl ??
      process.env.NOTCHPAY_API_URL?.trim() ??
      DEFAULT_NOTCHPAY_API_URL
    ).replace(/\/+$/, '');
    this.publicKey = config?.publicKey ?? process.env.NOTCHPAY_PUBLIC_KEY?.trim() ?? '';
    this.privateKey = config?.privateKey ?? process.env.NOTCHPAY_PRIVATE_KEY?.trim() ?? '';
  }

  private buildHeaders(idempotencyKey?: string): Record<string, string> {
    const headers: Record<string, string> = {
      Authorization: this.publicKey,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    if (this.privateKey) {
      headers['X-Grant'] = this.privateKey;
    }
    return headers;
  }

  public async initiateMobileMoney(
    input: InitiateMobileMoneyInput
  ): Promise<InitiateMobileMoneyResult> {
    const exactAmountXaf = MoneyXAF.of(input.amountXaf).toNumber();
    if (!this.publicKey) {
      throw new Error('NOTCHPAY_PUBLIC_KEY manquant pour initier un paiement live.');
    }

    const shortKey = crypto
      .createHash('sha256')
      .update(input.idempotencyKey)
      .digest('hex')
      .slice(0, 10);
    const merchantReference = `${input.orderNumber}-${shortKey}`;
    const headers = this.buildHeaders(input.idempotencyKey);

    const initResponse = await fetch(`${this.apiUrl}/payments/initialize`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(EXTERNAL_FETCH_TIMEOUT_MS),
      body: JSON.stringify({
        amount: exactAmountXaf,
        currency: 'XAF',
        email: input.customerEmail ?? 'client@event-gift.com',
        phone: input.payerPhone,
        name: input.customerName,
        description: `Commande ${input.orderNumber} - Event Gift`,
        reference: merchantReference,
        callback: input.callbackUrl,
        locked_currency: 'XAF',
      }),
    });

    if (!initResponse.ok) {
      throw new Error(
        `Initialisation Notch Pay refusée (HTTP ${initResponse.status}). Veuillez réessayer.`
      );
    }

    const initJson = (await initResponse.json()) as {
      transaction?: { reference?: string };
      reference?: string;
      authorization_url?: string;
    };

    const providerReference =
      initJson.transaction?.reference ?? initJson.reference ?? merchantReference;
    const checkoutUrl = initJson.authorization_url;

    const chargeResponse = await fetch(
      `${this.apiUrl}/payments/${encodeURIComponent(providerReference)}`,
      {
        method: 'PUT',
        headers,
        signal: AbortSignal.timeout(EXTERNAL_FETCH_TIMEOUT_MS),
        body: JSON.stringify({
          channel: getNotchPayChannel(input.operator),
          data: {
            phone: input.payerPhone,
          },
        }),
      }
    );

    if (!chargeResponse.ok && !checkoutUrl) {
      throw new Error(
        `Déclenchement Mobile Money Notch Pay échoué (HTTP ${chargeResponse.status}).`
      );
    }

    return {
      provider: 'NOTCHPAY',
      providerReference,
      status: 'PENDING',
      orderInitialStatus: 'PENDING_PAYMENT',
      checkoutUrl,
      instructions: getOperatorUssdInstructions(input.operator),
      isSandbox: false,
      requiresManualVerification: false,
    };
  }

  public verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
    return verifyNotchPaySignature(rawBody, signatureHeader);
  }

  public parseWebhookEvent(payload: unknown): ParsedPaymentWebhookEvent {
    return parseNotchPayWebhookEvent(payload);
  }

  public async verifyTransactionStatus(
    providerReference: string
  ): Promise<VerifiedTransactionResult> {
    if (!this.publicKey) {
      return { verified: false, status: 'UNKNOWN' };
    }

    const response = await fetch(
      `${this.apiUrl}/payments/${encodeURIComponent(providerReference)}`,
      {
        method: 'GET',
        headers: this.buildHeaders(),
        signal: AbortSignal.timeout(EXTERNAL_FETCH_TIMEOUT_MS),
      }
    );

    if (!response.ok) {
      return { verified: false, status: 'UNKNOWN' };
    }

    const json = (await response.json()) as {
      transaction?: { status?: string; amount?: number | string; currency?: string };
      status?: string;
      amount?: number | string;
      currency?: string;
    };

    const tx = json.transaction ?? json;
    const rawStatus = String(tx.status ?? '').trim().toLowerCase();
    const amountXaf = parseStrictXafAmount(tx.amount);
    const currency =
      typeof tx.currency === 'string' ? tx.currency.trim().toUpperCase() : undefined;

    if (rawStatus === 'complete' || rawStatus === 'completed') {
      return { verified: true, status: 'CONFIRMED', amountXaf, currency };
    }
    if (rawStatus === 'expired') {
      return { verified: true, status: 'EXPIRED', amountXaf, currency };
    }
    if (rawStatus === 'failed' || rawStatus === 'canceled' || rawStatus === 'cancelled') {
      return { verified: true, status: 'FAILED', amountXaf, currency };
    }
    if (rawStatus === 'pending' || rawStatus === 'processing') {
      return { verified: true, status: 'PENDING', amountXaf, currency };
    }
    return { verified: false, status: 'UNKNOWN', amountXaf, currency };
  }
}

export function getPaymentGateway(): PaymentGatewayPort {
  const mode = getPaymentGatewayMode();
  if (mode === 'live') {
    return new NotchPayAdapter();
  }
  if (mode === 'sandbox') {
    return new SandboxNotchPayAdapter();
  }
  return new DirectDepositReceiptAdapter();
}
