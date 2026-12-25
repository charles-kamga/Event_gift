import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  SEED_CATEGORIES,
  SEED_DELIVERY_ZONES,
  SEED_PACKAGING_OPTIONS,
  SEED_PRODUCTS,
  SEED_STORE_SETTINGS,
} from '@/shared/data/seed-data';
import { MoneyXAF } from '@/shared/domain/money-xaf';
import {
  assertValidOrderTransition,
  type OrderStatus,
  type PaymentOperator,
  type PaymentStatus,
} from '@/shared/domain/order-state';
import type { PackagingQuality, ProductSizeTier } from '@/shared/domain/packaging-matrix';
import type { ItemPackagingSizeChoice } from '@/shared/domain/packaging-motifs';
import { generateInvoiceNumber, generateOrderNumber } from '@/shared/security/crypto';
import { isTestRuntime } from '@/shared/supabase/config';
import type {
  AdminOrderDTO,
  CategoryDTO,
  DeliveryZoneDTO,
  InvoiceDTO,
  OrderItemDTO,
  PackagingOptionDTO,
  PaymentSummaryDTO,
  ProductDTO,
  PublicOrderDTO,
  StoreSettingsDTO,
} from '@/shared/types/commerce';

export interface StoredOrderRecord {
  id: string;
  orderNumber: string;
  trackingTokenHash: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  recipientName: string | null;
  packagingOptionId: string | null;
  packagingQualitySnapshot: PackagingQuality;
  packagingNameSnapshot: string;
  packagingFeeXaf: number;
  giftMessage: string | null;
  deliveryZoneId: string;
  deliveryZoneNameSnapshot: string;
  deliveryAddress: string;
  deliveryFeeXaf: number;
  hasFragileItems: boolean;
  subtotalXaf: number;
  totalXaf: number;
  status: OrderStatus;
  stockReleased: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredPaymentRecord extends PaymentSummaryDTO {
  idempotencyKey: string;
  receiptImagePath: string | null;
  rawPayload: Record<string, unknown> | null;
  updatedAt: string;
}

export interface StoredAdminSessionRecord {
  id: string;
  tokenHash: string;
  actorRole: 'owner';
  label: string;
  userAgent: string | null;
  ipHint: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revokedAt: string | null;
}

export interface StoredAdminLoginAttempt {
  clientKey: string;
  failureCount: number;
  firstFailedAt: string;
  lockedUntil: string | null;
  updatedAt: string;
}

interface LocalDatabaseState {
  storeSettings: StoreSettingsDTO;
  categories: CategoryDTO[];
  products: ProductDTO[];
  packagingOptions: PackagingOptionDTO[];
  deliveryZones: DeliveryZoneDTO[];
  orders: StoredOrderRecord[];
  orderItems: OrderItemDTO[];
  payments: StoredPaymentRecord[];
  invoices: InvoiceDTO[];
  adminSessions: StoredAdminSessionRecord[];
  adminLoginAttempts: StoredAdminLoginAttempt[];
  orderSequence: number;
  invoiceSequence: number;
}

const DATA_FILE_PATH = path.join(process.cwd(), '.local-data', 'store-v2.json');

function createInitialState(): LocalDatabaseState {
  return {
    storeSettings: structuredClone(SEED_STORE_SETTINGS),
    categories: structuredClone(SEED_CATEGORIES),
    products: structuredClone(SEED_PRODUCTS),
    packagingOptions: structuredClone(SEED_PACKAGING_OPTIONS),
    deliveryZones: structuredClone(SEED_DELIVERY_ZONES),
    orders: [],
    orderItems: [],
    payments: [],
    invoices: [],
    adminSessions: [],
    adminLoginAttempts: [],
    orderSequence: 0,
    invoiceSequence: 0,
  };
}

declare global {
  // eslint-disable-next-line no-var
  var __electroluxLocalState: LocalDatabaseState | undefined;
}

const LEGACY_BRAND_NAME_RE = /(?:event|wedding)\s*gift/gi;
const LEGACY_EXACT_BRAND_RE = /^(?:event|wedding)\s*gift$/i;
const LEGACY_BRAND_LOGO_RE = /^\/brand\/(?:event|wedding)-gift-/i;

export function migrateLegacyBrandDefaults(state: LocalDatabaseState): boolean {
  let changed = false;

  if (LEGACY_BRAND_NAME_RE.test(state.storeSettings.storeName)) {
    LEGACY_BRAND_NAME_RE.lastIndex = 0;
    state.storeSettings.storeName = state.storeSettings.storeName.replace(
      LEGACY_BRAND_NAME_RE,
      'ELECTROLUX'
    );
    changed = true;
  }
  if (
    state.storeSettings.logoPath &&
    LEGACY_BRAND_LOGO_RE.test(state.storeSettings.logoPath)
  ) {
    state.storeSettings.logoPath = '/brand/electrolux-logo-transparent.png';
    changed = true;
  }
  if (LEGACY_EXACT_BRAND_RE.test(state.storeSettings.orangeMoneyName)) {
    state.storeSettings.orangeMoneyName = 'ELECTROLUX';
    changed = true;
  }
  if (LEGACY_EXACT_BRAND_RE.test(state.storeSettings.mtnMomoName)) {
    state.storeSettings.mtnMomoName = 'ELECTROLUX';
    changed = true;
  }
  if (LEGACY_BRAND_NAME_RE.test(state.storeSettings.invoiceFooterNote)) {
    LEGACY_BRAND_NAME_RE.lastIndex = 0;
    state.storeSettings.invoiceFooterNote = state.storeSettings.invoiceFooterNote.replace(
      LEGACY_BRAND_NAME_RE,
      'ELECTROLUX'
    );
    changed = true;
  }

  for (const cat of state.categories) {
    if (cat.slug === 'cadeaux-de-mariage') {
      cat.name = "Cadeaux d'Événements & Coffrets";
      cat.slug = 'cadeaux-evenements';
      cat.description =
        'Sélections raffinées prêtes à offrir pour mariages, anniversaires, naissances, crémaillères et fêtes.';
      changed = true;
    }
  }

  for (const prod of state.products) {
    if (prod.categorySlug === 'cadeaux-de-mariage') {
      prod.categoryName = "Cadeaux d'Événements & Coffrets";
      prod.categorySlug = 'cadeaux-evenements';
      changed = true;
    }
    if (prod.description.includes('Classique incontournable des listes de mariage.')) {
      prod.description = prod.description.replace(
        'Classique incontournable des listes de mariage.',
        "Classique incontournable à offrir pour un mariage, une crémaillère ou un anniversaire."
      );
      changed = true;
    }
    if (prod.description.includes('Un cadeau de mariage élégant prêt à offrir.')) {
      prod.description = prod.description.replace(
        'Un cadeau de mariage élégant prêt à offrir.',
        'Un cadeau raffiné prêt à offrir pour toute grande occasion.'
      );
      changed = true;
    }
  }

  for (const opt of state.packagingOptions) {
    if (opt.code === 'PREMIUM' && opt.name === 'Emballage Premium Mariage + Carte message') {
      opt.name = 'Emballage Premium Prestige + Carte de vœux';
      opt.description =
        'Papier nacré Or Prestige, nœud satiné et carte de vœux personnalisée pour votre événement.';
      changed = true;
    }
  }

  return changed;
}

function loadState(): LocalDatabaseState {
  if (globalThis.__electroluxLocalState) {
    return globalThis.__electroluxLocalState;
  }

  if (!isTestRuntime()) {
    try {
      if (fs.existsSync(DATA_FILE_PATH)) {
        const raw = fs.readFileSync(DATA_FILE_PATH, 'utf8');
        const parsed = JSON.parse(raw) as LocalDatabaseState;
        if (parsed && parsed.storeSettings && Array.isArray(parsed.products)) {
          if (!Array.isArray(parsed.adminSessions)) parsed.adminSessions = [];
          if (!Array.isArray(parsed.adminLoginAttempts)) parsed.adminLoginAttempts = [];
          if (migrateLegacyBrandDefaults(parsed)) {
            persistState(parsed);
          }
          globalThis.__electroluxLocalState = parsed;
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh seed
    }
  }

  const fresh = createInitialState();
  globalThis.__electroluxLocalState = fresh;
  return fresh;
}

function persistState(state: LocalDatabaseState): void {
  if (isTestRuntime()) return;
  try {
    fs.mkdirSync(path.dirname(DATA_FILE_PATH), { recursive: true });
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only serverless environments
  }
}

export function resetLocalStore(): void {
  globalThis.__electroluxLocalState = createInitialState();
}

function enrichProduct(product: ProductDTO, categories: CategoryDTO[]): ProductDTO {
  const category = categories.find((c) => c.id === product.categoryId);
  return {
    ...product,
    categoryName: category?.name ?? product.categoryName,
    categorySlug: category?.slug ?? product.categorySlug,
  };
}

function toPaymentSummary(payment: StoredPaymentRecord): PaymentSummaryDTO {
  return {
    id: payment.id,
    orderId: payment.orderId,
    operator: payment.operator,
    provider: payment.provider,
    providerReference: payment.providerReference,
    amountXaf: payment.amountXaf,
    status: payment.status,
    payerPhone: payment.payerPhone,
    smsReference: payment.smsReference ?? null,
    hasReceiptImage: Boolean(payment.receiptImagePath),
    confirmedAt: payment.confirmedAt,
    verifiedByOwnerAt: payment.verifiedByOwnerAt ?? null,
    createdAt: payment.createdAt,
  };
}

function buildPublicOrder(state: LocalDatabaseState, order: StoredOrderRecord): PublicOrderDTO {
  const items = state.orderItems
    .filter((i) => i.orderId === order.id)
    .map((i) => ({ ...i }));
  const orderPayments = state.payments
    .filter((p) => p.orderId === order.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const confirmedPayment = orderPayments.find((p) => p.status === 'CONFIRMED');
  const chosenPayment = confirmedPayment ?? orderPayments[0];
  const latestPayment = chosenPayment ? toPaymentSummary(chosenPayment) : null;
  const invoice = state.invoices.find((inv) => inv.orderId === order.id) ?? null;

  return {
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    recipientName: order.recipientName,
    packagingOptionId: order.packagingOptionId,
    packagingQualitySnapshot: order.packagingQualitySnapshot,
    packagingNameSnapshot: order.packagingNameSnapshot,
    packagingFeeXaf: order.packagingFeeXaf,
    giftMessage: order.giftMessage,
    deliveryZoneId: order.deliveryZoneId,
    deliveryZoneNameSnapshot: order.deliveryZoneNameSnapshot,
    deliveryAddress: order.deliveryAddress,
    deliveryFeeXaf: order.deliveryFeeXaf,
    hasFragileItems: order.hasFragileItems,
    subtotalXaf: order.subtotalXaf,
    totalXaf: order.totalXaf,
    status: order.status,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items,
    latestPayment,
    invoice: invoice ? { ...invoice } : null,
  };
}

function buildAdminOrder(state: LocalDatabaseState, order: StoredOrderRecord): AdminOrderDTO {
  return {
    ...buildPublicOrder(state, order),
    id: order.id,
    stockReleased: order.stockReleased,
  };
}

export const localStore = {
  getStoreSettings(): StoreSettingsDTO {
    return { ...loadState().storeSettings };
  },

  updateStoreSettings(
    patch: Partial<
      Pick<
        StoreSettingsDTO,
        | 'storeName'
        | 'tagline'
        | 'whatsappPhone'
        | 'orangeMoneyPhone'
        | 'orangeMoneyName'
        | 'mtnMomoPhone'
        | 'mtnMomoName'
        | 'logoPath'
        | 'city'
        | 'invoiceFooterNote'
      >
    >
  ): StoreSettingsDTO {
    const state = loadState();
    state.storeSettings = {
      ...state.storeSettings,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    persistState(state);
    return { ...state.storeSettings };
  },

  listCategories(includeInactive = false): CategoryDTO[] {
    const state = loadState();
    return state.categories
      .filter((c) => includeInactive || c.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
      .map((c) => ({ ...c }));
  },

  getCategoryById(id: string): CategoryDTO | null {
    const state = loadState();
    const found = state.categories.find((c) => c.id === id);
    return found ? { ...found } : null;
  },

  createCategory(input: {
    name: string;
    slug: string;
    description?: string;
    displayOrder?: number;
    isActive?: boolean;
  }): CategoryDTO {
    const state = loadState();
    if (state.categories.some((c) => c.slug === input.slug)) {
      throw new Error(`Une catégorie avec le slug « ${input.slug} » existe déjà.`);
    }
    const maxOrder = state.categories.reduce(
      (max, c) => Math.max(max, c.displayOrder),
      0
    );
    const created: CategoryDTO = {
      id: crypto.randomUUID(),
      name: input.name,
      slug: input.slug,
      description: input.description ?? '',
      displayOrder: input.displayOrder ?? maxOrder + 1,
      isActive: input.isActive ?? true,
    };
    state.categories.push(created);
    persistState(state);
    return { ...created };
  },

  updateCategory(
    id: string,
    patch: Partial<{
      name: string;
      slug: string;
      description: string;
      displayOrder: number;
      isActive: boolean;
    }>
  ): CategoryDTO {
    const state = loadState();
    const idx = state.categories.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new Error('Catégorie introuvable.');
    }
    if (
      patch.slug !== undefined &&
      state.categories.some((c) => c.id !== id && c.slug === patch.slug)
    ) {
      throw new Error(`Une catégorie avec le slug « ${patch.slug} » existe déjà.`);
    }
    const updated: CategoryDTO = {
      ...state.categories[idx]!,
      ...patch,
    };
    state.categories[idx] = updated;
    persistState(state);
    return { ...updated };
  },

  deleteCategory(id: string): void {
    const state = loadState();
    const idx = state.categories.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new Error('Catégorie introuvable.');
    }
    const linkedProductsCount = state.products.filter((p) => p.categoryId === id).length;
    if (linkedProductsCount > 0) {
      throw new Error(
        `Impossible de supprimer cette catégorie : ${linkedProductsCount} produit(s) y sont encore rattachés.`
      );
    }
    state.categories.splice(idx, 1);
    persistState(state);
  },

  listProducts(options?: {
    includeInactive?: boolean;
    categorySlug?: string;
    weddingOnly?: boolean;
    featuredOnly?: boolean;
    search?: string;
  }): ProductDTO[] {
    const state = loadState();
    const q = options?.search?.trim().toLowerCase();
    return state.products
      .map((p) => enrichProduct(p, state.categories))
      .filter((p) => (options?.includeInactive ? true : p.isActive))
      .filter((p) => (options?.categorySlug ? p.categorySlug === options.categorySlug : true))
      .filter((p) => (options?.weddingOnly ? p.isWeddingGift : true))
      .filter((p) => (options?.featuredOnly ? p.isFeatured : true))
      .filter((p) =>
        q
          ? p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            (p.categoryName?.toLowerCase().includes(q) ?? false)
          : true
      )
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.name.localeCompare(b.name));
  },

  getProductBySlug(slug: string, includeInactive = false): ProductDTO | null {
    const state = loadState();
    const found = state.products.find(
      (p) => p.slug === slug && (includeInactive || p.isActive)
    );
    return found ? enrichProduct(found, state.categories) : null;
  },

  getProductById(id: string): ProductDTO | null {
    const state = loadState();
    const found = state.products.find((p) => p.id === id);
    return found ? enrichProduct(found, state.categories) : null;
  },

  createProduct(input: {
    categoryId: string;
    name: string;
    slug: string;
    description: string;
    unitPriceXaf: number;
    sizeTier?: ProductSizeTier;
    isFragile?: boolean;
    imagePath?: string | null;
    isWeddingGift?: boolean;
    isFeatured?: boolean;
    isActive?: boolean;
  }): ProductDTO {
    const state = loadState();
    MoneyXAF.of(input.unitPriceXaf);
    if (state.products.some((p) => p.slug === input.slug)) {
      throw new Error(`Un produit avec le slug « ${input.slug} » existe déjà.`);
    }
    const now = new Date().toISOString();
    const created: ProductDTO = {
      id: crypto.randomUUID(),
      categoryId: input.categoryId,
      name: input.name,
      slug: input.slug,
      description: input.description,
      unitPriceXaf: input.unitPriceXaf,
      sizeTier: input.sizeTier ?? 'MEDIUM',
      isFragile: input.isFragile ?? false,
      imagePath: input.imagePath ?? null,
      isWeddingGift: input.isWeddingGift ?? false,
      isFeatured: input.isFeatured ?? false,
      isActive: input.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    state.products.push(created);
    persistState(state);
    return enrichProduct(created, state.categories);
  },

  updateProduct(
    id: string,
    patch: Partial<{
      categoryId: string;
      name: string;
      slug: string;
      description: string;
      unitPriceXaf: number;
      sizeTier: ProductSizeTier;
      isFragile: boolean;
      imagePath: string | null;
      isWeddingGift: boolean;
      isFeatured: boolean;
      isActive: boolean;
    }>
  ): ProductDTO {
    const state = loadState();
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error('Produit introuvable.');
    }
    if (patch.unitPriceXaf !== undefined) {
      MoneyXAF.of(patch.unitPriceXaf);
    }
    const current = state.products[idx]!;
    const updated: ProductDTO = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    state.products[idx] = updated;
    persistState(state);
    return enrichProduct(updated, state.categories);
  },

  deleteProduct(id: string): void {
    const state = loadState();
    const hasOrderRef = state.orderItems.some((item) => item.productId === id);
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx === -1) return;

    if (hasOrderRef) {
      state.products[idx] = {
        ...state.products[idx]!,
        isActive: false,
        updatedAt: new Date().toISOString(),
      };
    } else {
      state.products.splice(idx, 1);
    }
    persistState(state);
  },

  listPackagingOptions(includeInactive = false): PackagingOptionDTO[] {
    const state = loadState();
    return state.packagingOptions
      .filter((o) => includeInactive || o.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((o) => ({ ...o }));
  },

  updatePackagingOption(
    id: string,
    patch: Partial<
      Pick<
        PackagingOptionDTO,
        | 'name'
        | 'description'
        | 'priceXaf'
        | 'priceSmallXaf'
        | 'priceMediumXaf'
        | 'priceLargeXaf'
        | 'supportsGiftMessage'
        | 'isActive'
      >
    >
  ): PackagingOptionDTO {
    const state = loadState();
    const idx = state.packagingOptions.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error("Option d'emballage introuvable.");
    if (patch.priceXaf !== undefined) MoneyXAF.of(patch.priceXaf);
    if (patch.priceSmallXaf !== undefined) MoneyXAF.of(patch.priceSmallXaf);
    if (patch.priceMediumXaf !== undefined) MoneyXAF.of(patch.priceMediumXaf);
    if (patch.priceLargeXaf !== undefined) MoneyXAF.of(patch.priceLargeXaf);

    const current = state.packagingOptions[idx]!;
    const nextMedium = patch.priceMediumXaf ?? current.priceMediumXaf;
    state.packagingOptions[idx] = {
      ...current,
      ...patch,
      priceXaf: patch.priceXaf ?? nextMedium,
    };
    persistState(state);
    return { ...state.packagingOptions[idx]! };
  },

  listDeliveryZones(includeInactive = false): DeliveryZoneDTO[] {
    const state = loadState();
    return state.deliveryZones
      .filter((z) => includeInactive || z.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((z) => ({ ...z }));
  },

  updateDeliveryZone(
    id: string,
    patch: Partial<
      Pick<DeliveryZoneDTO, 'zoneName' | 'neighborhoodsHint' | 'feeXaf' | 'isIntercity' | 'isActive'>
    >
  ): DeliveryZoneDTO {
    const state = loadState();
    const idx = state.deliveryZones.findIndex((z) => z.id === id);
    if (idx === -1) throw new Error('Zone de livraison introuvable.');
    if (patch.feeXaf !== undefined) MoneyXAF.of(patch.feeXaf);
    state.deliveryZones[idx] = {
      ...state.deliveryZones[idx]!,
      ...patch,
    };
    persistState(state);
    return { ...state.deliveryZones[idx]! };
  },

  createOrderWithReservedStock(input: {
    trackingTokenHash: string;
    customerName: string;
    customerEmail: string | null;
    recipientName: string | null;
    packagingOptionId: string | null;
    packagingQualitySnapshot: PackagingQuality;
    packagingNameSnapshot: string;
    packagingFeeXaf: number;
    giftMessage: string | null;
    deliveryZoneId: string;
    deliveryZoneNameSnapshot: string;
    deliveryAddress: string;
    deliveryFeeXaf: number;
    hasFragileItems: boolean;
    subtotalXaf: number;
    totalXaf: number;
    initialStatus?: 'PENDING_PAYMENT' | 'AWAITING_PAYMENT_VERIFICATION';
    items: Array<{
      productId: string;
      productNameSnapshot: string;
      sizeTierSnapshot: ProductSizeTier;
      isFragileSnapshot: boolean;
      packagingSizeSnapshot: ItemPackagingSizeChoice;
      packagingMotifSnapshot: string | null;
      packagingFeeXaf: number;
      unitPriceXaf: number;
      quantity: number;
      lineTotalXaf: number;
    }>;
  }): { orderId: string; order: PublicOrderDTO } {
    const state = loadState();

    const requestedByProduct = new Map<string, number>();
    for (const item of input.items) {
      if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
        throw new Error('Quantité article invalide.');
      }
      requestedByProduct.set(
        item.productId,
        (requestedByProduct.get(item.productId) ?? 0) + item.quantity
      );
    }

    for (const productId of requestedByProduct.keys()) {
      const prod = state.products.find((p) => p.id === productId && p.isActive);
      if (!prod) {
        throw new Error("Un des articles sélectionnés n'est plus disponible à la vente.");
      }
    }

    const now = new Date().toISOString();
    state.orderSequence += 1;
    const orderId = crypto.randomUUID();
    const orderRecord: StoredOrderRecord = {
      id: orderId,
      orderNumber: generateOrderNumber(state.orderSequence),
      trackingTokenHash: input.trackingTokenHash,
      customerName: input.customerName,
      customerPhone: null,
      customerEmail: input.customerEmail,
      recipientName: input.recipientName,
      packagingOptionId: input.packagingOptionId,
      packagingQualitySnapshot: input.packagingQualitySnapshot,
      packagingNameSnapshot: input.packagingNameSnapshot,
      packagingFeeXaf: input.packagingFeeXaf,
      giftMessage: input.giftMessage,
      deliveryZoneId: input.deliveryZoneId,
      deliveryZoneNameSnapshot: input.deliveryZoneNameSnapshot,
      deliveryAddress: input.deliveryAddress,
      deliveryFeeXaf: input.deliveryFeeXaf,
      hasFragileItems: input.hasFragileItems,
      subtotalXaf: input.subtotalXaf,
      totalXaf: input.totalXaf,
      status: input.initialStatus ?? 'PENDING_PAYMENT',
      stockReleased: false,
      createdAt: now,
      updatedAt: now,
    };

    state.orders.push(orderRecord);

    for (const item of input.items) {
      state.orderItems.push({
        id: crypto.randomUUID(),
        orderId,
        productId: item.productId,
        productNameSnapshot: item.productNameSnapshot,
        sizeTierSnapshot: item.sizeTierSnapshot,
        isFragileSnapshot: item.isFragileSnapshot,
        packagingSizeSnapshot: item.packagingSizeSnapshot,
        packagingMotifSnapshot: item.packagingMotifSnapshot,
        packagingFeeXaf: item.packagingFeeXaf,
        unitPriceXaf: item.unitPriceXaf,
        quantity: item.quantity,
        lineTotalXaf: item.lineTotalXaf,
      });
    }

    persistState(state);
    return { orderId, order: buildPublicOrder(state, orderRecord) };
  },

  updateOrderItemPackagingFees(
    orderId: string,
    feesByItemId: Record<string, number>,
    deliveryFeeXaf?: number
  ): AdminOrderDTO {
    const state = loadState();
    const orderIdx = state.orders.findIndex((o) => o.id === orderId);
    if (orderIdx === -1) throw new Error('Commande introuvable.');

    const order = state.orders[orderIdx]!;
    let totalPackaging = MoneyXAF.zero();

    for (let i = 0; i < state.orderItems.length; i += 1) {
      const item = state.orderItems[i]!;
      if (item.orderId !== orderId) continue;
      const nextFee = feesByItemId[item.id];
      const feeMoney =
        nextFee !== undefined ? MoneyXAF.of(nextFee) : MoneyXAF.of(item.packagingFeeXaf);
      state.orderItems[i] = {
        ...item,
        packagingFeeXaf: feeMoney.toNumber(),
      };
      totalPackaging = totalPackaging.add(feeMoney);
    }

    const deliveryMoney =
      deliveryFeeXaf !== undefined
        ? MoneyXAF.of(deliveryFeeXaf)
        : MoneyXAF.of(order.deliveryFeeXaf);

    const total = MoneyXAF.of(order.subtotalXaf)
      .add(totalPackaging)
      .add(deliveryMoney);

    state.orders[orderIdx] = {
      ...order,
      packagingFeeXaf: totalPackaging.toNumber(),
      deliveryFeeXaf: deliveryMoney.toNumber(),
      totalXaf: total.toNumber(),
      updatedAt: new Date().toISOString(),
    };
    persistState(state);
    return buildAdminOrder(state, state.orders[orderIdx]!);
  },

  createPaymentAttempt(input: {
    orderId: string;
    operator: PaymentOperator;
    provider: string;
    providerReference: string;
    idempotencyKey: string;
    payerPhone: string;
    amountXaf: number;
    status?: PaymentStatus;
    smsReference?: string | null;
    receiptImagePath?: string | null;
    rawPayload?: Record<string, unknown> | null;
  }): StoredPaymentRecord {
    const state = loadState();
    const existingByIdemp = state.payments.find(
      (p) => p.idempotencyKey === input.idempotencyKey
    );
    if (existingByIdemp) {
      if (existingByIdemp.orderId !== input.orderId) {
        throw new Error('CONFLICT_IDEMPOTENCY_KEY');
      }
      return { ...existingByIdemp };
    }
    const existingByRef = state.payments.find(
      (p) => p.providerReference === input.providerReference
    );
    if (existingByRef) {
      if (existingByRef.orderId !== input.orderId) {
        throw new Error('CONFLICT_PROVIDER_REFERENCE');
      }
      return { ...existingByRef };
    }

    const now = new Date().toISOString();
    const payment: StoredPaymentRecord = {
      id: crypto.randomUUID(),
      orderId: input.orderId,
      operator: input.operator,
      provider: input.provider,
      providerReference: input.providerReference,
      idempotencyKey: input.idempotencyKey,
      payerPhone: input.payerPhone,
      amountXaf: input.amountXaf,
      status: input.status ?? 'PENDING',
      smsReference: input.smsReference ?? null,
      receiptImagePath: input.receiptImagePath ?? null,
      hasReceiptImage: Boolean(input.receiptImagePath),
      rawPayload: input.rawPayload ?? null,
      confirmedAt: null,
      verifiedByOwnerAt: null,
      createdAt: now,
      updatedAt: now,
    };
    state.payments.push(payment);
    persistState(state);
    return { ...payment };
  },

  findPaymentByIdempotencyKey(idempotencyKey: string): StoredPaymentRecord | null {
    const state = loadState();
    const found = state.payments.find((p) => p.idempotencyKey === idempotencyKey);
    return found ? { ...found } : null;
  },

  findPaymentByProviderReference(providerReference: string): StoredPaymentRecord | null {
    const state = loadState();
    const found = state.payments.find((p) => p.providerReference === providerReference);
    return found ? { ...found } : null;
  },

  findPaymentById(paymentId: string): StoredPaymentRecord | null {
    const state = loadState();
    const found = state.payments.find((p) => p.id === paymentId);
    return found ? { ...found } : null;
  },

  getOrderByTrackingTokenHash(tokenHash: string): { id: string; order: PublicOrderDTO } | null {
    const state = loadState();
    const found = state.orders.find((o) => o.trackingTokenHash === tokenHash);
    if (!found) return null;
    return { id: found.id, order: buildPublicOrder(state, found) };
  },

  getOrderById(orderId: string): AdminOrderDTO | null {
    const state = loadState();
    const found = state.orders.find((o) => o.id === orderId);
    return found ? buildAdminOrder(state, found) : null;
  },

  listAllOrdersForAdmin(): AdminOrderDTO[] {
    const state = loadState();
    return [...state.orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => buildAdminOrder(state, o));
  },

  confirmPaymentAndIssueInvoice(
    providerReference: string,
    rawPayload?: Record<string, unknown>,
    expectedAmountXaf?: number
  ): {
    alreadyConfirmed: boolean;
    order: AdminOrderDTO;
    invoice: InvoiceDTO;
  } | null {
    const state = loadState();
    const payment = state.payments.find((p) => p.providerReference === providerReference);
    if (!payment) return null;

    const order = state.orders.find((o) => o.id === payment.orderId);
    if (!order) return null;

    if (payment.status === 'CONFIRMED') {
      const existingInvoice = state.invoices.find((inv) => inv.orderId === order.id);
      if (existingInvoice) {
        return {
          alreadyConfirmed: true,
          order: buildAdminOrder(state, order),
          invoice: { ...existingInvoice },
        };
      }
    }

    if (
      expectedAmountXaf !== undefined &&
      (payment.amountXaf !== expectedAmountXaf || order.totalXaf !== expectedAmountXaf)
    ) {
      throw new Error(
        `AMOUNT_MISMATCH: attendu ${order.totalXaf} XAF, reçu ${expectedAmountXaf} XAF.`
      );
    }

    if (order.status !== 'PENDING_PAYMENT' && order.status !== 'AWAITING_PAYMENT_VERIFICATION') {
      throw new Error(
        `INVALID_ORDER_STATE_FOR_PAYMENT: impossible d'acquitter une commande au statut ${order.status}.`
      );
    }

    const now = new Date().toISOString();
    const wasManualVerification = order.status === 'AWAITING_PAYMENT_VERIFICATION';
    payment.status = 'CONFIRMED';
    payment.confirmedAt = now;
    if (wasManualVerification) {
      payment.verifiedByOwnerAt = now;
    }
    payment.updatedAt = now;
    if (rawPayload) payment.rawPayload = rawPayload;

    assertValidOrderTransition(order.status, 'PAID');
    order.status = 'PAID';
    order.updatedAt = now;

    let invoice = state.invoices.find((inv) => inv.orderId === order.id);
    if (!invoice) {
      state.invoiceSequence += 1;
      invoice = {
        id: crypto.randomUUID(),
        orderId: order.id,
        invoiceNumber: generateInvoiceNumber(state.invoiceSequence),
        issuedAt: now,
      };
      state.invoices.push(invoice);
    }

    persistState(state);
    return {
      alreadyConfirmed: false,
      order: buildAdminOrder(state, order),
      invoice: { ...invoice },
    };
  },

  failPaymentAndReleaseStock(
    providerReference: string,
    failureStatus: 'FAILED' | 'EXPIRED' = 'FAILED',
    rawPayload?: Record<string, unknown>
  ): { alreadyProcessed: boolean; stockRestored: boolean; order: AdminOrderDTO } | null {
    const state = loadState();
    const payment = state.payments.find((p) => p.providerReference === providerReference);
    if (!payment) return null;

    const order = state.orders.find((o) => o.id === payment.orderId);
    if (!order) return null;

    if (
      payment.status === 'CONFIRMED' ||
      payment.status === 'FAILED' ||
      payment.status === 'EXPIRED'
    ) {
      return {
        alreadyProcessed: true,
        stockRestored: false,
        order: buildAdminOrder(state, order),
      };
    }

    const now = new Date().toISOString();
    payment.status = failureStatus;
    payment.updatedAt = now;
    if (rawPayload) payment.rawPayload = rawPayload;

    const orderPayments = state.payments
      .filter((p) => p.orderId === order.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const latestAttempt = orderPayments[0];
    const isLatestAttempt = !latestAttempt || latestAttempt.id === payment.id;

    if (
      isLatestAttempt &&
      (order.status === 'PENDING_PAYMENT' || order.status === 'AWAITING_PAYMENT_VERIFICATION')
    ) {
      assertValidOrderTransition(order.status, 'PAYMENT_FAILED');
      order.status = 'PAYMENT_FAILED';
      order.updatedAt = now;
    }

    persistState(state);
    return {
      alreadyProcessed: false,
      stockRestored: false,
      order: buildAdminOrder(state, order),
    };
  },

  reopenFailedOrderForRetry(
    orderId: string,
    targetStatus: 'PENDING_PAYMENT' | 'AWAITING_PAYMENT_VERIFICATION' = 'PENDING_PAYMENT'
  ): AdminOrderDTO {
    const state = loadState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Commande introuvable.');
    assertValidOrderTransition(order.status, targetStatus);

    order.status = targetStatus;
    order.updatedAt = new Date().toISOString();
    persistState(state);
    return buildAdminOrder(state, order);
  },

  transitionOrderStatus(orderId: string, nextStatus: OrderStatus): AdminOrderDTO {
    const state = loadState();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Commande introuvable.');

    assertValidOrderTransition(order.status, nextStatus);
    order.status = nextStatus;
    order.updatedAt = new Date().toISOString();

    persistState(state);
    return buildAdminOrder(state, order);
  },

  expireStalePendingOrders(ttlMinutes = 1440): number {
    const state = loadState();
    const cutoffMs = Date.now() - Math.max(ttlMinutes, 5) * 60_000;
    const now = new Date().toISOString();
    let expired = 0;

    for (const order of state.orders) {
      if (order.status !== 'PENDING_PAYMENT') continue;
      if (Date.parse(order.createdAt) >= cutoffMs) continue;

      order.status = 'PAYMENT_FAILED';
      order.updatedAt = now;
      for (const payment of state.payments) {
        if (
          payment.orderId === order.id &&
          (payment.status === 'INITIATED' || payment.status === 'PENDING')
        ) {
          payment.status = 'EXPIRED';
          payment.updatedAt = now;
        }
      }
      order.stockReleased = true;
      expired += 1;
    }

    if (expired > 0) {
      persistState(state);
    }
    return expired;
  },

  createAdminSession(input: {
    id: string;
    tokenHash: string;
    label: string;
    userAgent: string | null;
    ipHint: string | null;
    expiresAt: string;
  }): StoredAdminSessionRecord {
    const state = loadState();
    const now = new Date().toISOString();
    const record: StoredAdminSessionRecord = {
      id: input.id,
      tokenHash: input.tokenHash,
      actorRole: 'owner',
      label: input.label,
      userAgent: input.userAgent,
      ipHint: input.ipHint,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: input.expiresAt,
      revokedAt: null,
    };
    state.adminSessions.push(record);
    persistState(state);
    return { ...record };
  },

  findActiveAdminSessionByTokenHash(
    tokenHash: string,
    nowMs = Date.now()
  ): StoredAdminSessionRecord | null {
    const state = loadState();
    const found = state.adminSessions.find(
      (s) =>
        s.tokenHash === tokenHash &&
        s.revokedAt === null &&
        Date.parse(s.expiresAt) > nowMs
    );
    return found ? { ...found } : null;
  },

  touchAdminSession(id: string, newExpiresAt: string, nowIso = new Date().toISOString()): void {
    const state = loadState();
    const found = state.adminSessions.find((s) => s.id === id && s.revokedAt === null);
    if (!found) return;
    found.lastSeenAt = nowIso;
    found.expiresAt = newExpiresAt;
    persistState(state);
  },

  revokeAdminSessionById(id: string): void {
    const state = loadState();
    const found = state.adminSessions.find((s) => s.id === id);
    if (!found || found.revokedAt !== null) return;
    found.revokedAt = new Date().toISOString();
    persistState(state);
  },

  revokeAllOtherAdminSessions(exceptId: string): number {
    const state = loadState();
    const now = new Date().toISOString();
    let count = 0;
    for (const s of state.adminSessions) {
      if (s.id !== exceptId && s.revokedAt === null) {
        s.revokedAt = now;
        count += 1;
      }
    }
    if (count > 0) {
      persistState(state);
    }
    return count;
  },

  listActiveAdminSessions(nowMs = Date.now()): StoredAdminSessionRecord[] {
    const state = loadState();
    return state.adminSessions
      .filter((s) => s.revokedAt === null && Date.parse(s.expiresAt) > nowMs)
      .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
      .map((s) => ({ ...s }));
  },

  getAdminLoginAttempt(clientKey: string): StoredAdminLoginAttempt | null {
    const state = loadState();
    const found = state.adminLoginAttempts.find((a) => a.clientKey === clientKey);
    return found ? { ...found } : null;
  },

  upsertAdminLoginAttempt(input: StoredAdminLoginAttempt): void {
    const state = loadState();
    const idx = state.adminLoginAttempts.findIndex((a) => a.clientKey === input.clientKey);
    if (idx === -1) {
      state.adminLoginAttempts.push({ ...input });
    } else {
      state.adminLoginAttempts[idx] = { ...input };
    }
    persistState(state);
  },

  clearAdminLoginAttempt(clientKey: string): void {
    const state = loadState();
    const before = state.adminLoginAttempts.length;
    state.adminLoginAttempts = state.adminLoginAttempts.filter(
      (a) => a.clientKey !== clientKey
    );
    if (state.adminLoginAttempts.length !== before) {
      persistState(state);
    }
  },
};
