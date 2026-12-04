import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * La generation et la delivrance de factures PDF sur le site sont desactivees :
 * le site etablit uniquement la liste des articles et le total puis redirige vers WhatsApp.
 */
export async function GET() {
  return NextResponse.json(
    {
      error:
        'La génération de facture sur le site est désactivée. Le récapitulatif et le règlement se finalisent sur WhatsApp.',
    },
    { status: 410, headers: { 'Cache-Control': 'no-store' } }
  );
}
