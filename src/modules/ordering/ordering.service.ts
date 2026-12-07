import 'server-only';
import crypto from 'node:crypto';
import { checkoutSchema, retryPaymentSchema } from '@/modules/ordering/checkout.schema';
import { getPaymentGateway } from '@/modules/payment/notchpay.adapter';
import type { PaymentGatewayPort } from '@/modules/payment/payment-gateway.port';
import { invalidateCatalogCache } from '@/shared/cache/tags';
import { commerceRepo } from '@/shared/data/repository';
import { MoneyXAF } from '@/shared/domain/money-xaf';
import type { PaymentOperator } from '@/shared/domain/order-state';
import type { ProductSizeTier } from '@/shared/domain/packaging-matrix';
import {
  getPackagingMotifByCode,
  ITEM_PACKAGING_SIZE_LABELS,
  type ItemPackagingSizeChoice,
} from '@/shared/domain/packaging-motifs';
import { PhoneNumberCM } from '@/shared/domain/phone-cm';
import {
  generateTrackingToken,
  hashTrackingToken,
  isValidTrackingTokenFormat,
} from '@/shared/security/crypto';
import {
  DATA_WEBP_PREFIX,
  decodeAndValidateWebpDataUrl,
  MAX_RECEIPT_WEBP_BYTES,
} from '@/shared/security/webp';
import { getAppBaseUrl, isSupabaseServiceConfigured } from '@/shared/supabase/config';
import { createSupabaseServiceClient } from '@/shared/supabase/server';
import type {
  AdminOrderDTO,
  CheckoutOrderSummaryDTO,
  PublicOrderDTO,
} from '@/shared/types/commerce';
import {
  buildWhatsAppCheckoutMessage,
  buildWhatsAppShareUrl,
} from '@/shared/whatsapp/links';

const PAYMENT_RECEIPTS_BUCKET = 'payment-receipts';
const processedCheckoutIdempotencyKeys = new Set<string>();

export function resetCheckoutIdempotencyKeys(): void {
  processedCheckoutIdempotencyKeys.clear();
}

export class ValidationError extends Error {
  public readonly fieldErrors: Record<string, string[]>;

  constructor(message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ValidationError';
    this.fieldErrors = fieldErrors;
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Ressource introuvable.') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedWebhookError extends Error {
  constructor(message = 'Signature webhook invalide.') {
    super(message);
    this.name = 'UnauthorizedWebhookError';
  }
}

export class OrderStateConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrderStateConflictError';
  }
}

export interface CheckoutResult {
  trackingToken: string;
  order: PublicOrderDTO;
  storeName: string;
  wantsDelivery: boolean;
  whatsappUrl: string;
  whatsappMessage: string;
  idempotent?: boolean;
}

export function toCheckoutOrderSummary(order: PublicOrderDTO): CheckoutOrderSummaryDTO {
  return {
    orderNumber: order.orderNumber,
    subtotalXaf: order.subtotalXaf,
    totalXaf: order.totalXaf,
    status: order.status,
    createdAt: order.createdAt,
    items: order.items,
  };
}

export interface RetryPaymentResult {
  order: PublicOrderDTO;
  payment: {
    providerReference: string;
    operator: PaymentOperator;
    instructions: string;
    isSandbox: boolean;
    requiresManualVerification: boolean;
    checkoutUrl?: string;
  };
}

export interface ProcessWebhookResult {
  ok: true;
  idempotent: boolean;
  status: 'PAID' | 'PAYMENT_FAILED' | 'IGNORED' | 'UNKNOWN_REFERENCE';
  orderNumber?: string;
  invoiceNumber?: string;
  stockRestored?: boolean;
}

function getInstructionsForOperator(
  operator: PaymentOperator,
  requiresManualVerification = false
): string {
  if (requiresManualVerification) {
    return operator === 'ORANGE_MONEY'
      ? 'Votre preuve de dépôt Orange Money a été enregistrée. L’équipe Event Gift vérifie le transfert et valide votre facture officielle PDF.'
      : 'Votre preuve de dépôt MTN Mobile Money a été enregistrée. L’équipe Event Gift vérifie le transfert et valide votre facture officielle PDF.';
  }
  return operator === 'ORANGE_MONEY'
    ? 'Validez la demande Orange Money sur votre téléphone ou composez #150# pour confirmer le paiement (frais opérateur inclus).'
    : 'Validez la demande MTN Mobile Money sur votre téléphone ou composez *126# pour confirmer le paiement (frais opérateur inclus).';
}

async function storePaymentReceiptIfPresent(
  receiptDataUrl: string | null | undefined,
  orderNumber: string
): Promise<string | null> {
  if (!receiptDataUrl) return null;

  let webpBytes: Uint8Array;
  try {
    webpBytes = decodeAndValidateWebpDataUrl(receiptDataUrl, MAX_RECEIPT_WEBP_BYTES);
  } catch (err) {
    throw new ValidationError(
      err instanceof Error
        ? err.message
        : 'Capture du reçu invalide (WebP ≤ 150 Ko requis).',
      { receiptImageDataUrl: ['Capture WebP ≤ 150 Ko requise.'] }
    );
  }

  if (isSupabaseServiceConfigured()) {
    const client = createSupabaseServiceClient();
    const safeOrder = orderNumber.replace(/[^A-Za-z0-9_-]/g, '');
    const objectPath = `receipts/${safeOrder}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.webp`;

    const { error } = await client.storage
      .from(PAYMENT_RECEIPTS_BUCKET)
      .upload(objectPath, webpBytes, {
        contentType: 'image/webp',
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw new Error(`Impossible de sauvegarder le reçu : ${error.message}`);
    }
    return objectPath;
  }

  return `${DATA_WEBP_PREFIX}${Buffer.from(webpBytes).toString('base64')}`;
}

/**
 * Cree une commande invite dirigee vers WhatsApp :
 * - recalcul serveur exclusif XAF des articles uniquement (RG-01, RG-02),
 * - exclusion de la livraison et du type d'emballage sur le site (frais = 0 FCFA),
 * - aucun paiement ni generation de facture PDF sur le site,
 * - reservation atomique du stock et trace dans /admin (RG-05),
 * - generation du lien WhatsApp personnalise vers l'inbox de la boutique.
 */
export async function createWhatsAppOrder(rawInput: unknown): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(rawInput);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const firstError =
      flattened.formErrors[0] ??
      Object.values(flattened.fieldErrors).flat()[0] ??
      'Données de commande invalides.';
    throw new ValidationError(firstError, flattened.fieldErrors as Record<string, string[]>);
  }

  const data = parsed.data;

  // 1. Verification idempotence stricte contre les doubles clics (RG-06, RG-08)
  if (processedCheckoutIdempotencyKeys.has(data.idempotencyKey)) {
    throw new OrderStateConflictError(
      'Cette commande a déjà été enregistrée. Consultez votre récapitulatif ou actualisez la page.'
    );
  }
  const existingPayment = await commerceRepo.findPaymentByIdempotencyKey(data.idempotencyKey);
  if (existingPayment) {
    throw new OrderStateConflictError(
      'Cette commande a déjà été enregistrée. Consultez votre récapitulatif ou actualisez la page.'
    );
  }

  // 2. Agregation des lignes par produit + conservation du choix d'emballage
  const aggregatedItems = new Map<
    string,
    {
      quantity: number;
      packagingSize: ItemPackagingSizeChoice;
      packagingMotifLabel: string | null;
    }
  >();
  for (const item of data.items) {
    const prev = aggregatedItems.get(item.productId);
    const nextQty = (prev?.quantity ?? 0) + item.quantity;
    if (nextQty > 50) {
      throw new ValidationError('Quantité maximale dépassée pour un article (50 max).');
    }

    const size: ItemPackagingSizeChoice = item.packagingSize ?? prev?.packagingSize ?? 'NONE';
    let motifLabel: string | null = prev?.packagingMotifLabel ?? null;
    if (size === 'NONE') {
      motifLabel = null;
    } else if (item.packagingMotifCode) {
      const foundMotif = getPackagingMotifByCode(item.packagingMotifCode);
      motifLabel = foundMotif ? foundMotif.label : null;
    }

    aggregatedItems.set(item.productId, {
      quantity: nextQty,
      packagingSize: size,
      packagingMotifLabel: motifLabel,
    });
  }

  // 3. Lecture produits + recalcul serveur XAF strictement sur les articles (hors emballage et livraison)
  let subtotal = MoneyXAF.zero();
  let hasFragileItems = false;
  const loadedProducts: Array<{
    productId: string;
    name: string;
    sizeTier: ProductSizeTier;
    isFragile: boolean;
    packagingSize: ItemPackagingSizeChoice;
    packagingMotifLabel: string | null;
    unitPriceXaf: number;
    quantity: number;
    lineTotalXaf: number;
  }> = [];

  for (const [productId, entry] of aggregatedItems.entries()) {
    const product = await commerceRepo.getProductById(productId);
    if (!product || !product.isActive) {
      throw new ValidationError(
        "Un des articles sélectionnés n'est plus disponible à la vente."
      );
    }

    if (product.isFragile) {
      hasFragileItems = true;
    }

    const unitPrice = MoneyXAF.of(product.unitPriceXaf);
    const lineTotal = unitPrice.multiply(entry.quantity);
    subtotal = subtotal.add(lineTotal);

    // La taille d'emballage est toujours imposee selon le gabarit reel de l'article
    const enforcedPackagingSize: ItemPackagingSizeChoice =
      entry.packagingSize === 'NONE' ? 'NONE' : product.sizeTier;

    loadedProducts.push({
      productId: product.id,
      name: product.name,
      sizeTier: product.sizeTier,
      isFragile: product.isFragile,
      packagingSize: enforcedPackagingSize,
      packagingMotifLabel: enforcedPackagingSize === 'NONE' ? null : entry.packagingMotifLabel,
      unitPriceXaf: unitPrice.toNumber(),
      quantity: entry.quantity,
      lineTotalXaf: lineTotal.toNumber(),
    });
  }

  const orderItemsSnapshot = loadedProducts.map((p) => ({
    productId: p.productId,
    productNameSnapshot: p.name,
    sizeTierSnapshot: p.sizeTier,
    isFragileSnapshot: p.isFragile,
    packagingSizeSnapshot: p.packagingSize,
    packagingMotifSnapshot: p.packagingMotifLabel,
    packagingFeeXaf: 0,
    unitPriceXaf: p.unitPriceXaf,
    quantity: p.quantity,
    lineTotalXaf: p.lineTotalXaf,
  }));

  const [deliveryZones, storeSettings] = await Promise.all([
    commerceRepo.listDeliveryZones(true),
    commerceRepo.getStoreSettings(),
  ]);
  const fallbackZone = deliveryZones.find((z) => z.isPickup) ?? deliveryZones[0];

  // 4. Generation jeton de suivi haute entropie (seul le hash SHA-256 est stocke : RG-08)
  const { token, tokenHash } = generateTrackingToken();

  // 5. Reservation atomique du stock et insertion de la trace de commande dans /admin (RG-03, RG-05)
  const { order } = await commerceRepo.createOrderWithReservedStock({
    trackingTokenHash: tokenHash,
    customerName: data.customerName,
    customerEmail: null,
    recipientName: null,
    packagingOptionId: null,
    packagingQualitySnapshot: 'NONE',
    packagingNameSnapshot: 'Hors site (WhatsApp)',
    packagingFeeXaf: 0,
    giftMessage: data.customerNote,
    deliveryZoneId: fallbackZone?.id ?? '',
    deliveryZoneNameSnapshot: data.wantsDelivery
      ? 'Livraison demandée (à convenir sur WhatsApp)'
      : 'Retrait sur place (sans livraison)',
    deliveryAddress: data.customerNote ?? (data.wantsDelivery ? 'À convenir sur WhatsApp' : 'Retrait sur place'),
    deliveryFeeXaf: 0,
    hasFragileItems,
    subtotalXaf: subtotal.toNumber(),
    totalXaf: subtotal.toNumber(),
    initialStatus: 'PENDING_PAYMENT',
    items: orderItemsSnapshot,
  });

  processedCheckoutIdempotencyKeys.add(data.idempotencyKey);

  const whatsappMessage = buildWhatsAppCheckoutMessage({
    orderNumber: order.orderNumber,
    items: loadedProducts.map((item) => {
      let packagingSummary: string | null = null;
      if (item.packagingSize !== 'NONE') {
        const sizeLabel = ITEM_PACKAGING_SIZE_LABELS[item.packagingSize];
        packagingSummary = item.packagingMotifLabel
          ? `${sizeLabel} — Motif ${item.packagingMotifLabel}`
          : sizeLabel;
      }
      return {
        name: item.name,
        quantity: item.quantity,
        unitPriceXaf: item.unitPriceXaf,
        lineTotalXaf: item.lineTotalXaf,
        packagingSummary,
      };
    }),
    totalXaf: subtotal.toNumber(),
    customerName: data.customerName,
    wantsDelivery: data.wantsDelivery,
    customerNote: data.customerNote,
  });
  const whatsappUrl = buildWhatsAppShareUrl(whatsappMessage, storeSettings.whatsappPhone);

  return {
    trackingToken: token,
    order,
    storeName: storeSettings.storeName,
    wantsDelivery: Boolean(data.wantsDelivery),
    whatsappUrl,
    whatsappMessage,
  };
}

export const createGuestOrderAndInitiatePayment = createWhatsAppOrder;

/**
 * Recupere une commande interne a partir du tracking_token en clair (RG-08).
 * Reserve aux pages/API internes authentifiees par session gestionnaire.
 */
export async function getPublicOrderByToken(token: string): Promise<PublicOrderDTO | null> {
  if (!isValidTrackingTokenFormat(token)) {
    return null;
  }
  const tokenHash = hashTrackingToken(token);
  const found = await commerceRepo.getOrderByTrackingTokenHash(tokenHash);
  return found ? found.order : null;
}

/**
 * Recupere une commande interne par identifiant UUID ou par tracking_token en clair.
 */
export async function getInternalOrderByTokenOrId(
  tokenOrId: string
): Promise<{ id: string; order: PublicOrderDTO; token: string | null } | null> {
  if (isValidTrackingTokenFormat(tokenOrId)) {
    const tokenHash = hashTrackingToken(tokenOrId);
    const found = await commerceRepo.getOrderByTrackingTokenHash(tokenHash);
    return found ? { id: found.id, order: found.order, token: tokenOrId } : null;
  }
  const byId = await commerceRepo.getOrderById(tokenOrId, 'service');
  return byId ? { id: byId.id, order: byId, token: null } : null;
}

/**
 * Relance en 1 clic une commande PAYMENT_FAILED (nouvelle preuve recu ou nouveau push MoMo).
 */
export async function retryPaymentForOrderToken(
  token: string,
  rawInput: unknown,
  deps?: { paymentGateway?: PaymentGatewayPort }
): Promise<RetryPaymentResult> {
  if (!isValidTrackingTokenFormat(token)) {
    throw new NotFoundError('Commande introuvable.');
  }

  const parsed = retryPaymentSchema.safeParse(rawInput);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const firstError =
      flattened.formErrors[0] ??
      Object.values(flattened.fieldErrors).flat()[0] ??
      'Données de relance invalides.';
    throw new ValidationError(firstError, flattened.fieldErrors as Record<string, string[]>);
  }

  const tokenHash = hashTrackingToken(token);
  const found = await commerceRepo.getOrderByTrackingTokenHash(tokenHash);
  if (!found) {
    throw new NotFoundError('Commande introuvable.');
  }

  const data = parsed.data;
  const normalizedPhone = PhoneNumberCM.parse(data.payerPhone).e164;
  const gateway = deps?.paymentGateway ?? getPaymentGateway();

  const existingPayment = await commerceRepo.findPaymentByIdempotencyKey(data.idempotencyKey);
  if (existingPayment) {
    if (existingPayment.orderId !== found.id) {
      throw new OrderStateConflictError(
        "Cette clé d'idempotence est déjà associée à une autre transaction."
      );
    }
    return {
      order: found.order,
      payment: {
        providerReference: existingPayment.providerReference,
        operator: existingPayment.operator,
        instructions: getInstructionsForOperator(
          existingPayment.operator,
          existingPayment.provider === 'DIRECT_DEPOSIT'
        ),
        isSandbox: existingPayment.provider === 'SANDBOX_NOTCHPAY',
        requiresManualVerification: existingPayment.provider === 'DIRECT_DEPOSIT',
      },
    };
  }

  if (found.order.status !== 'PAYMENT_FAILED') {
    throw new OrderStateConflictError(
      'Seule une commande dont le paiement a échoué peut être relancée.'
    );
  }

  if (gateway.mode === 'direct_deposit') {
    const hasSms = Boolean(data.smsReference && data.smsReference.trim().length >= 4);
    const hasReceipt = Boolean(data.receiptImageDataUrl);
    if (!hasSms && !hasReceipt) {
      throw new ValidationError(
        'Veuillez saisir une référence SMS ou joindre la capture du reçu (WebP ≤ 150 Ko).'
      );
    }
  }

  let validatedReceiptDataUrl: string | null = null;
  if (data.receiptImageDataUrl) {
    try {
      decodeAndValidateWebpDataUrl(data.receiptImageDataUrl, MAX_RECEIPT_WEBP_BYTES);
      validatedReceiptDataUrl = data.receiptImageDataUrl;
    } catch (err) {
      throw new ValidationError(
        err instanceof Error ? err.message : 'Capture du reçu invalide (WebP ≤ 150 Ko).'
      );
    }
  }

  const targetStatus =
    gateway.mode === 'direct_deposit'
      ? 'AWAITING_PAYMENT_VERIFICATION'
      : 'PENDING_PAYMENT';

  const reopened = await commerceRepo.reopenFailedOrderForRetry(found.id, targetStatus);

  let storedReceiptPath: string | null = null;
  let initResult;
  try {
    storedReceiptPath = await storePaymentReceiptIfPresent(
      validatedReceiptDataUrl,
      reopened.orderNumber
    );

    initResult = await gateway.initiateMobileMoney({
      orderNumber: reopened.orderNumber,
      amountXaf: reopened.totalXaf,
      operator: data.operator,
      payerPhone: normalizedPhone,
      customerName: reopened.customerName,
      customerEmail: reopened.customerEmail,
      idempotencyKey: data.idempotencyKey,
      callbackUrl: `${getAppBaseUrl()}/suivi/${token}`,
      smsReference: data.smsReference,
      hasReceiptImage: Boolean(storedReceiptPath),
    });
  } catch (err) {
    try {
      await commerceRepo.transitionOrderStatus(found.id, 'PAYMENT_FAILED');
    } catch {
      // ignore
    }
    throw err;
  }

  await commerceRepo.createPaymentAttempt({
    orderId: found.id,
    operator: data.operator,
    provider: initResult.provider,
    providerReference: initResult.providerReference,
    idempotencyKey: data.idempotencyKey,
    payerPhone: normalizedPhone,
    amountXaf: reopened.totalXaf,
    status: initResult.status,
    smsReference: data.smsReference ?? null,
    receiptImagePath: storedReceiptPath,
  });

  const refreshed = await commerceRepo.getOrderByTrackingTokenHash(tokenHash);

  return {
    order: refreshed?.order ?? found.order,
    payment: {
      providerReference: initResult.providerReference,
      operator: data.operator,
      instructions: initResult.instructions,
      isSandbox: initResult.isSandbox,
      requiresManualVerification: initResult.requiresManualVerification,
      checkoutUrl: initResult.checkoutUrl,
    },
  };
}

/**
 * Validation ou refus en 1 clic par l'administrateur d'une commande anterieure en attente de verification.
 * Aucune facture PDF n'est generee ni envoyee par le site.
 */
export async function verifyDirectDepositPaymentByOwner(
  orderId: string,
  decision: 'APPROVE' | 'REJECT'
): Promise<AdminOrderDTO> {
  const order = await commerceRepo.getOrderById(orderId, 'service');
  if (!order) {
    throw new NotFoundError('Commande introuvable.');
  }

  if (order.status !== 'AWAITING_PAYMENT_VERIFICATION' && order.status !== 'PENDING_PAYMENT') {
    throw new OrderStateConflictError(
      `La commande ${order.orderNumber} n'est pas en attente de confirmation (statut actuel : ${order.status}).`
    );
  }

  const payment = order.latestPayment;
  if (!payment || !payment.providerReference) {
    return commerceRepo.transitionOrderStatus(
      orderId,
      decision === 'APPROVE' ? 'PAID' : 'CANCELLED',
      'service'
    );
  }

  if (decision === 'APPROVE') {
    const confirmed = await commerceRepo.confirmPaymentAndIssueInvoice(
      payment.providerReference,
      { verifiedByOwner: true, verifiedAt: new Date().toISOString() },
      order.totalXaf
    );
    if (!confirmed) {
      throw new NotFoundError('Paiement introuvable lors de la validation.');
    }
    return confirmed.order;
  }

  const failed = await commerceRepo.failPaymentAndReleaseStock(
    payment.providerReference,
    'FAILED',
    { rejectedByOwner: true, rejectedAt: new Date().toISOString() }
  );
  if (!failed) {
    throw new NotFoundError('Paiement introuvable lors du refus.');
  }
  if (failed.stockRestored) {
    invalidateCatalogCache();
  }
  return failed.order;
}

/**
 * Traite les webhooks Notch Pay (conserve pour compatibilite, sans generation de facture PDF).
 */
export async function processPaymentWebhook(
  rawBody: string,
  signatureHeader: string | null,
  deps?: {
    paymentGateway?: PaymentGatewayPort;
  }
): Promise<ProcessWebhookResult> {
  const gateway = deps?.paymentGateway ?? getPaymentGateway();

  if (!gateway.verifyWebhookSignature(rawBody, signatureHeader)) {
    throw new UnauthorizedWebhookError('Signature webhook HMAC-SHA256 invalide.');
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    throw new ValidationError('Corps JSON du webhook invalide.');
  }

  const event = gateway.parseWebhookEvent(payload);
  if (event.eventType === 'IGNORED' || !event.providerReference) {
    return { ok: true, idempotent: true, status: 'IGNORED' };
  }

  const rawPayloadObj =
    typeof payload === 'object' && payload !== null
      ? (payload as Record<string, unknown>)
      : undefined;

  if (event.eventType === 'PAYMENT_CONFIRMED') {
    const existingPayment = await commerceRepo.findPaymentByProviderReference(
      event.providerReference
    );
    if (!existingPayment) {
      return { ok: true, idempotent: true, status: 'UNKNOWN_REFERENCE' };
    }

    if (event.currency !== undefined && event.currency !== 'XAF') {
      throw new ValidationError(
        `Devise webhook invalide (${event.currency}) : XAF obligatoire.`
      );
    }
    if (!gateway.isSandbox && event.currency !== 'XAF') {
      throw new ValidationError('Devise XAF manquante dans le webhook live.');
    }

    if (event.amountXaf !== undefined) {
      if (event.amountXaf < 0 || event.amountXaf !== existingPayment.amountXaf) {
        throw new ValidationError(
          `Montant webhook incohérent : attendu ${existingPayment.amountXaf} XAF.`
        );
      }
    } else if (!gateway.isSandbox) {
      throw new ValidationError('Montant XAF manquant dans le webhook live.');
    }

    if (!gateway.isSandbox) {
      const apiCheck = await gateway.verifyTransactionStatus(event.providerReference);
      if (
        !apiCheck.verified ||
        apiCheck.status !== 'CONFIRMED' ||
        apiCheck.currency !== 'XAF' ||
        apiCheck.amountXaf !== existingPayment.amountXaf
      ) {
        throw new ValidationError(
          'Contre-vérification API Notch Pay échouée : transaction non confirmée ou montant incohérent.'
        );
      }
    }

    const expectedAmount = event.amountXaf ?? existingPayment.amountXaf;
    let confirmed;
    try {
      confirmed = await commerceRepo.confirmPaymentAndIssueInvoice(
        event.providerReference,
        rawPayloadObj,
        expectedAmount
      );
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.includes('AMOUNT_MISMATCH') ||
          err.message.includes('INVALID_ORDER_STATE_FOR_PAYMENT'))
      ) {
        throw new OrderStateConflictError(err.message);
      }
      throw err;
    }

    if (!confirmed) {
      return { ok: true, idempotent: true, status: 'UNKNOWN_REFERENCE' };
    }

    return {
      ok: true,
      idempotent: confirmed.alreadyConfirmed,
      status: 'PAID',
      orderNumber: confirmed.order.orderNumber,
    };
  }

  const failureStatus = event.eventType === 'PAYMENT_EXPIRED' ? 'EXPIRED' : 'FAILED';
  const failed = await commerceRepo.failPaymentAndReleaseStock(
    event.providerReference,
    failureStatus,
    rawPayloadObj
  );
  if (!failed) {
    return { ok: true, idempotent: true, status: 'UNKNOWN_REFERENCE' };
  }

  if (failed.stockRestored) {
    invalidateCatalogCache();
  }

  return {
    ok: true,
    idempotent: failed.alreadyProcessed,
    status: 'PAYMENT_FAILED',
    orderNumber: failed.order.orderNumber,
    stockRestored: failed.stockRestored,
  };
}

/**
 * La generation de facture PDF sur le site est volontairement desactivee :
 * le site produit uniquement la liste des articles et le total rediriges vers WhatsApp.
 */
export async function getInvoicePdfForToken(
  _token: string
): Promise<{ pdfBytes: Uint8Array; invoiceNumber: string; orderNumber: string } | null> {
  return null;
}
