import 'server-only';
import crypto from 'node:crypto';
import { verifyDirectDepositPaymentByOwner } from '@/modules/ordering/ordering.service';
import { commerceRepo } from '@/shared/data/repository';
import { MoneyXAF } from '@/shared/domain/money-xaf';
import {
  assertValidOrderTransition,
  getNextAdminTransitions,
  isOrderPaidOrFulfilling,
  type OrderStatus,
} from '@/shared/domain/order-state';
import type { ProductSizeTier } from '@/shared/domain/packaging-matrix';
import { isSupabaseConfigured, isSupabaseServiceConfigured } from '@/shared/supabase/config';
import { createSupabaseServerClient, createSupabaseServiceClient } from '@/shared/supabase/server';
import type {
  AdminOrderDTO,
  CategoryDTO,
  DeliveryZoneDTO,
  PackagingOptionDTO,
  ProductDTO,
  StoreSettingsDTO,
} from '@/shared/types/commerce';
import {
  hasValidWebpMagicBytes,
  MAX_WEBP_IMAGE_BYTES,
  slugifyProductName,
} from './admin-schemas';

const PRODUCT_IMAGES_BUCKET = 'product-images';
const DATA_WEBP_PREFIX = 'data:image/webp;base64,';

export interface AdminDashboardKpis {
  awaitingVerificationCount: number;
  ordersToPrepareCount: number;
  paidOrdersCount: number;
  collectedRevenueXaf: number;
  activeProductsCount: number;
  totalProductsCount: number;
  giftOrdersPendingCount: number;
}

export interface AdminDashboardData {
  storeSettings: StoreSettingsDTO;
  categories: CategoryDTO[];
  products: ProductDTO[];
  packagingOptions: PackagingOptionDTO[];
  deliveryZones: DeliveryZoneDTO[];
  orders: AdminOrderDTO[];
  kpis: AdminDashboardKpis;
  storageBackend: 'supabase' | 'local';
}

export interface UploadedImageResult {
  imagePath: string;
  sizeBytes: number;
  storage: 'supabase' | 'local-data-url';
}

function isOrderAwaitingFulfillment(status: OrderStatus): boolean {
  return (
    status === 'PAID' ||
    status === 'IN_PREPARATION' ||
    status === 'GIFT_WRAPPED' ||
    status === 'READY_TO_SHIP'
  );
}

export function computeAdminKpis(
  orders: readonly AdminOrderDTO[],
  products: readonly ProductDTO[]
): AdminDashboardKpis {
  let collectedRevenue = MoneyXAF.zero();
  let awaitingVerificationCount = 0;
  let paidOrdersCount = 0;
  let ordersToPrepareCount = 0;
  let giftOrdersPendingCount = 0;

  for (const order of orders) {
    if (
      order.status === 'PENDING_PAYMENT' ||
      order.status === 'AWAITING_PAYMENT_VERIFICATION'
    ) {
      awaitingVerificationCount += 1;
    }
    if (isOrderPaidOrFulfilling(order.status)) {
      paidOrdersCount += 1;
      collectedRevenue = collectedRevenue.add(MoneyXAF.of(order.totalXaf));
    }
    if (isOrderAwaitingFulfillment(order.status)) {
      ordersToPrepareCount += 1;
      if (order.packagingFeeXaf > 0 || Boolean(order.giftMessage)) {
        giftOrdersPendingCount += 1;
      }
    }
  }

  let activeProductsCount = 0;

  for (const product of products) {
    if (product.isActive) {
      activeProductsCount += 1;
    }
  }

  return {
    awaitingVerificationCount,
    ordersToPrepareCount,
    paidOrdersCount,
    collectedRevenueXaf: collectedRevenue.toNumber(),
    activeProductsCount,
    totalProductsCount: products.length,
    giftOrdersPendingCount,
  };
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const [storeSettings, categories, products, packagingOptions, deliveryZones, orders] =
    await Promise.all([
      commerceRepo.getStoreSettings(),
      commerceRepo.listCategories(true),
      commerceRepo.listProducts({ includeInactive: true }),
      commerceRepo.listPackagingOptions(true),
      commerceRepo.listDeliveryZones(true),
      commerceRepo.listAllOrdersForAdmin(),
    ]);

  return {
    storeSettings,
    categories,
    products,
    packagingOptions,
    deliveryZones,
    orders,
    kpis: computeAdminKpis(orders, products),
    storageBackend: commerceRepo.isUsingSupabase() ? 'supabase' : 'local',
  };
}

export async function uploadWebpImageBuffer(
  bytes: Uint8Array,
  folder: 'products' | 'branding',
  filenameHint = 'image'
): Promise<UploadedImageResult> {
  if (bytes.byteLength === 0) {
    throw new Error('Le fichier image est vide.');
  }
  if (bytes.byteLength > MAX_WEBP_IMAGE_BYTES) {
    throw new Error(
      `Image trop lourde (${Math.ceil(bytes.byteLength / 1024)} Ko). La limite stricte est de 200 Ko en WebP.`
    );
  }
  if (!hasValidWebpMagicBytes(bytes)) {
    throw new Error(
      'Format invalide : seules les images WebP valides (image/webp) sont acceptées.'
    );
  }

  if (isSupabaseConfigured()) {
    const client = isSupabaseServiceConfigured()
      ? createSupabaseServiceClient()
      : await createSupabaseServerClient();
    const safePrefix = slugifyProductName(filenameHint).slice(0, 40);
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const objectPath = `${folder}/${safePrefix}-${uniqueSuffix}.webp`;

    const { error } = await client.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(objectPath, bytes, {
        contentType: 'image/webp',
        cacheControl: '31536000',
        upsert: false,
      });

    if (error) {
      throw new Error(`Échec de l'envoi vers Supabase Storage : ${error.message}`);
    }

    const {
      data: { publicUrl },
    } = client.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(objectPath);

    return {
      imagePath: publicUrl,
      sizeBytes: bytes.byteLength,
      storage: 'supabase',
    };
  }

  const base64 = Buffer.from(bytes).toString('base64');
  return {
    imagePath: `${DATA_WEBP_PREFIX}${base64}`,
    sizeBytes: bytes.byteLength,
    storage: 'local-data-url',
  };
}

async function resolvePersistableImagePath(
  imagePath: string | null | undefined,
  folder: 'products' | 'branding',
  filenameHint: string
): Promise<string | null | undefined> {
  if (imagePath === undefined || imagePath === null) {
    return imagePath;
  }
  if (!imagePath.startsWith(DATA_WEBP_PREFIX)) {
    return imagePath;
  }

  const base64Payload = imagePath.slice(DATA_WEBP_PREFIX.length);
  const decoded = Uint8Array.from(Buffer.from(base64Payload, 'base64'));
  const uploaded = await uploadWebpImageBuffer(decoded, folder, filenameHint);
  return uploaded.imagePath;
}

function pickUniqueSlug(desiredSlug: string, occupiedSlugs: ReadonlySet<string>): string {
  const base = slugifyProductName(desiredSlug);
  if (!occupiedSlugs.has(base)) {
    return base;
  }

  let counter = 2;
  while (occupiedSlugs.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

async function ensureUniqueProductSlug(
  desiredSlug: string,
  excludeProductId?: string
): Promise<string> {
  const existingProducts = await commerceRepo.listProducts({ includeInactive: true });
  const occupied = new Set(
    existingProducts
      .filter((p) => p.id !== excludeProductId)
      .map((p) => p.slug.toLowerCase())
  );
  return pickUniqueSlug(desiredSlug, occupied);
}

async function ensureUniqueCategorySlug(
  desiredSlug: string,
  excludeCategoryId?: string
): Promise<string> {
  const existingCategories = await commerceRepo.listCategories(true);
  const occupied = new Set(
    existingCategories
      .filter((c) => c.id !== excludeCategoryId)
      .map((c) => c.slug.toLowerCase())
  );
  return pickUniqueSlug(desiredSlug, occupied);
}

export const adminService = {
  getDashboardData: getAdminDashboardData,
  uploadWebpImageBuffer,

  async updateStoreSettings(input: {
    storeName: string;
    tagline: string;
    whatsappPhone: string;
    orangeMoneyPhone: string;
    orangeMoneyName?: string;
    mtnMomoPhone: string;
    mtnMomoName?: string;
    logoPath?: string | null;
    invoiceFooterNote: string;
  }): Promise<StoreSettingsDTO> {
    const resolvedLogo = await resolvePersistableImagePath(
      input.logoPath,
      'branding',
      'logo-boutique'
    );

    return commerceRepo.updateStoreSettings({
      storeName: input.storeName,
      tagline: input.tagline,
      whatsappPhone: input.whatsappPhone,
      orangeMoneyPhone: input.orangeMoneyPhone,
      orangeMoneyName: input.orangeMoneyName,
      mtnMomoPhone: input.mtnMomoPhone,
      mtnMomoName: input.mtnMomoName,
      logoPath: resolvedLogo,
      invoiceFooterNote: input.invoiceFooterNote,
    });
  },

  async createProduct(input: {
    categoryId: string;
    name: string;
    slug?: string;
    description: string;
    unitPriceXaf: number;
    sizeTier: ProductSizeTier;
    isFragile: boolean;
    imagePath?: string | null;
    isWeddingGift: boolean;
    isFeatured: boolean;
    isActive: boolean;
  }): Promise<ProductDTO> {
    const categories = await commerceRepo.listCategories(true);
    if (!categories.some((c) => c.id === input.categoryId)) {
      throw new Error('La catégorie sélectionnée est introuvable.');
    }

    const price = MoneyXAF.of(input.unitPriceXaf).toNumber();
    const uniqueSlug = await ensureUniqueProductSlug(input.slug ?? input.name);
    const resolvedImage = await resolvePersistableImagePath(
      input.imagePath ?? null,
      'products',
      uniqueSlug
    );

    return commerceRepo.createProduct({
      categoryId: input.categoryId,
      name: input.name,
      slug: uniqueSlug,
      description: input.description,
      unitPriceXaf: price,
      sizeTier: input.sizeTier,
      isFragile: input.isFragile,
      imagePath: resolvedImage ?? null,
      isWeddingGift: input.isWeddingGift,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
    });
  },

  async updateProduct(input: {
    id: string;
    categoryId?: string;
    name?: string;
    slug?: string;
    description?: string;
    unitPriceXaf?: number;
    sizeTier?: ProductSizeTier;
    isFragile?: boolean;
    imagePath?: string | null;
    isWeddingGift?: boolean;
    isFeatured?: boolean;
    isActive?: boolean;
  }): Promise<ProductDTO> {
    const existing = await commerceRepo.getProductById(input.id);
    if (!existing) {
      throw new Error('Produit introuvable.');
    }

    if (input.categoryId !== undefined) {
      const categories = await commerceRepo.listCategories(true);
      if (!categories.some((c) => c.id === input.categoryId)) {
        throw new Error('La catégorie sélectionnée est introuvable.');
      }
    }

    const uniqueSlug =
      input.slug !== undefined
        ? await ensureUniqueProductSlug(input.slug, input.id)
        : undefined;

    const resolvedImage =
      input.imagePath !== undefined
        ? await resolvePersistableImagePath(
            input.imagePath,
            'products',
            uniqueSlug ?? existing.slug
          )
        : undefined;

    return commerceRepo.updateProduct(input.id, {
      categoryId: input.categoryId,
      name: input.name,
      slug: uniqueSlug,
      description: input.description,
      unitPriceXaf:
        input.unitPriceXaf !== undefined
          ? MoneyXAF.of(input.unitPriceXaf).toNumber()
          : undefined,
      sizeTier: input.sizeTier,
      isFragile: input.isFragile,
      imagePath: resolvedImage,
      isWeddingGift: input.isWeddingGift,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
    });
  },

  async deleteProduct(id: string): Promise<{ softDeactivated: boolean }> {
    const existing = await commerceRepo.getProductById(id);
    if (!existing) {
      throw new Error('Produit introuvable.');
    }

    await commerceRepo.deleteProduct(id);
    const afterDelete = await commerceRepo.getProductById(id);
    return { softDeactivated: afterDelete !== null && !afterDelete.isActive };
  },

  async createCategory(input: {
    name: string;
    slug?: string;
    description?: string;
    displayOrder?: number;
    isActive?: boolean;
  }): Promise<CategoryDTO> {
    const uniqueSlug = await ensureUniqueCategorySlug(input.slug ?? input.name);
    return commerceRepo.createCategory({
      name: input.name,
      slug: uniqueSlug,
      description: input.description ?? '',
      displayOrder: input.displayOrder,
      isActive: input.isActive ?? true,
    });
  },

  async updateCategory(input: {
    id: string;
    name?: string;
    slug?: string;
    description?: string;
    displayOrder?: number;
    isActive?: boolean;
  }): Promise<CategoryDTO> {
    const existing = await commerceRepo.getCategoryById(input.id);
    if (!existing) {
      throw new Error('Catégorie introuvable.');
    }
    const uniqueSlug =
      input.slug !== undefined
        ? await ensureUniqueCategorySlug(input.slug, input.id)
        : undefined;

    return commerceRepo.updateCategory(input.id, {
      name: input.name,
      slug: uniqueSlug,
      description: input.description,
      displayOrder: input.displayOrder,
      isActive: input.isActive,
    });
  },

  async deleteCategory(id: string): Promise<void> {
    const existing = await commerceRepo.getCategoryById(id);
    if (!existing) {
      throw new Error('Catégorie introuvable.');
    }
    await commerceRepo.deleteCategory(id);
  },

  async updatePackagingOption(input: {
    id: string;
    name: string;
    description: string;
    priceSmallXaf: number;
    priceMediumXaf: number;
    priceLargeXaf: number;
    supportsGiftMessage: boolean;
    isActive: boolean;
  }): Promise<PackagingOptionDTO> {
    const priceSmallXaf = MoneyXAF.of(input.priceSmallXaf).toNumber();
    const priceMediumXaf = MoneyXAF.of(input.priceMediumXaf).toNumber();
    const priceLargeXaf = MoneyXAF.of(input.priceLargeXaf).toNumber();

    return commerceRepo.updatePackagingOption(input.id, {
      name: input.name,
      description: input.description,
      priceXaf: priceMediumXaf,
      priceSmallXaf,
      priceMediumXaf,
      priceLargeXaf,
      supportsGiftMessage: input.supportsGiftMessage,
      isActive: input.isActive,
    });
  },

  async updateDeliveryZone(input: {
    id: string;
    zoneName: string;
    neighborhoodsHint: string;
    feeXaf: number;
    isIntercity?: boolean;
    isActive: boolean;
  }): Promise<DeliveryZoneDTO> {
    const fee = MoneyXAF.of(input.feeXaf).toNumber();
    return commerceRepo.updateDeliveryZone(input.id, {
      zoneName: input.zoneName,
      neighborhoodsHint: input.neighborhoodsHint,
      feeXaf: fee,
      isIntercity: input.isIntercity,
      isActive: input.isActive,
    });
  },

  async verifyDirectPayment(
    orderId: string,
    decision: 'APPROVE' | 'REJECT'
  ): Promise<AdminOrderDTO> {
    return verifyDirectDepositPaymentByOwner(orderId, decision);
  },

  async advanceOrderStatus(orderId: string, nextStatus: OrderStatus): Promise<AdminOrderDTO> {
    const current = await commerceRepo.getOrderById(orderId, 'owner-ssr');
    if (!current) {
      throw new Error('Commande introuvable.');
    }

    const allowedAdminNext = getNextAdminTransitions(
      current.status,
      current.packagingFeeXaf > 0
    );
    if (!allowedAdminNext.includes(nextStatus)) {
      throw new Error(
        `Transition non autorisée depuis le statut « ${current.status} » vers « ${nextStatus} » (RG-07).`
      );
    }

    assertValidOrderTransition(current.status, nextStatus);
    return commerceRepo.transitionOrderStatus(orderId, nextStatus, 'owner-ssr');
  },
};
