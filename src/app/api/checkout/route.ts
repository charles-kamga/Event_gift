import { NextResponse } from 'next/server';
import {
  createWhatsAppOrder,
  OrderStateConflictError,
  ValidationError,
} from '@/modules/ordering/ordering.service';
import { checkRateLimit, extractClientKey } from '@/shared/security/rate-limit';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const limit = checkRateLimit({
    namespace: 'checkout',
    key: extractClientKey(request),
    maxRequests: 20,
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

  try {
    const result = await createWhatsAppOrder(body);
    return NextResponse.json(result, { status: 201 });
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
