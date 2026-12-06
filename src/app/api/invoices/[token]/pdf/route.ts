import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, verifyAdminPassword } from '@/modules/admin/admin-auth';
import { PdfLibInvoiceGenerator } from '@/modules/invoicing/pdf-lib-invoice.generator';
import { getPublicOrderByToken } from '@/modules/ordering/ordering.service';
import { commerceRepo } from '@/shared/data/repository';
import { MoneyXAF } from '@/shared/domain/money-xaf';
import { PhoneNumberCM } from '@/shared/domain/phone-cm';
import { hashTrackingToken } from '@/shared/security/crypto';

export const runtime = 'nodejs';

const generateReceiptSchema = z.object({
  receivingPhone: z.string().trim().min(9, 'Numéro de réception requis.').max(24),
  sendingPhone: z.string().trim().min(9, "Numéro d'envoi requis.").max(24),
  itemPackagingFees: z
    .record(z.string(), z.number().int('Montant entier requis.').min(0).max(10_000_000))
    .optional(),
  deliveryFeeXaf: z.number().int('Montant entier requis.').min(0).max(10_000_000).optional(),
  adminPassword: z.string().optional(),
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
 * le client ne peut pas generer ou telecharger de facture sans validation du service client.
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

/**
 * Generation du recu PDF par le service client a partir des deux numeros de transaction
 * Mobile Money (reception & envoi) et des montants d'emballage saisis par produit.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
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
        adminPassword: String(formData.get('adminPassword') ?? ''),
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

  const passwordValid = Boolean(
    parsed.data.adminPassword && verifyAdminPassword(parsed.data.adminPassword)
  );
  const session = passwordValid ? null : await getAdminSession();
  if (!passwordValid && !session) {
    return NextResponse.json(
      { error: 'Accès réservé au service client. Mot de passe administrateur requis.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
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
  const [order, adminOrder, storeSettings] = await Promise.all([
    getPublicOrderByToken(token),
    commerceRepo.getOrderByTrackingTokenHash(hashTrackingToken(token)),
    commerceRepo.getStoreSettings(),
  ]);

  if (!order) {
    return NextResponse.json(
      { error: 'Commande introuvable.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const feesMap = parsed.data.itemPackagingFees ?? {};
  const scope = session?.mode === 'local-dev-preview' ? 'service' : 'owner-ssr';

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

  if (adminOrder && (Object.keys(feesMap).length > 0 || parsed.data.deliveryFeeXaf !== undefined)) {
    try {
      await commerceRepo.updateOrderItemPackagingFees(
        adminOrder.id,
        feesMap,
        scope,
        deliveryMoney.toNumber()
      );
    } catch {
      // Ne bloque pas la generation du recu PDF
    }
  }

  if (
    adminOrder &&
    (adminOrder.order.status === 'PENDING_PAYMENT' ||
      adminOrder.order.status === 'AWAITING_PAYMENT_VERIFICATION')
  ) {
    try {
      await commerceRepo.transitionOrderStatus(adminOrder.id, 'PAID', scope);
    } catch {
      // Ne bloque pas la génération du reçu si la transition a déjà eu lieu.
    }
  }

  const nowIso = new Date().toISOString();
  const orderId = adminOrder?.id ?? order.orderNumber;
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
