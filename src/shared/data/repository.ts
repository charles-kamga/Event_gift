import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  localStore,
  type StoredAdminLoginAttempt,
  type StoredAdminSessionRecord,
  type StoredPaymentRecord,
} from '@/shared/data/local-store';
import { MoneyXAF } from '@/shared/domain/money-xaf';
import {
  assertValidOrderTransition,
  type OrderStatus,
  type PaymentOperator,
  type PaymentStatus,
} from '@/shared/domain/order-state';
import {
  normalizePackagingQuality,
  PRODUCT_SIZE_TIERS,
  type PackagingQuality,
  type ProductSizeTier,
} from '@/shared/domain/packaging-matrix';
import type { ItemPackagingSizeChoice } from '@/shared/domain/packaging-motifs';
import { resolveWhatsAppPhoneFromEnv } from '@/shared/domain/phone-cm';
import {
  assertLocalFallbackAllowed,
  isStrictProductionRuntime,
  isSupabaseConfigured,
  isSupabaseServiceConfigured,
} from '@/shared/supabase/config';
import {
  createSupabasePublicClient,
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from '@/shared/supabase/server';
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

export type RepoClientScope = 'owner-ssr' | 'service';

function toIntXaf(value: unknown): number {
  const n = typeof value === 'string' ? Number(value) : Number(value);
  return MoneyXAF.of(n).toNumber();
}

function toSizeTier(value: unknown): ProductSizeTier {
  if (typeof value === 'string' && (PRODUCT_SIZE_TIERS as readonly string[]).includes(value)) {
    return value as ProductSizeTier;
  }
  return 'MEDIUM';
}

const LEGACY_BRAND_TEXT_RE = /(?:event|wedding)\s*gift/gi;
const LEGACY_BRAND_LOGO_PATH_RE = /^\/brand\/(?:event|wedding)-gift-/i;

function normalizeLegacyBrandText(value: string, fallback: string): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.replace(LEGACY_BRAND_TEXT_RE, 'ELECTROLUX');
}

function normalizeLegacyBrandLogoPath(value: unknown): string | null {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  if (LEGACY_BRAND_LOGO_PATH_RE.test(raw)) {
    return '/brand/electrolux-logo-transparent.png';
  }
  return raw;
}

function mapStoreSettingsRow(row: Record<string, unknown>): StoreSettingsDTO {
  return {
    id: Number(row.id ?? 1),
    storeName: normalizeLegacyBrandText(
      String(row.store_name ?? ''),
      'ELECTROLUX — Ton cadeau sur mesure'
    ),
    tagline: String(row.tagline ?? ''),
    whatsappPhone: String(row.whatsapp_phone ?? ''),
    orangeMoneyPhone: String(row.orange_money_phone ?? row.whatsapp_phone ?? '+237699000000'),
    orangeMoneyName: normalizeLegacyBrandText(
      String(row.orange_money_name ?? 'ELECTROLUX'),
      'ELECTROLUX'
    ),
    mtnMomoPhone: String(row.mtn_momo_phone ?? '+237677000000'),
    mtnMomoName: normalizeLegacyBrandText(
      String(row.mtn_momo_name ?? 'ELECTROLUX'),
      'ELECTROLUX'
    ),
    logoPath: normalizeLegacyBrandLogoPath(row.logo_path),
    city: String(row.city ?? 'Yaoundé'),
    invoiceFooterNote: normalizeLegacyBrandText(String(row.invoice_footer_note ?? ''), ''),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapCategoryRow(row: Record<string, unknown>): CategoryDTO {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description ?? ''),
    displayOrder: Number(row.display_order ?? 0),
    isActive: Boolean(row.is_active),
  };
}

function mapProductRow(
  row: Record<string, unknown>,
  categories?: CategoryDTO[]
): ProductDTO {
  const categoryId = String(row.category_id);
  const cat = categories?.find((c) => c.id === categoryId);
  const embedded = row.categories as { name?: string; slug?: string } | null | undefined;
  return {
    id: String(row.id),
    categoryId,
    categoryName: embedded?.name ?? cat?.name,
    categorySlug: embedded?.slug ?? cat?.slug,
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description ?? ''),
    unitPriceXaf: toIntXaf(row.unit_price_xaf),
    sizeTier: toSizeTier(row.size_tier),
    isFragile: Boolean(row.is_fragile),
    imagePath: row.image_path ? String(row.image_path) : null,
    isWeddingGift: Boolean(row.is_wedding_gift),
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapPackagingRow(row: Record<string, unknown>): PackagingOptionDTO {
  const legacyPrice = toIntXaf(row.price_xaf ?? 0);
  return {
    id: String(row.id),
    code: String(row.code),
    name: String(row.name),
    description: String(row.description ?? ''),
    priceXaf: legacyPrice,
    priceSmallXaf:
      row.price_small_xaf !== undefined && row.price_small_xaf !== null
        ? toIntXaf(row.price_small_xaf)
        : legacyPrice,
    priceMediumXaf:
      row.price_medium_xaf !== undefined && row.price_medium_xaf !== null
        ? toIntXaf(row.price_medium_xaf)
        : legacyPrice,
    priceLargeXaf:
      row.price_large_xaf !== undefined && row.price_large_xaf !== null
        ? toIntXaf(row.price_large_xaf)
        : legacyPrice,
    supportsGiftMessage: Boolean(row.supports_gift_message),
    displayOrder: Number(row.display_order ?? 0),
    isActive: Boolean(row.is_active),
  };
}

function mapDeliveryZoneRow(row: Record<string, unknown>): DeliveryZoneDTO {
  return {
    id: String(row.id),
    code: String(row.code),
    city: String(row.city ?? 'Yaoundé'),
    zoneName: String(row.zone_name),
    neighborhoodsHint: String(row.neighborhoods_hint ?? ''),
    feeXaf: toIntXaf(row.fee_xaf),
    isPickup: Boolean(row.is_pickup),
    isIntercity: Boolean(row.is_intercity),
    displayOrder: Number(row.display_order ?? 0),
    isActive: Boolean(row.is_active),
  };
}

function toItemPackagingSize(raw: unknown): ItemPackagingSizeChoice {
  const upper = String(raw ?? 'NONE').toUpperCase();
  if (upper === 'SMALL' || upper === 'MEDIUM' || upper === 'LARGE') return upper;
  return 'NONE';
}

function mapOrderItemRow(row: Record<string, unknown>): OrderItemDTO {
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    productId: String(row.product_id),
    productNameSnapshot: String(row.product_name_snapshot),
    sizeTierSnapshot: toSizeTier(row.size_tier_snapshot),
    isFragileSnapshot: Boolean(row.is_fragile_snapshot),
    packagingSizeSnapshot: toItemPackagingSize(row.packaging_size_snapshot),
    packagingMotifSnapshot: row.packaging_motif_snapshot
      ? String(row.packaging_motif_snapshot)
      : null,
    packagingFeeXaf:
      row.packaging_fee_xaf !== undefined && row.packaging_fee_xaf !== null
        ? toIntXaf(row.packaging_fee_xaf)
        : 0,
    unitPriceXaf: toIntXaf(row.unit_price_xaf),
    quantity: Number(row.quantity),
    lineTotalXaf: toIntXaf(row.line_total_xaf),
  };
}

function mapPaymentRow(row: Record<string, unknown>): StoredPaymentRecord {
  const receiptPath = row.receipt_image_path ? String(row.receipt_image_path) : null;
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    operator: String(row.operator) as PaymentOperator,
    provider: String(row.provider ?? 'DIRECT_DEPOSIT'),
    providerReference: String(row.provider_reference),
    idempotencyKey: String(row.idempotency_key),
    payerPhone: String(row.payer_phone),
    amountXaf: toIntXaf(row.amount_xaf),
    status: String(row.status) as PaymentStatus,
    smsReference: row.sms_reference ? String(row.sms_reference) : null,
    receiptImagePath: receiptPath,
    hasReceiptImage: Boolean(receiptPath),
    rawPayload: (row.raw_payload as Record<string, unknown> | null) ?? null,
    confirmedAt: row.confirmed_at ? String(row.confirmed_at) : null,
    verifiedByOwnerAt: row.verified_by_owner_at ? String(row.verified_by_owner_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at ?? row.created_at),
  };
}

function mapInvoiceRow(row: Record<string, unknown>): InvoiceDTO {
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    invoiceNumber: String(row.invoice_number),
    issuedAt: String(row.issued_at),
  };
}

function mapOrderToPublic(
  row: Record<string, unknown>,
  items: OrderItemDTO[],
  payments: PaymentSummaryDTO[],
  invoice: InvoiceDTO | null
): PublicOrderDTO {
  const sortedPayments = [...payments].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  const confirmedPayment = sortedPayments.find((p) => p.status === 'CONFIRMED');
  return {
    orderNumber: String(row.order_number),
    customerName: String(row.customer_name),
    customerPhone: row.customer_phone ? String(row.customer_phone) : null,
    customerEmail: row.customer_email ? String(row.customer_email) : null,
    recipientName: row.recipient_name ? String(row.recipient_name) : null,
    packagingOptionId: row.packaging_option_id ? String(row.packaging_option_id) : null,
    packagingQualitySnapshot: normalizePackagingQuality(
      String(row.packaging_quality_snapshot ?? 'NONE')
    ),
    packagingNameSnapshot: String(row.packaging_name_snapshot),
    packagingFeeXaf: toIntXaf(row.packaging_fee_xaf),
    giftMessage: row.gift_message ? String(row.gift_message) : null,
    deliveryZoneId: String(row.delivery_zone_id),
    deliveryZoneNameSnapshot: String(row.delivery_zone_name_snapshot),
    deliveryAddress: String(row.delivery_address),
    deliveryFeeXaf: toIntXaf(row.delivery_fee_xaf),
    hasFragileItems: Boolean(row.has_fragile_items),
    subtotalXaf: toIntXaf(row.subtotal_xaf),
    totalXaf: toIntXaf(row.total_xaf),
    status: String(row.status) as OrderStatus,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    items,
    latestPayment: confirmedPayment ?? sortedPayments[0] ?? null,
    invoice,
  };
}

function mapOrderToAdmin(
  row: Record<string, unknown>,
  items: OrderItemDTO[],
  payments: PaymentSummaryDTO[],
  invoice: InvoiceDTO | null
): AdminOrderDTO {
  return {
    ...mapOrderToPublic(row, items, payments, invoice),
    id: String(row.id),
    stockReleased: Boolean(row.stock_released),
  };
}

async function getPrivilegedClient(_scope: RepoClientScope): Promise<SupabaseClient> {
  if (isSupabaseServiceConfigured()) {
    return createSupabaseServiceClient();
  }
  assertLocalFallbackAllowed('supabase-service-client');
  return createSupabaseServerClient();
}

async function fetchSupabaseOrderRelations(
  client: SupabaseClient,
  orderIds: string[]
): Promise<{
  itemsByOrder: Map<string, OrderItemDTO[]>;
  paymentsByOrder: Map<string, PaymentSummaryDTO[]>;
  invoiceByOrder: Map<string, InvoiceDTO>;
}> {
  const itemsByOrder = new Map<string, OrderItemDTO[]>();
  const paymentsByOrder = new Map<string, PaymentSummaryDTO[]>();
  const invoiceByOrder = new Map<string, InvoiceDTO>();
  if (orderIds.length === 0) return { itemsByOrder, paymentsByOrder, invoiceByOrder };

  const [itemsRes, paymentsRes, invoicesRes] = await Promise.all([
    client.from('order_items').select('*').in('order_id', orderIds),
    client.from('payments').select('*').in('order_id', orderIds),
    client.from('invoices').select('*').in('order_id', orderIds),
  ]);

  for (const row of (itemsRes.data ?? []) as Record<string, unknown>[]) {
    const item = mapOrderItemRow(row);
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }
  for (const row of (paymentsRes.data ?? []) as Record<string, unknown>[]) {
    const p = mapPaymentRow(row);
    const list = paymentsByOrder.get(p.orderId) ?? [];
    list.push({
      id: p.id,
      orderId: p.orderId,
      operator: p.operator,
      provider: p.provider,
      providerReference: p.providerReference,
      amountXaf: p.amountXaf,
      status: p.status,
      payerPhone: p.payerPhone,
      smsReference: p.smsReference,
      hasReceiptImage: p.hasReceiptImage,
      confirmedAt: p.confirmedAt,
      verifiedByOwnerAt: p.verifiedByOwnerAt,
      createdAt: p.createdAt,
    });
    paymentsByOrder.set(p.orderId, list);
  }
  for (const row of (invoicesRes.data ?? []) as Record<string, unknown>[]) {
    const inv = mapInvoiceRow(row);
    invoiceByOrder.set(inv.orderId, inv);
  }

  return { itemsByOrder, paymentsByOrder, invoiceByOrder };
}

export const commerceRepo = {
  isUsingSupabase(): boolean {
    return isSupabaseConfigured();
  },

  async checkDatabaseHealth(): Promise<{
    ok: boolean;
    backend: 'supabase' | 'local';
    latencyMs: number;
  }> {
    const started = Date.now();
    if (!isSupabaseConfigured()) {
      if (isStrictProductionRuntime()) {
        return { ok: false, backend: 'supabase', latencyMs: Date.now() - started };
      }
      localStore.getStoreSettings();
      return { ok: true, backend: 'local', latencyMs: Date.now() - started };
    }
    if (isStrictProductionRuntime() && !isSupabaseServiceConfigured()) {
      return { ok: false, backend: 'supabase', latencyMs: Date.now() - started };
    }
    const client = createSupabasePublicClient();
    const { error } = await client.from('store_settings').select('id').limit(1);
    if (error) {
      return { ok: false, backend: 'supabase', latencyMs: Date.now() - started };
    }
    return { ok: true, backend: 'supabase', latencyMs: Date.now() - started };
  },

  async getStoreSettings(): Promise<StoreSettingsDTO> {
    let settings: StoreSettingsDTO;
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('getStoreSettings');
      settings = localStore.getStoreSettings();
    } else {
      const client = createSupabasePublicClient();
      const { data, error } = await client.from('store_settings').select('*').eq('id', 1).single();
      if (error || !data) {
        if (isStrictProductionRuntime()) {
          throw new Error('Paramètres boutique introuvables en base Supabase.');
        }
        settings = localStore.getStoreSettings();
      } else {
        settings = mapStoreSettingsRow(data as Record<string, unknown>);
      }
    }
    return {
      ...settings,
      whatsappPhone: resolveWhatsAppPhoneFromEnv(settings.whatsappPhone),
    };
  },

  async updateStoreSettings(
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
    >,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<StoreSettingsDTO> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('updateStoreSettings');
      return localStore.updateStoreSettings(patch);
    }
    const client = await getPrivilegedClient(scope);
    const payload: Record<string, unknown> = {};
    if (patch.storeName !== undefined) payload.store_name = patch.storeName;
    if (patch.tagline !== undefined) payload.tagline = patch.tagline;
    if (patch.whatsappPhone !== undefined) payload.whatsapp_phone = patch.whatsappPhone;
    if (patch.orangeMoneyPhone !== undefined) payload.orange_money_phone = patch.orangeMoneyPhone;
    if (patch.orangeMoneyName !== undefined) payload.orange_money_name = patch.orangeMoneyName;
    if (patch.mtnMomoPhone !== undefined) payload.mtn_momo_phone = patch.mtnMomoPhone;
    if (patch.mtnMomoName !== undefined) payload.mtn_momo_name = patch.mtnMomoName;
    if (patch.logoPath !== undefined) payload.logo_path = patch.logoPath;
    if (patch.city !== undefined) payload.city = patch.city;
    if (patch.invoiceFooterNote !== undefined) payload.invoice_footer_note = patch.invoiceFooterNote;

    const { data, error } = await client
      .from('store_settings')
      .update(payload)
      .eq('id', 1)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Erreur mise à jour boutique.');
    return mapStoreSettingsRow(data as Record<string, unknown>);
  },

  async listCategories(
    includeInactive = false,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<CategoryDTO[]> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('listCategories');
      return localStore.listCategories(includeInactive);
    }
    const client = includeInactive
      ? await getPrivilegedClient(scope)
      : createSupabasePublicClient();
    let query = client
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ((data ?? []) as Record<string, unknown>[]).map(mapCategoryRow);
  },

  async getCategoryById(
    id: string,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<CategoryDTO | null> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('getCategoryById');
      return localStore.getCategoryById(id);
    }
    const client = await getPrivilegedClient(scope);
    const { data, error } = await client
      .from('categories')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) return null;
    return mapCategoryRow(data as Record<string, unknown>);
  },

  async createCategory(
    input: {
      name: string;
      slug: string;
      description?: string;
      displayOrder?: number;
      isActive?: boolean;
    },
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<CategoryDTO> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('createCategory');
      return localStore.createCategory(input);
    }
    const client = await getPrivilegedClient(scope);
    const { data, error } = await client
      .from('categories')
      .insert({
        name: input.name,
        slug: input.slug,
        description: input.description ?? '',
        display_order: input.displayOrder ?? 0,
        is_active: input.isActive ?? true,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Erreur création catégorie.');
    return mapCategoryRow(data as Record<string, unknown>);
  },

  async updateCategory(
    id: string,
    patch: Partial<{
      name: string;
      slug: string;
      description: string;
      displayOrder: number;
      isActive: boolean;
    }>,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<CategoryDTO> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('updateCategory');
      return localStore.updateCategory(id, patch);
    }
    const client = await getPrivilegedClient(scope);
    const payload: Record<string, unknown> = {};
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.slug !== undefined) payload.slug = patch.slug;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.displayOrder !== undefined) payload.display_order = patch.displayOrder;
    if (patch.isActive !== undefined) payload.is_active = patch.isActive;

    const { data, error } = await client
      .from('categories')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Erreur mise à jour catégorie.');
    return mapCategoryRow(data as Record<string, unknown>);
  },

  async deleteCategory(id: string, scope: RepoClientScope = 'owner-ssr'): Promise<void> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('deleteCategory');
      localStore.deleteCategory(id);
      return;
    }
    const client = await getPrivilegedClient(scope);
    const { count, error: countError } = await client
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);
    if (countError) throw new Error(countError.message);
    if ((count ?? 0) > 0) {
      throw new Error(
        `Impossible de supprimer cette catégorie : ${count} produit(s) y sont encore rattachés.`
      );
    }
    const { error } = await client.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listProducts(
    options?: {
      includeInactive?: boolean;
      categorySlug?: string;
      weddingOnly?: boolean;
      featuredOnly?: boolean;
      search?: string;
    },
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<ProductDTO[]> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('listProducts');
      return localStore.listProducts(options);
    }
    const client = options?.includeInactive
      ? await getPrivilegedClient(scope)
      : createSupabasePublicClient();
    let query = client
      .from('products')
      .select('*, categories(name, slug)')
      .order('is_featured', { ascending: false })
      .order('name', { ascending: true });

    if (!options?.includeInactive) query = query.eq('is_active', true);
    if (options?.weddingOnly) query = query.eq('is_wedding_gift', true);
    if (options?.featuredOnly) query = query.eq('is_featured', true);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    let mapped = ((data ?? []) as Record<string, unknown>[]).map((r) => mapProductRow(r));
    if (options?.categorySlug) {
      mapped = mapped.filter((p) => p.categorySlug === options.categorySlug);
    }
    if (options?.search?.trim()) {
      const q = options.search.trim().toLowerCase();
      mapped = mapped.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.categoryName?.toLowerCase().includes(q) ?? false)
      );
    }
    return mapped;
  },

  async getProductBySlug(
    slug: string,
    includeInactive = false,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<ProductDTO | null> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('getProductBySlug');
      return localStore.getProductBySlug(slug, includeInactive);
    }
    const client = includeInactive
      ? await getPrivilegedClient(scope)
      : createSupabasePublicClient();
    let query = client.from('products').select('*, categories(name, slug)').eq('slug', slug);
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query.maybeSingle();
    if (error || !data) return null;
    return mapProductRow(data as Record<string, unknown>);
  },

  async getProductById(
    id: string,
    scope?: RepoClientScope
  ): Promise<ProductDTO | null> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('getProductById');
      return localStore.getProductById(id);
    }
    const client = scope
      ? await getPrivilegedClient(scope)
      : isSupabaseServiceConfigured()
        ? createSupabaseServiceClient()
        : createSupabasePublicClient();
    const { data, error } = await client
      .from('products')
      .select('*, categories(name, slug)')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) return null;
    return mapProductRow(data as Record<string, unknown>);
  },

  async createProduct(
    input: {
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
    },
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<ProductDTO> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('createProduct');
      return localStore.createProduct(input);
    }
    const client = await getPrivilegedClient(scope);
    const { data, error } = await client
      .from('products')
      .insert({
        category_id: input.categoryId,
        name: input.name,
        slug: input.slug,
        description: input.description,
        unit_price_xaf: MoneyXAF.of(input.unitPriceXaf).toNumber(),
        size_tier: input.sizeTier ?? 'MEDIUM',
        is_fragile: input.isFragile ?? false,
        image_path: input.imagePath ?? null,
        is_wedding_gift: input.isWeddingGift ?? false,
        is_featured: input.isFeatured ?? false,
        is_active: input.isActive ?? true,
      })
      .select('*, categories(name, slug)')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Erreur création produit.');
    return mapProductRow(data as Record<string, unknown>);
  },

  async updateProduct(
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
    }>,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<ProductDTO> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('updateProduct');
      return localStore.updateProduct(id, patch);
    }
    const client = await getPrivilegedClient(scope);
    const payload: Record<string, unknown> = {};
    if (patch.categoryId !== undefined) payload.category_id = patch.categoryId;
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.slug !== undefined) payload.slug = patch.slug;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.unitPriceXaf !== undefined)
      payload.unit_price_xaf = MoneyXAF.of(patch.unitPriceXaf).toNumber();
    if (patch.sizeTier !== undefined) payload.size_tier = patch.sizeTier;
    if (patch.isFragile !== undefined) payload.is_fragile = patch.isFragile;
    if (patch.imagePath !== undefined) payload.image_path = patch.imagePath;
    if (patch.isWeddingGift !== undefined) payload.is_wedding_gift = patch.isWeddingGift;
    if (patch.isFeatured !== undefined) payload.is_featured = patch.isFeatured;
    if (patch.isActive !== undefined) payload.is_active = patch.isActive;

    const { data, error } = await client
      .from('products')
      .update(payload)
      .eq('id', id)
      .select('*, categories(name, slug)')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Erreur mise à jour produit.');
    return mapProductRow(data as Record<string, unknown>);
  },

  async deleteProduct(id: string, scope: RepoClientScope = 'owner-ssr'): Promise<void> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('deleteProduct');
      localStore.deleteProduct(id);
      return;
    }
    const client = await getPrivilegedClient(scope);
    const { error } = await client.from('products').delete().eq('id', id);
    if (error) {
      await client.from('products').update({ is_active: false }).eq('id', id);
    }
  },

  async listPackagingOptions(
    includeInactive = false,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<PackagingOptionDTO[]> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('listPackagingOptions');
      return localStore.listPackagingOptions(includeInactive);
    }
    const client = includeInactive
      ? await getPrivilegedClient(scope)
      : createSupabasePublicClient();
    let query = client
      .from('packaging_options')
      .select('*')
      .order('display_order', { ascending: true });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ((data ?? []) as Record<string, unknown>[]).map(mapPackagingRow);
  },

  async updatePackagingOption(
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
    >,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<PackagingOptionDTO> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('updatePackagingOption');
      return localStore.updatePackagingOption(id, patch);
    }
    const client = await getPrivilegedClient(scope);
    const payload: Record<string, unknown> = {};
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.priceSmallXaf !== undefined)
      payload.price_small_xaf = MoneyXAF.of(patch.priceSmallXaf).toNumber();
    if (patch.priceMediumXaf !== undefined) {
      const m = MoneyXAF.of(patch.priceMediumXaf).toNumber();
      payload.price_medium_xaf = m;
      payload.price_xaf = patch.priceXaf !== undefined ? MoneyXAF.of(patch.priceXaf).toNumber() : m;
    } else if (patch.priceXaf !== undefined) {
      payload.price_xaf = MoneyXAF.of(patch.priceXaf).toNumber();
    }
    if (patch.priceLargeXaf !== undefined)
      payload.price_large_xaf = MoneyXAF.of(patch.priceLargeXaf).toNumber();
    if (patch.supportsGiftMessage !== undefined)
      payload.supports_gift_message = patch.supportsGiftMessage;
    if (patch.isActive !== undefined) payload.is_active = patch.isActive;

    const { data, error } = await client
      .from('packaging_options')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? "Erreur mise à jour emballage.");
    return mapPackagingRow(data as Record<string, unknown>);
  },

  async listDeliveryZones(
    includeInactive = false,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<DeliveryZoneDTO[]> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('listDeliveryZones');
      return localStore.listDeliveryZones(includeInactive);
    }
    const client = includeInactive
      ? await getPrivilegedClient(scope)
      : createSupabasePublicClient();
    let query = client
      .from('delivery_zones')
      .select('*')
      .order('display_order', { ascending: true });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ((data ?? []) as Record<string, unknown>[]).map(mapDeliveryZoneRow);
  },

  async updateDeliveryZone(
    id: string,
    patch: Partial<
      Pick<DeliveryZoneDTO, 'zoneName' | 'neighborhoodsHint' | 'feeXaf' | 'isIntercity' | 'isActive'>
    >,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<DeliveryZoneDTO> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('updateDeliveryZone');
      return localStore.updateDeliveryZone(id, patch);
    }
    const client = await getPrivilegedClient(scope);
    const payload: Record<string, unknown> = {};
    if (patch.zoneName !== undefined) payload.zone_name = patch.zoneName;
    if (patch.neighborhoodsHint !== undefined)
      payload.neighborhoods_hint = patch.neighborhoodsHint;
    if (patch.feeXaf !== undefined) payload.fee_xaf = MoneyXAF.of(patch.feeXaf).toNumber();
    if (patch.isIntercity !== undefined) payload.is_intercity = patch.isIntercity;
    if (patch.isActive !== undefined) payload.is_active = patch.isActive;

    const { data, error } = await client
      .from('delivery_zones')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Erreur mise à jour zone.');
    return mapDeliveryZoneRow(data as Record<string, unknown>);
  },

  async createOrderWithReservedStock(input: {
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
  }): Promise<{ orderId: string; order: PublicOrderDTO }> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('createOrderWithReservedStock');
      return localStore.createOrderWithReservedStock(input);
    }

    const client = createSupabaseServiceClient();
    const { data: rpcRows, error: rpcError } = await client.rpc(
      'create_order_with_reserved_stock',
      {
        p_tracking_token_hash: input.trackingTokenHash,
        p_customer_name: input.customerName,
        p_customer_phone: null,
        p_customer_email: input.customerEmail,
        p_recipient_name: input.recipientName,
        p_packaging_option_id: input.packagingOptionId,
        p_packaging_quality_snapshot: input.packagingQualitySnapshot,
        p_packaging_name_snapshot: input.packagingNameSnapshot,
        p_packaging_fee_xaf: input.packagingFeeXaf,
        p_gift_message: input.giftMessage,
        p_delivery_zone_id: input.deliveryZoneId,
        p_delivery_zone_name_snapshot: input.deliveryZoneNameSnapshot,
        p_delivery_address: input.deliveryAddress,
        p_delivery_fee_xaf: input.deliveryFeeXaf,
        p_has_fragile_items: input.hasFragileItems,
        p_subtotal_xaf: input.subtotalXaf,
        p_total_xaf: input.totalXaf,
        p_initial_status: input.initialStatus ?? 'PENDING_PAYMENT',
        p_items: input.items.map((item) => ({
          product_id: item.productId,
          product_name_snapshot: item.productNameSnapshot,
          size_tier_snapshot: item.sizeTierSnapshot,
          is_fragile_snapshot: item.isFragileSnapshot,
          packaging_size_snapshot: item.packagingSizeSnapshot,
          packaging_motif_snapshot: item.packagingMotifSnapshot,
          packaging_fee_xaf: item.packagingFeeXaf,
          unit_price_xaf: item.unitPriceXaf,
          quantity: item.quantity,
          line_total_xaf: item.lineTotalXaf,
        })),
      }
    );

    if (rpcError) {
      throw new Error(rpcError.message);
    }

    const firstRow = Array.isArray(rpcRows)
      ? (rpcRows[0] as Record<string, unknown> | undefined)
      : (rpcRows as Record<string, unknown> | null);
    const orderId = firstRow?.order_id ? String(firstRow.order_id) : '';
    if (!orderId) {
      throw new Error('Identifiant de commande non retourné par la transaction atomique.');
    }

    const found = await this.getOrderByTrackingTokenHash(input.trackingTokenHash);
    if (!found) {
      throw new Error('Commande introuvable après création atomique.');
    }
    return { orderId, order: found.order };
  },

  async createPaymentAttempt(input: {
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
  }): Promise<StoredPaymentRecord> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('createPaymentAttempt');
      return localStore.createPaymentAttempt(input);
    }
    const client = createSupabaseServiceClient();
    const { data, error } = await client
      .from('payments')
      .insert({
        order_id: input.orderId,
        operator: input.operator,
        provider: input.provider,
        provider_reference: input.providerReference,
        idempotency_key: input.idempotencyKey,
        payer_phone: input.payerPhone,
        amount_xaf: input.amountXaf,
        status: input.status ?? 'PENDING',
        sms_reference: input.smsReference ?? null,
        receipt_image_path: input.receiptImagePath ?? null,
        raw_payload: input.rawPayload ?? null,
      })
      .select('*')
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? 'Erreur enregistrement tentative de paiement.');
    }
    return mapPaymentRow(data as Record<string, unknown>);
  },

  async findPaymentByIdempotencyKey(
    idempotencyKey: string
  ): Promise<StoredPaymentRecord | null> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('findPaymentByIdempotencyKey');
      return localStore.findPaymentByIdempotencyKey(idempotencyKey);
    }
    const client = createSupabaseServiceClient();
    const { data } = await client
      .from('payments')
      .select('*')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();
    return data ? mapPaymentRow(data as Record<string, unknown>) : null;
  },

  async findPaymentByProviderReference(
    providerReference: string
  ): Promise<StoredPaymentRecord | null> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('findPaymentByProviderReference');
      return localStore.findPaymentByProviderReference(providerReference);
    }
    const client = createSupabaseServiceClient();
    const { data } = await client
      .from('payments')
      .select('*')
      .eq('provider_reference', providerReference)
      .maybeSingle();
    return data ? mapPaymentRow(data as Record<string, unknown>) : null;
  },

  async findPaymentById(
    paymentId: string,
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<StoredPaymentRecord | null> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('findPaymentById');
      return localStore.findPaymentById(paymentId);
    }
    const client = await getPrivilegedClient(scope);
    const { data } = await client
      .from('payments')
      .select('*')
      .eq('id', paymentId)
      .maybeSingle();
    return data ? mapPaymentRow(data as Record<string, unknown>) : null;
  },

  async getOrderByTrackingTokenHash(
    tokenHash: string
  ): Promise<{ id: string; order: PublicOrderDTO } | null> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('getOrderByTrackingTokenHash');
      return localStore.getOrderByTrackingTokenHash(tokenHash);
    }
    const client = createSupabaseServiceClient();
    const { data: row } = await client
      .from('orders')
      .select('*')
      .eq('tracking_token_hash', tokenHash)
      .maybeSingle();
    if (!row) return null;
    const orderId = String((row as Record<string, unknown>).id);
    const { itemsByOrder, paymentsByOrder, invoiceByOrder } =
      await fetchSupabaseOrderRelations(client, [orderId]);
    return {
      id: orderId,
      order: mapOrderToPublic(
        row as Record<string, unknown>,
        itemsByOrder.get(orderId) ?? [],
        paymentsByOrder.get(orderId) ?? [],
        invoiceByOrder.get(orderId) ?? null
      ),
    };
  },

  async getOrderById(
    orderId: string,
    scope: RepoClientScope = 'service'
  ): Promise<AdminOrderDTO | null> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('getOrderById');
      return localStore.getOrderById(orderId);
    }
    if (scope === 'service' && !isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('getOrderById:service');
      return localStore.getOrderById(orderId);
    }
    const client = await getPrivilegedClient(scope);
    const { data: row } = await client
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();
    if (!row) return null;
    const { itemsByOrder, paymentsByOrder, invoiceByOrder } =
      await fetchSupabaseOrderRelations(client, [orderId]);
    return mapOrderToAdmin(
      row as Record<string, unknown>,
      itemsByOrder.get(orderId) ?? [],
      paymentsByOrder.get(orderId) ?? [],
      invoiceByOrder.get(orderId) ?? null
    );
  },

  async listAllOrdersForAdmin(
    scope: RepoClientScope = 'owner-ssr'
  ): Promise<AdminOrderDTO[]> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('listAllOrdersForAdmin');
      return localStore.listAllOrdersForAdmin();
    }
    const client = await getPrivilegedClient(scope);
    const { data, error } = await client
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Record<string, unknown>[];
    const ids = rows.map((r) => String(r.id));
    const { itemsByOrder, paymentsByOrder, invoiceByOrder } =
      await fetchSupabaseOrderRelations(client, ids);
    return rows.map((row) => {
      const id = String(row.id);
      return mapOrderToAdmin(
        row,
        itemsByOrder.get(id) ?? [],
        paymentsByOrder.get(id) ?? [],
        invoiceByOrder.get(id) ?? null
      );
    });
  },

  async confirmPaymentAndIssueInvoice(
    providerReference: string,
    rawPayload?: Record<string, unknown>,
    expectedAmountXaf?: number
  ): Promise<{
    alreadyConfirmed: boolean;
    order: AdminOrderDTO;
    invoice: InvoiceDTO;
  } | null> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('confirmPaymentAndIssueInvoice');
      return localStore.confirmPaymentAndIssueInvoice(
        providerReference,
        rawPayload,
        expectedAmountXaf
      );
    }
    const client = createSupabaseServiceClient();
    const { data: rpcRows, error: rpcError } = await client.rpc(
      'confirm_payment_and_issue_invoice',
      {
        p_provider_reference: providerReference,
        p_expected_amount_xaf: expectedAmountXaf ?? null,
        p_raw_payload: rawPayload ?? null,
      }
    );

    if (rpcError) {
      throw new Error(rpcError.message);
    }

    const row = Array.isArray(rpcRows)
      ? (rpcRows[0] as Record<string, unknown> | undefined)
      : (rpcRows as Record<string, unknown> | null);
    if (!row || !row.order_id) {
      return null;
    }

    const orderId = String(row.order_id);
    const refreshed = await this.getOrderById(orderId, 'service');
    if (!refreshed) return null;

    const invoice: InvoiceDTO = {
      id: String(row.invoice_id),
      orderId,
      invoiceNumber: String(row.invoice_number),
      issuedAt: String(row.issued_at),
    };

    return {
      alreadyConfirmed: Boolean(row.already_confirmed),
      order: refreshed,
      invoice,
    };
  },

  async failPaymentAndReleaseStock(
    providerReference: string,
    failureStatus: 'FAILED' | 'EXPIRED' = 'FAILED',
    rawPayload?: Record<string, unknown>
  ): Promise<{ alreadyProcessed: boolean; stockRestored: boolean; order: AdminOrderDTO } | null> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('failPaymentAndReleaseStock');
      return localStore.failPaymentAndReleaseStock(
        providerReference,
        failureStatus,
        rawPayload
      );
    }
    const client = createSupabaseServiceClient();
    const payment = await this.findPaymentByProviderReference(providerReference);
    if (!payment) return null;

    const existingOrder = await this.getOrderById(payment.orderId, 'service');
    if (!existingOrder) return null;

    if (
      payment.status === 'CONFIRMED' ||
      payment.status === 'FAILED' ||
      payment.status === 'EXPIRED'
    ) {
      return { alreadyProcessed: true, stockRestored: false, order: existingOrder };
    }

    await client
      .from('payments')
      .update({
        status: failureStatus,
        raw_payload: rawPayload ?? payment.rawPayload,
      })
      .eq('id', payment.id);

    const { data: latestPayments } = await client
      .from('payments')
      .select('id')
      .eq('order_id', payment.orderId)
      .order('created_at', { ascending: false })
      .limit(1);
    const latestId = (latestPayments?.[0] as { id?: string } | undefined)?.id;
    const isLatestAttempt = !latestId || latestId === payment.id;

    let stockRestored = false;
    if (
      isLatestAttempt &&
      (existingOrder.status === 'PENDING_PAYMENT' ||
        existingOrder.status === 'AWAITING_PAYMENT_VERIFICATION')
    ) {
      assertValidOrderTransition(existingOrder.status, 'PAYMENT_FAILED');
      await client
        .from('orders')
        .update({ status: 'PAYMENT_FAILED' })
        .eq('id', payment.orderId);

      const { data: released } = await client.rpc('release_order_stock', {
        p_order_id: payment.orderId,
      });
      stockRestored = Boolean(released);
    }

    const refreshed = await this.getOrderById(payment.orderId, 'service');
    if (!refreshed) return null;
    return {
      alreadyProcessed: false,
      stockRestored,
      order: refreshed,
    };
  },

  async reopenFailedOrderForRetry(
    orderId: string,
    targetStatus: 'PENDING_PAYMENT' | 'AWAITING_PAYMENT_VERIFICATION' = 'PENDING_PAYMENT'
  ): Promise<AdminOrderDTO> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('reopenFailedOrderForRetry');
      return localStore.reopenFailedOrderForRetry(orderId, targetStatus);
    }
    const client = createSupabaseServiceClient();
    const order = await this.getOrderById(orderId, 'service');
    if (!order) throw new Error('Commande introuvable.');
    assertValidOrderTransition(order.status, targetStatus);

    await client
      .from('orders')
      .update({ status: targetStatus, stock_released: false })
      .eq('id', orderId);

    const refreshed = await this.getOrderById(orderId, 'service');
    if (!refreshed) throw new Error('Commande introuvable après mise à jour.');
    return refreshed;
  },

  async transitionOrderStatus(
    orderId: string,
    nextStatus: OrderStatus,
    scope: RepoClientScope = 'service'
  ): Promise<AdminOrderDTO> {
    if (!isSupabaseConfigured()) {
      assertLocalFallbackAllowed('transitionOrderStatus');
      return localStore.transitionOrderStatus(orderId, nextStatus);
    }
    if (scope === 'service' && !isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('transitionOrderStatus:service');
      return localStore.transitionOrderStatus(orderId, nextStatus);
    }
    const client = await getPrivilegedClient(scope);
    const current = await this.getOrderById(orderId, scope);
    if (!current) throw new Error('Commande introuvable.');
    assertValidOrderTransition(current.status, nextStatus);

    const { error } = await client
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', orderId);
    if (error) throw new Error(error.message);

    const refreshed = await this.getOrderById(orderId, scope);
    if (!refreshed) throw new Error('Commande introuvable après transition.');
    return refreshed;
  },

  async updateOrderItemPackagingFees(
    orderId: string,
    feesByItemId: Record<string, number>,
    scope: RepoClientScope = 'service',
    deliveryFeeXaf?: number
  ): Promise<AdminOrderDTO> {
    if (!isSupabaseConfigured() || (scope === 'service' && !isSupabaseServiceConfigured())) {
      assertLocalFallbackAllowed('updateOrderItemPackagingFees');
      return localStore.updateOrderItemPackagingFees(orderId, feesByItemId, deliveryFeeXaf);
    }

    const client = await getPrivilegedClient(scope);
    const current = await this.getOrderById(orderId, scope);
    if (!current) throw new Error('Commande introuvable.');

    let totalPackaging = MoneyXAF.zero();
    for (const item of current.items) {
      const nextFee = feesByItemId[item.id];
      const feeMoney =
        nextFee !== undefined ? MoneyXAF.of(nextFee) : MoneyXAF.of(item.packagingFeeXaf);
      totalPackaging = totalPackaging.add(feeMoney);
      if (nextFee !== undefined && nextFee !== item.packagingFeeXaf) {
        const { error: itemErr } = await client
          .from('order_items')
          .update({ packaging_fee_xaf: feeMoney.toNumber() })
          .eq('id', item.id)
          .eq('order_id', orderId);
        if (itemErr) throw new Error(itemErr.message);
      }
    }

    const deliveryMoney =
      deliveryFeeXaf !== undefined
        ? MoneyXAF.of(deliveryFeeXaf)
        : MoneyXAF.of(current.deliveryFeeXaf);

    const total = MoneyXAF.of(current.subtotalXaf)
      .add(totalPackaging)
      .add(deliveryMoney);

    const { error: orderErr } = await client
      .from('orders')
      .update({
        packaging_fee_xaf: totalPackaging.toNumber(),
        delivery_fee_xaf: deliveryMoney.toNumber(),
        total_xaf: total.toNumber(),
      })
      .eq('id', orderId);
    if (orderErr) throw new Error(orderErr.message);

    const refreshed = await this.getOrderById(orderId, scope);
    if (!refreshed) throw new Error('Commande introuvable après mise à jour emballage.');
    return refreshed;
  },

  async expireStalePendingOrders(ttlMinutes = 1440): Promise<number> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('expireStalePendingOrders');
      return localStore.expireStalePendingOrders(ttlMinutes);
    }
    const client = createSupabaseServiceClient();
    const { data, error } = await client.rpc('expire_stale_pending_orders', {
      p_ttl_minutes: ttlMinutes,
    });
    if (error) throw new Error(error.message);
    return Number(data ?? 0);
  },

  async createAdminSession(input: {
    id: string;
    tokenHash: string;
    label: string;
    userAgent: string | null;
    ipHint: string | null;
    expiresAt: string;
  }): Promise<StoredAdminSessionRecord> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('createAdminSession');
      return localStore.createAdminSession(input);
    }
    const client = createSupabaseServiceClient();
    const { data, error } = await client
      .from('admin_sessions')
      .insert({
        id: input.id,
        token_hash: input.tokenHash,
        actor_role: 'owner',
        label: input.label,
        user_agent: input.userAgent,
        ip_hint: input.ipHint,
        expires_at: input.expiresAt,
      })
      .select('*')
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? 'Impossible de créer la session administrateur.');
    }
    return mapAdminSessionRow(data as Record<string, unknown>);
  },

  async findActiveAdminSessionByTokenHash(
    tokenHash: string,
    nowMs = Date.now()
  ): Promise<StoredAdminSessionRecord | null> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('findActiveAdminSessionByTokenHash');
      return localStore.findActiveAdminSessionByTokenHash(tokenHash, nowMs);
    }
    const client = createSupabaseServiceClient();
    const nowIso = new Date(nowMs).toISOString();
    const { data, error } = await client
      .from('admin_sessions')
      .select('*')
      .eq('token_hash', tokenHash)
      .is('revoked_at', null)
      .gt('expires_at', nowIso)
      .maybeSingle();
    if (error || !data) return null;
    return mapAdminSessionRow(data as Record<string, unknown>);
  },

  async touchAdminSession(id: string, newExpiresAt: string): Promise<void> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('touchAdminSession');
      localStore.touchAdminSession(id, newExpiresAt);
      return;
    }
    const client = createSupabaseServiceClient();
    await client
      .from('admin_sessions')
      .update({
        last_seen_at: new Date().toISOString(),
        expires_at: newExpiresAt,
      })
      .eq('id', id)
      .is('revoked_at', null);
  },

  async revokeAdminSessionById(id: string): Promise<void> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('revokeAdminSessionById');
      localStore.revokeAdminSessionById(id);
      return;
    }
    const client = createSupabaseServiceClient();
    await client
      .from('admin_sessions')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', id)
      .is('revoked_at', null);
  },

  async revokeAllOtherAdminSessions(exceptId: string): Promise<number> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('revokeAllOtherAdminSessions');
      return localStore.revokeAllOtherAdminSessions(exceptId);
    }
    const client = createSupabaseServiceClient();
    const { data, error } = await client
      .from('admin_sessions')
      .update({ revoked_at: new Date().toISOString() })
      .neq('id', exceptId)
      .is('revoked_at', null)
      .select('id');
    if (error) throw new Error(error.message);
    return Array.isArray(data) ? data.length : 0;
  },

  async listActiveAdminSessions(nowMs = Date.now()): Promise<StoredAdminSessionRecord[]> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('listActiveAdminSessions');
      return localStore.listActiveAdminSessions(nowMs);
    }
    const client = createSupabaseServiceClient();
    const nowIso = new Date(nowMs).toISOString();
    const { data, error } = await client
      .from('admin_sessions')
      .select('*')
      .is('revoked_at', null)
      .gt('expires_at', nowIso)
      .order('last_seen_at', { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Record<string, unknown>[]).map(mapAdminSessionRow);
  },

  async getAdminLoginAttempt(clientKey: string): Promise<StoredAdminLoginAttempt | null> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('getAdminLoginAttempt');
      return localStore.getAdminLoginAttempt(clientKey);
    }
    const client = createSupabaseServiceClient();
    const { data, error } = await client
      .from('admin_login_attempts')
      .select('*')
      .eq('client_key', clientKey)
      .maybeSingle();
    if (error || !data) return null;
    return mapAdminLoginAttemptRow(data as Record<string, unknown>);
  },

  async upsertAdminLoginAttempt(input: StoredAdminLoginAttempt): Promise<void> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('upsertAdminLoginAttempt');
      localStore.upsertAdminLoginAttempt(input);
      return;
    }
    const client = createSupabaseServiceClient();
    await client.from('admin_login_attempts').upsert(
      {
        client_key: input.clientKey,
        failure_count: input.failureCount,
        first_failed_at: input.firstFailedAt,
        locked_until: input.lockedUntil,
        updated_at: input.updatedAt,
      },
      { onConflict: 'client_key' }
    );
  },

  async clearAdminLoginAttempt(clientKey: string): Promise<void> {
    if (!isSupabaseServiceConfigured()) {
      assertLocalFallbackAllowed('clearAdminLoginAttempt');
      localStore.clearAdminLoginAttempt(clientKey);
      return;
    }
    const client = createSupabaseServiceClient();
    await client.from('admin_login_attempts').delete().eq('client_key', clientKey);
  },
};

function mapAdminSessionRow(row: Record<string, unknown>): StoredAdminSessionRecord {
  return {
    id: String(row.id),
    tokenHash: String(row.token_hash),
    actorRole: 'owner',
    label: String(row.label ?? 'Appareil administrateur'),
    userAgent: row.user_agent ? String(row.user_agent) : null,
    ipHint: row.ip_hint ? String(row.ip_hint) : null,
    createdAt: String(row.created_at),
    lastSeenAt: String(row.last_seen_at),
    expiresAt: String(row.expires_at),
    revokedAt: row.revoked_at ? String(row.revoked_at) : null,
  };
}

function mapAdminLoginAttemptRow(row: Record<string, unknown>): StoredAdminLoginAttempt {
  return {
    clientKey: String(row.client_key),
    failureCount: Number(row.failure_count ?? 0),
    firstFailedAt: String(row.first_failed_at),
    lockedUntil: row.locked_until ? String(row.locked_until) : null,
    updatedAt: String(row.updated_at),
  };
}
