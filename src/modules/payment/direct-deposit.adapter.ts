import 'server-only';
import crypto from 'node:crypto';
import type {
  InitiateMobileMoneyInput,
  InitiateMobileMoneyResult,
  ParsedPaymentWebhookEvent,
  PaymentGatewayPort,
  VerifiedTransactionResult,
} from '@/modules/payment/payment-gateway.port';
import { MoneyXAF } from '@/shared/domain/money-xaf';

/**
 * Adaptateur actif par defaut V1 (sans code marchand agregateur) :
 * Le client effectue un depot direct sur le numero prive Orange Money ou MTN MoMo
 * de la boutique, joint sa reference SMS et/ou sa capture de recu WebP (<= 150 Ko),
 * et la commande passe a l'etat AWAITING_PAYMENT_VERIFICATION jusqu'a validation 1 clic
 * par l'administrateur dans le back-office (/admin).
 */
export class DirectDepositReceiptAdapter implements PaymentGatewayPort {
  public readonly mode = 'direct_deposit' as const;
  public readonly isSandbox = false;

  public async initiateMobileMoney(
    input: InitiateMobileMoneyInput
  ): Promise<InitiateMobileMoneyResult> {
    MoneyXAF.of(input.amountXaf);

    const suffix = crypto
      .createHash('sha256')
      .update(`direct:${input.orderNumber}:${input.idempotencyKey}`)
      .digest('hex')
      .slice(0, 12);

    const providerReference = `DEP-${input.orderNumber}-${suffix}`;

    return {
      provider: 'DIRECT_DEPOSIT',
      providerReference,
      status: 'AWAITING_VERIFICATION',
      orderInitialStatus: 'AWAITING_PAYMENT_VERIFICATION',
      instructions:
        input.operator === 'ORANGE_MONEY'
          ? 'Votre preuve de dépôt Orange Money a été enregistrée. L’équipe Event Gift vérifie le transfert et valide votre facture officielle PDF.'
          : 'Votre preuve de dépôt MTN Mobile Money a été enregistrée. L’équipe Event Gift vérifie le transfert et valide votre facture officielle PDF.',
      isSandbox: false,
      requiresManualVerification: true,
    };
  }

  public verifyWebhookSignature(_rawBody: string, _signatureHeader: string | null): boolean {
    return false;
  }

  public parseWebhookEvent(_payload: unknown): ParsedPaymentWebhookEvent {
    return {
      eventType: 'IGNORED',
      providerReference: '',
      rawStatus: 'direct_deposit_no_webhook',
    };
  }

  public async verifyTransactionStatus(
    _providerReference: string
  ): Promise<VerifiedTransactionResult> {
    return { verified: false, status: 'PENDING', currency: 'XAF' };
  }
}
