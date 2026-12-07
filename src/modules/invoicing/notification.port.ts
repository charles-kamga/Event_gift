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

export interface NewOrderAdminAlertPayload {
  orderNumber: string;
  trackingToken: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  wantsDelivery: boolean;
  deliveryAddressLine?: string | null;
  customerNote?: string | null;
  subtotalXaf: number;
  items: ReadonlyArray<{
    productName: string;
    quantity: number;
    unitPriceXaf: number;
    lineTotalXaf: number;
    isFragile?: boolean;
  }>;
  storeName: string;
  appBaseUrl: string;
}

export interface NotificationDeliveryResult {
  delivered: boolean;
  channel: 'brevo' | 'console';
}

export interface NotificationPort {
  sendOrderPaidInvoiceEmail(
    payload: OrderPaidNotificationPayload
  ): Promise<NotificationDeliveryResult>;
  sendNewOrderAdminAlertEmail(
    payload: NewOrderAdminAlertPayload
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

function sanitizeHeaderName(name: string, fallback: string): string {
  return name.replace(/[\r\n<>"]/g, '').trim() || fallback;
}

/**
 * Adaptateur d'envoi d'e-mails transactionnels via Brevo (ex-Sendinblue) :
 * - Factures PDF acquittees envoyees au client ;
 * - Alertes internes de nouvelle commande avec lien prive `/suivi/[token]` vers ADMIN_NOTIFICATION_EMAIL ;
 * - Journalise proprement sans exposer de secret ni PII complete lorsque BREVO_API_KEY est absent.
 */
export class ConsoleOrBrevoNotificationAdapter implements NotificationPort {
  public sentCount = 0;
  public adminAlertCount = 0;
  private readonly onSentHook?: (payload: OrderPaidNotificationPayload) => void;
  private readonly onAdminAlertHook?: (payload: NewOrderAdminAlertPayload) => void;
  private readonly allowNetworkInTests: boolean;

  constructor(options?: {
    onSent?: (payload: OrderPaidNotificationPayload) => void;
    onAdminAlert?: (payload: NewOrderAdminAlertPayload) => void;
    allowNetworkInTests?: boolean;
  }) {
    this.onSentHook = options?.onSent;
    this.onAdminAlertHook = options?.onAdminAlert;
    this.allowNetworkInTests = Boolean(options?.allowNetworkInTests);
  }

  public async sendOrderPaidInvoiceEmail(
    payload: OrderPaidNotificationPayload
  ): Promise<NotificationDeliveryResult> {
    const brevoApiKey = process.env.BREVO_API_KEY?.trim();
    const fromEmail =
      process.env.EMAIL_FROM?.trim() || 'commandes@event-gift.com';
    const shouldCallBrevo = Boolean(brevoApiKey) && (!isTestRuntime() || this.allowNetworkInTests);

    if (shouldCallBrevo && brevoApiKey) {
      const pdfBase64 = Buffer.from(payload.invoicePdfBytes).toString('base64');
      const safeFromStoreName = sanitizeHeaderName(payload.storeName, 'Event Gift');

      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: AbortSignal.timeout(10_000),
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: safeFromStoreName, email: fromEmail },
          to: [{ email: payload.toEmail, name: sanitizeHeaderName(payload.customerName, payload.toEmail) }],
          subject: `Facture acquittée ${payload.invoiceNumber} — Commande ${payload.orderNumber}`,
          htmlContent: [
            `<p>Bonjour ${escapeHtml(payload.customerName)},</p>`,
            `<p>Votre paiement Mobile Money de <strong>${formatXAF(payload.totalXaf)}</strong> pour la commande <strong>${escapeHtml(payload.orderNumber)}</strong> a bien été confirmé.</p>`,
            `<p>Vous trouverez votre facture officielle acquittée (<strong>${escapeHtml(payload.invoiceNumber)}</strong>) en pièce jointe PDF.</p>`,
            `<p>Merci pour votre confiance,<br/>${escapeHtml(payload.storeName)}</p>`,
          ].join(''),
          attachment: [
            {
              name: `Facture-${payload.invoiceNumber}.pdf`,
              content: pdfBase64,
            },
          ],
        }),
      });

      this.sentCount += 1;
      this.onSentHook?.(payload);

      return {
        delivered: response.ok,
        channel: 'brevo',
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

  public async sendNewOrderAdminAlertEmail(
    payload: NewOrderAdminAlertPayload
  ): Promise<NotificationDeliveryResult> {
    const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
    if (!adminEmail) {
      if (!isTestRuntime()) {
        console.warn(
          JSON.stringify({
            event: 'admin_order_alert_skipped_no_recipient',
            orderNumber: payload.orderNumber,
          })
        );
      }
      return {
        delivered: false,
        channel: 'console',
      };
    }

    const brevoApiKey = process.env.BREVO_API_KEY?.trim();
    const fromEmail =
      process.env.EMAIL_FROM?.trim() || 'commandes@event-gift.com';
    const shouldCallBrevo = Boolean(brevoApiKey) && (!isTestRuntime() || this.allowNetworkInTests);

    const baseUrl = payload.appBaseUrl.replace(/\/+$/, '');
    const trackingPathUrl = `${baseUrl}/suivi/${encodeURIComponent(payload.trackingToken)}`;
    const adminOrdersUrl = `${baseUrl}/admin/commandes`;

    const itemsRowsHtml = payload.items
      .map((item) => {
        const fragileTag = item.isFragile ? ' (Fragile)' : '';
        return `<li><strong>${escapeHtml(item.productName)}</strong>${fragileTag} × ${item.quantity} — ${formatXAF(item.lineTotalXaf)}</li>`;
      })
      .join('');

    const htmlContent = [
      `<div style="font-family:system-ui,-apple-system,sans-serif;color:#0F172A;max-width:600px;">`,
      `<h2 style="color:#01255F;margin-bottom:8px;">Nouvelle commande ${escapeHtml(payload.orderNumber)}</h2>`,
      `<p style="margin-top:0;color:#475569;">Une nouvelle demande client vient d'être enregistrée sur <strong>${escapeHtml(payload.storeName)}</strong>.</p>`,
      `<p><strong>Client :</strong> ${escapeHtml(payload.customerName)}<br/>`,
      payload.customerPhone === 'Via WhatsApp'
        ? `<strong>Contact :</strong> Via WhatsApp (numéro visible dans votre discussion)`
        : `<strong>Téléphone :</strong> ${escapeHtml(payload.customerPhone)}`,
      payload.customerEmail ? `<br/><strong>E-mail :</strong> ${escapeHtml(payload.customerEmail)}` : '',
      `<br/><strong>Retrait / Livraison :</strong> ${payload.wantsDelivery ? 'Livraison souhaitée' : 'Retrait / À convenir sur WhatsApp'}`,
      payload.deliveryAddressLine ? `<br/><strong>Lieu :</strong> ${escapeHtml(payload.deliveryAddressLine)}` : '',
      payload.customerNote ? `<br/><strong>Note :</strong> ${escapeHtml(payload.customerNote)}` : '',
      `</p>`,
      `<h3 style="color:#01255F;margin-bottom:4px;">Articles (${payload.items.length})</h3>`,
      `<ul>${itemsRowsHtml}</ul>`,
      `<p style="font-size:16px;"><strong>Sous-total articles : ${formatXAF(payload.subtotalXaf)}</strong></p>`,
      `<p style="margin:20px 0;">`,
      `<a href="${escapeHtml(trackingPathUrl)}" style="display:inline-block;background:#01255F;color:#FFFFFF;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Ouvrir le suivi interne &amp; reçu PDF</a>`,
      `</p>`,
      `<p style="font-size:12px;color:#64748B;">Console commandes : <a href="${escapeHtml(adminOrdersUrl)}">${escapeHtml(adminOrdersUrl)}</a></p>`,
      `</div>`,
    ].join('');

    if (shouldCallBrevo && brevoApiKey) {
      const safeFromStoreName = sanitizeHeaderName(payload.storeName, 'Event Gift');
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: AbortSignal.timeout(5_000),
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: safeFromStoreName, email: fromEmail },
          to: [{ email: adminEmail, name: safeFromStoreName }],
          subject: `[Event Gift] Nouvelle commande ${payload.orderNumber} — ${formatXAF(payload.subtotalXaf)}`,
          htmlContent,
        }),
      });

      this.adminAlertCount += 1;
      this.onAdminAlertHook?.(payload);

      return {
        delivered: response.ok,
        channel: 'brevo',
      };
    }

    this.adminAlertCount += 1;
    this.onAdminAlertHook?.(payload);

    if (!isTestRuntime()) {
      console.info(
        JSON.stringify({
          event: 'admin_order_alert_simulated',
          orderNumber: payload.orderNumber,
          recipientMasked: maskEmail(adminEmail),
          subtotalXaf: payload.subtotalXaf,
        })
      );
    }

    return {
      delivered: true,
      channel: 'console',
    };
  }
}

export function getNotificationAdapter(options?: {
  allowNetworkInTests?: boolean;
}): NotificationPort {
  return new ConsoleOrBrevoNotificationAdapter(options);
}
