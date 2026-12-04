import 'server-only';
import { formatXAF } from '@/shared/domain/money-xaf';
import { isTestRuntime } from '@/shared/supabase/config';

export interface OrderPaidNotificationPayload {
  toEmail: string;
  customerName: string;
  orderNumber: string;
  invoiceNumber: string;
  totalXaf: number;
  storeName: string;
  invoicePdfBytes: Uint8Array;
}

export interface NotificationDeliveryResult {
  delivered: boolean;
  channel: 'resend' | 'console';
}

export interface NotificationPort {
  sendOrderPaidInvoiceEmail(
    payload: OrderPaidNotificationPayload
  ): Promise<NotificationDeliveryResult>;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

/**
 * Adaptateur d'envoi d'e-mail avec facture PDF en piece jointe :
 * - Envoie via l'API Resend si RESEND_API_KEY est configure (hors tests) ;
 * - Journalise proprement sans exposer de secret ni PII complete sinon.
 */
export class ConsoleOrResendNotificationAdapter implements NotificationPort {
  public sentCount = 0;
  private readonly onSentHook?: (payload: OrderPaidNotificationPayload) => void;

  constructor(options?: { onSent?: (payload: OrderPaidNotificationPayload) => void }) {
    this.onSentHook = options?.onSent;
  }

  public async sendOrderPaidInvoiceEmail(
    payload: OrderPaidNotificationPayload
  ): Promise<NotificationDeliveryResult> {
    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.EMAIL_FROM?.trim() || 'commandes@event-gift.cm';

    if (resendApiKey && !isTestRuntime()) {
      const pdfBase64 = Buffer.from(payload.invoicePdfBytes).toString('base64');
      const safeFromStoreName = payload.storeName.replace(/[\r\n<>"]/g, '').trim() || 'Event Gift';
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(10_000),
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${safeFromStoreName} <${fromEmail}>`,
          to: [payload.toEmail],
          subject: `Facture acquittée ${payload.invoiceNumber} — Commande ${payload.orderNumber}`,
          html: [
            `<p>Bonjour ${escapeHtml(payload.customerName)},</p>`,
            `<p>Votre paiement Mobile Money de <strong>${formatXAF(payload.totalXaf)}</strong> pour la commande <strong>${escapeHtml(payload.orderNumber)}</strong> a bien été confirmé.</p>`,
            `<p>Vous trouverez votre facture officielle acquittée (<strong>${escapeHtml(payload.invoiceNumber)}</strong>) en pièce jointe PDF.</p>`,
            `<p>Merci pour votre confiance,<br/>${escapeHtml(payload.storeName)}</p>`,
          ].join(''),
          attachments: [
            {
              filename: `Facture-${payload.invoiceNumber}.pdf`,
              content: pdfBase64,
            },
          ],
        }),
      });

      this.sentCount += 1;
      this.onSentHook?.(payload);

      return {
        delivered: response.ok,
        channel: 'resend',
      };
    }

    this.sentCount += 1;
    this.onSentHook?.(payload);

    if (!isTestRuntime()) {
      console.info(
        JSON.stringify({
          event: 'invoice_email_simulated',
          orderNumber: payload.orderNumber,
          invoiceNumber: payload.invoiceNumber,
          recipientMasked: maskEmail(payload.toEmail),
          pdfBytesLength: payload.invoicePdfBytes.byteLength,
        })
      );
    }

    return {
      delivered: true,
      channel: 'console',
    };
  }
}

export function getNotificationAdapter(): NotificationPort {
  return new ConsoleOrResendNotificationAdapter();
}
