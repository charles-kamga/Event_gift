import { NextResponse } from 'next/server';
import {
  NotFoundError,
  OrderStateConflictError,
  retryPaymentForOrderToken,
  ValidationError,
} from '@/modules/ordering/ordering.service';
import { checkRateLimit, extractClientKey } from '@/shared/security/rate-limit';

export const runtime = 'nodejs';

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const limit = checkRateLimit({
    namespace: 'order-retry',
    key: extractClientKey(request),
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Trop de tentatives de relance. Veuillez patienter quelques instants.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const { token } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 });
  }

  try {
    const result = await retryPaymentForOrderToken(token, body);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof ValidationError) {
      return NextResponse.json(
        { error: err.message, fieldErrors: err.fieldErrors },
        { status: 400 }
      );
    }
    if (err instanceof OrderStateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: 'Impossible de relancer le paiement pour le moment.' },
      { status: 500 }
    );
  }
}
