import { NextResponse } from 'next/server';
import { getAdminSession } from '@/modules/admin/admin-auth';
import { commerceRepo } from '@/shared/data/repository';
import { DATA_WEBP_PREFIX } from '@/shared/security/webp';
import { isSupabaseServiceConfigured } from '@/shared/supabase/config';
import { createSupabaseServiceClient } from '@/shared/supabase/server';

export const runtime = 'nodejs';

const PAYMENT_RECEIPTS_BUCKET = 'payment-receipts';

/**
 * Route protegee permettant exclusivement au compte administrateur (role='owner') de visualiser
 * la capture WebP du recu de paiement Mobile Money associee a une tentative de paiement.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ paymentId: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Accès non autorisé.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const { paymentId } = await context.params;
  const payment = await commerceRepo.findPaymentById(paymentId, 'owner-ssr');
  if (!payment || !payment.receiptImagePath) {
    return NextResponse.json(
      { error: 'Reçu introuvable.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let webpBytes: Uint8Array;
  if (payment.receiptImagePath.startsWith(DATA_WEBP_PREFIX)) {
    const base64Part = payment.receiptImagePath.slice(DATA_WEBP_PREFIX.length);
    webpBytes = Uint8Array.from(Buffer.from(base64Part, 'base64'));
  } else if (isSupabaseServiceConfigured()) {
    const client = createSupabaseServiceClient();
    const { data, error } = await client.storage
      .from(PAYMENT_RECEIPTS_BUCKET)
      .download(payment.receiptImagePath);
    if (error || !data) {
      return NextResponse.json(
        { error: 'Impossible de charger le reçu depuis le stockage sécurisé.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    webpBytes = new Uint8Array(await data.arrayBuffer());
  } else {
    return NextResponse.json(
      { error: 'Reçu indisponible.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return new NextResponse(Buffer.from(webpBytes), {
    status: 200,
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'private, no-store, max-age=0',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
