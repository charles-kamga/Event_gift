import 'server-only';
import { unstable_cache } from 'next/cache';
import { CATALOG_CACHE_TAG } from '@/shared/cache/tags';
import { commerceRepo } from '@/shared/data/repository';
import { resolveWhatsAppPhoneFromEnv } from '@/shared/domain/phone-cm';
import { searchInProducts } from '@/shared/domain/product-search';
import type {
  CategoryDTO,
  DeliveryZoneDTO,
  PackagingOptionDTO,
  ProductDTO,
  StoreSettingsDTO,
} from '@/shared/types/commerce';

export { searchInProducts };

export interface ProductCatalogFilters {
  categorySlug?: string;
  eventGiftOnly?: boolean;
  /** Alias rétrocompatible de `eventGiftOnly` (`?mariage=1`). */
  weddingOnly?: boolean;
  featuredOnly?: boolean;
  search?: string;
}

const CATALOG_REVALIDATE_SECONDS = 300;

function createCatalogCache<Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>,
  keyParts: string[]
): (...args: Args) => Promise<Result> {
  const cachedFn = unstable_cache(fn, keyParts, {
    tags: [CATALOG_CACHE_TAG],
    revalidate: CATALOG_REVALIDATE_SECONDS,
  });

  return async (...args: Args): Promise<Result> => {
    try {
      return await cachedFn(...args);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('incrementalCache')
      ) {
        return fn(...args);
      }
      throw error;
    }
  };
}

const getCachedStoreSettingsBase: () => Promise<StoreSettingsDTO> =
  createCatalogCache(
    async () => commerceRepo.getStoreSettings(),
    ['catalog:store-settings']
  );

export async function getCachedStoreSettings(): Promise<StoreSettingsDTO> {
  const settings = await getCachedStoreSettingsBase();
  return {
    ...settings,
    whatsappPhone: resolveWhatsAppPhoneFromEnv(settings.whatsappPhone),
  };
}

export const getCachedCategories: () => Promise<CategoryDTO[]> =
  createCatalogCache(
    async () => commerceRepo.listCategories(false),
    ['catalog:categories:active']
  );

const getCachedAllActiveProducts: () => Promise<ProductDTO[]> =
  createCatalogCache(
    async () => commerceRepo.listProducts({ includeInactive: false }),
    ['catalog:products:active']
  );

export async function getCachedProducts(
  filters?: ProductCatalogFilters
): Promise<ProductDTO[]> {
  const allProducts = await getCachedAllActiveProducts();

  if (!filters) {
    return allProducts;
  }

  let result = allProducts;

  const categorySlug = filters.categorySlug?.trim();
  if (categorySlug) {
    result = result.filter((product) => product.categorySlug === categorySlug);
  }

  if (filters.eventGiftOnly || filters.weddingOnly) {
    result = result.filter((product) => product.isWeddingGift);
  }

  if (filters.featuredOnly) {
    result = result.filter((product) => product.isFeatured);
  }

  if (filters.search?.trim()) {
    result = searchInProducts(result, filters.search.trim());
  }

  return result;
}

const getCachedProductBySlugInternal: (
  slug: string
) => Promise<ProductDTO | null> = createCatalogCache(
  async (slug: string) => commerceRepo.getProductBySlug(slug, false),
  ['catalog:product:by-slug']
);

export async function getCachedProductBySlug(
  slug: string
): Promise<ProductDTO | null> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) {
    return null;
  }
  return getCachedProductBySlugInternal(normalizedSlug);
}

export const getCachedPackagingOptions: () => Promise<PackagingOptionDTO[]> =
  createCatalogCache(
    async () => commerceRepo.listPackagingOptions(false),
    ['catalog:packaging-options:active']
  );

export const getCachedDeliveryZones: () => Promise<DeliveryZoneDTO[]> =
  createCatalogCache(
    async () => commerceRepo.listDeliveryZones(false),
    ['catalog:delivery-zones:active']
  );
