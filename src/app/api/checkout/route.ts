import { after, NextResponse } from 'next/server';
import { getNotificationAdapter } from '@/modules/invoicing/notification.port';
import {
  createWhatsAppOrder,
  OrderStateConflictError,
  toCheckoutOrderSummary,
  ValidationError,
} from '@/modules/ordering/ordering.service';
import { checkRateLimit, extractClientKey } from '@/shared/security/rate-limit';
import { getAppBaseUrl } from '@/shared/supabase/config';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const limit = checkRateLimit({
    namespace: 'checkout',
    key: extractClientKey(request),
    maxRequests: 6,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Trop de tentatives de commande. Veuillez patienter quelques instants.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Corps JSON invalide.' },
      { status: 400 }
    );
  }

  // Champ honeypot anti-bot silencieux (toujours vide pour un humain)
  if (
    body &&
    typeof body === 'object' &&
    'website' in body &&
    typeof (body as { website?: unknown }).website === 'string' &&
    (body as { website: string }).website.trim().length > 0
  ) {
    return NextResponse.json(
      { error: 'Requête invalide.' },
      { status: 400 }
    );
  }

  try {
    const result = await createWhatsAppOrder(body);

    const dispatchAdminEmail = async () => {
      try {
        const notifier = getNotificationAdapter();
        await notifier.sendNewOrderAdminAlertEmail({
          orderNumber: result.order.orderNumber,
          trackingToken: result.trackingToken,
          customerName: result.order.customerName,
          customerPhone: 'Via WhatsApp',
          customerEmail: result.order.customerEmail,
          wantsDelivery: result.wantsDelivery,
          deliveryAddressLine: result.order.deliveryAddress,
          customerNote: result.order.giftMessage,
          subtotalXaf: result.order.subtotalXaf,
          items: result.order.items.map((item) => ({
            productName: item.productNameSnapshot,
            quantity: item.quantity,
            unitPriceXaf: item.unitPriceXaf,
            lineTotalXaf: item.lineTotalXaf,
            isFragile: item.isFragileSnapshot,
          })),
          storeName: result.storeName,
          appBaseUrl: getAppBaseUrl(),
        });
      } catch (emailErr) {
        console.warn(
          JSON.stringify({
            event: 'admin_order_alert_failed',
            orderNumber: result.order.orderNumber,
            error: emailErr instanceof Error ? emailErr.message : 'unknown_error',
          })
        );
      }
    };

    try {
      after(dispatchAdminEmail);
    } catch {
      // Fallback hors contexte de requete Next.js (ex: invocation directe en tests Vitest)
      await dispatchAdminEmail();
    }

    return NextResponse.json(
      {
        order: toCheckoutOrderSummary(result.order),
        whatsappUrl: result.whatsappUrl,
        whatsappMessage: result.whatsappMessage,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json(
        { error: err.message, fieldErrors: err.fieldErrors },
        { status: 400 }
      );
    }
    if (err instanceof OrderStateConflictError) {
      return NextResponse.json(
        { error: err.message, code: 'DUPLICATE_IDEMPOTENCY_KEY' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Une erreur interne est survenue lors de la création de la commande.' },
      { status: 500 }
    );
  }
}
