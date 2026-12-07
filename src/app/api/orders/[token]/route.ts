import { NextResponse } from 'next/server';
import { getAdminSession } from '@/modules/admin/admin-auth';
import { getPublicOrderByToken } from '@/modules/ordering/ordering.service';
import { getPaymentGatewayMode } from '@/shared/supabase/config';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Authentification gestionnaire requise.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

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
