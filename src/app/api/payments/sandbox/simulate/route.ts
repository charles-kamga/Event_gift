import { NextResponse } from 'next/server';
import { sandboxSimulateSchema } from '@/modules/ordering/checkout.schema';
import {
  getPublicOrderByToken,
  processPaymentWebhook,
} from '@/modules/ordering/ordering.service';
import { signHmacSha256 } from '@/shared/security/crypto';
import {
  getNotchPayHashKey,
  getPaymentGatewayMode,
  isStrictProductionRuntime,
  type PaymentGatewayMode,
} from '@/shared/supabase/config';

export const runtime = 'nodejs';

/**
 * Simulateur Sandbox local 1 clic : construit un vrai payload webhook Notch Pay
 * signe en HMAC-SHA256 et passe par le meme pipeline processPaymentWebhook qu'en production.
 * Strictement desactive (HTTP 403) en mode live, direct_deposit ou en environnement production (fail-closed).
 */
export async function POST(request: Request) {
  if (isStrictProductionRuntime() || process.env.VERCEL_ENV === 'production') {
    return NextResponse.json(
      { error: 'Simulation Sandbox strictement interdite en production.' },
      { status: 403 }
    );
  }

  let gatewayMode: PaymentGatewayMode;
  try {
    gatewayMode = getPaymentGatewayMode();
  } catch {
    return NextResponse.json(
      { error: 'Simulation Sandbox interdite en mode production.' },
      { status: 403 }
    );
  }

  if (gatewayMode !== 'sandbox') {
    return NextResponse.json(
      { error: 'Simulation Sandbox interdite en mode production.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 });
  }

  const parsed = sandboxSimulateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Paramètres de simulation invalides.' },
      { status: 400 }
    );
  }

  const { trackingToken, outcome } = parsed.data;
  const order = await getPublicOrderByToken(trackingToken);
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable.' }, { status: 404 });
  }

  const providerReference = order.latestPayment?.providerReference;
  if (!providerReference) {
    return NextResponse.json(
      { error: 'Aucune tentative de paiement active trouvée pour cette commande.' },
      { status: 409 }
    );
  }

  const webhookPayload = {
    event: outcome === 'SUCCESS' ? 'payment.complete' : 'payment.failed',
    data: {
      reference: providerReference,
      merchant_reference: order.orderNumber,
      status: outcome === 'SUCCESS' ? 'complete' : 'failed',
      amount: order.totalXaf,
      currency: 'XAF',
      sandbox_simulated: true,
    },
  };

  const rawBody = JSON.stringify(webhookPayload);
  const signature = signHmacSha256(rawBody, getNotchPayHashKey());

  const webhookResult = await processPaymentWebhook(rawBody, signature);
  const updatedOrder = await getPublicOrderByToken(trackingToken);

  return NextResponse.json(
    {
      ok: true,
      result: webhookResult,
      order: updatedOrder,
    },
    { status: 200 }
  );
}
