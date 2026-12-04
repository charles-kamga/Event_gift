import { NextResponse } from 'next/server';
import { getPublicOrderByToken } from '@/modules/ordering/ordering.service';
import { getPaymentGatewayMode } from '@/shared/supabase/config';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const order = await getPublicOrderByToken(token);

  if (!order) {
    return NextResponse.json(
      { error: 'Commande introuvable.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const gatewayMode = getPaymentGatewayMode();

  return NextResponse.json(
    {
      order,
      paymentMode: gatewayMode,
      isSandbox: gatewayMode === 'sandbox',
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
