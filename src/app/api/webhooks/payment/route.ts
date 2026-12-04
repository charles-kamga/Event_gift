import { NextResponse } from 'next/server';
import {
  OrderStateConflictError,
  processPaymentWebhook,
  UnauthorizedWebhookError,
  ValidationError,
} from '@/modules/ordering/ordering.service';

export const runtime = 'nodejs';

/**
 * Webhook Notch Pay (Orange Money / MTN Mobile Money).
 * Lit le corps brut AVANT tout JSON.parse afin de verifier x-notch-signature (HMAC-SHA256).
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signatureHeader = request.headers.get('x-notch-signature');

  try {
    const result = await processPaymentWebhook(rawBody, signatureHeader);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof UnauthorizedWebhookError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof OrderStateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: 'Erreur interne lors du traitement du webhook.' },
      { status: 500 }
    );
  }
}
