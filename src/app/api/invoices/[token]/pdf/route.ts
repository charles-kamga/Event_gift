import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/modules/admin/admin-auth';
import { PdfLibInvoiceGenerator } from '@/modules/invoicing/pdf-lib-invoice.generator';
import { getInternalOrderByTokenOrId } from '@/modules/ordering/ordering.service';
import { commerceRepo } from '@/shared/data/repository';
import { MoneyXAF } from '@/shared/domain/money-xaf';
import { PhoneNumberCM } from '@/shared/domain/phone-cm';

export const runtime = 'nodejs';

const generateReceiptSchema = z.object({
  receivingPhone: z.string().trim().min(9, 'Numéro de réception requis.').max(24),
  sendingPhone: z.string().trim().min(9, "Numéro d'envoi requis.").max(24),
  itemPackagingFees: z
    .record(z.string(), z.number().int('Montant entier requis.').min(0).max(10_000_000))
    .optional(),
  deliveryFeeXaf: z.number().int('Montant entier requis.').min(0).max(10_000_000).optional(),
});

function formatDepositPhone(raw: string, label: string): string {
  try {
    return PhoneNumberCM.parse(raw).formatDisplay();
  } catch {
    throw new Error(`${label} invalide. Format attendu : +237 6XX XX XX XX.`);
  }
}

/**
 * La delivrance publique directe (GET) reste desactivee :
 * la facture PDF est uniquement generee en session gestionnaire (POST).
 */
export async function GET() {
  return NextResponse.json(
    {
      error:
        'La génération directe de facture est désactivée. Utilisez la console gestionnaire authentifiée.',
    },
    { status: 410, headers: { 'Cache-Control': 'no-store' } }
  );
}

/**
 * Generation du recu PDF par le gestionnaire authentifie a partir des deux numeros
 * de transaction Mobile Money (reception & envoi) et des frais saisis.
 * Accepte un `trackingToken` (64 hex) ou un `orderId` (UUID).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Session gestionnaire requise pour générer le reçu PDF.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let body: unknown;
  const contentType = request.headers.get('content-type') ?? '';
  try {
    if (contentType.includes('application/json')) {
      body = await request.json();
    } else {
      const formData = await request.formData();
      body = {
        receivingPhone: String(formData.get('receivingPhone') ?? ''),
        sendingPhone: String(formData.get('sendingPhone') ?? ''),
      };
    }
  } catch {
    return NextResponse.json(
      { error: 'Requête invalide.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const parsed = generateReceiptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Données de reçu invalides.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let receivingPhone: string;
  let sendingPhone: string;
  try {
    receivingPhone = formatDepositPhone(parsed.data.receivingPhone, 'Numéro de réception');
    sendingPhone = formatDepositPhone(parsed.data.sendingPhone, "Numéro d'envoi");
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Numéro invalide.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const { token } = await context.params;
  const [resolved, storeSettings] = await Promise.all([
    getInternalOrderByTokenOrId(token),
    commerceRepo.getStoreSettings(),
  ]);

  if (!resolved) {
    return NextResponse.json(
      { error: 'Commande introuvable.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const { id: orderId, order } = resolved;
  const feesMap = parsed.data.itemPackagingFees ?? {};

  // Calcul serveur des montants d'emballage par produit (entiers XAF)
  let totalPackaging = MoneyXAF.zero();
  const updatedItems = order.items.map((item) => {
    const rawFee = feesMap[item.id];
    const feeMoney =
      rawFee !== undefined ? MoneyXAF.of(rawFee) : MoneyXAF.of(item.packagingFeeXaf);
    totalPackaging = totalPackaging.add(feeMoney);
    return {
      ...item,
      packagingFeeXaf: feeMoney.toNumber(),
    };
  });

  const deliveryMoney =
    parsed.data.deliveryFeeXaf !== undefined
      ? MoneyXAF.of(parsed.data.deliveryFeeXaf)
      : MoneyXAF.of(order.deliveryFeeXaf);

  const finalTotal = MoneyXAF.of(order.subtotalXaf)
    .add(totalPackaging)
    .add(deliveryMoney);

  try {
    if (Object.keys(feesMap).length > 0 || parsed.data.deliveryFeeXaf !== undefined) {
      await commerceRepo.updateOrderItemPackagingFees(
        orderId,
        feesMap,
        'service',
        deliveryMoney.toNumber()
      );
    }

    if (
      order.status === 'PENDING_PAYMENT' ||
      order.status === 'AWAITING_PAYMENT_VERIFICATION'
    ) {
      await commerceRepo.transitionOrderStatus(orderId, 'PAID', 'service');
    }
  } catch (dbErr) {
    console.error(
      JSON.stringify({
        event: 'invoice_receipt_persistence_error',
        orderId,
        error: dbErr instanceof Error ? dbErr.message : 'unknown_error',
      })
    );
    return NextResponse.json(
      { error: 'Impossible de mettre à jour la commande lors de la génération du reçu.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const nowIso = new Date().toISOString();
  const invoice = order.invoice ?? {
    id: orderId,
    orderId,
    invoiceNumber: `REC-${order.orderNumber}`,
    issuedAt: nowIso,
    totalSnapshotXaf: finalTotal.toNumber(),
    pdfStoragePath: null,
  };

  const generator = new PdfLibInvoiceGenerator();
  const pdfBytes = await generator.generateInvoicePdf({
    order: {
      ...order,
      items: updatedItems,
      packagingFeeXaf: totalPackaging.toNumber(),
      deliveryFeeXaf: deliveryMoney.toNumber(),
      totalXaf: finalTotal.toNumber(),
      status: 'PAID',
    },
    invoice,
    storeSettings,
    depositDetails: {
      receivingPhone,
      sendingPhone,
      operatorLabel: 'Mobile Money (OM / MoMo)',
    },
  });

  const safeFilename = order.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '');

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Recu-${safeFilename}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
