import 'server-only';
import { unstable_cache } from 'next/cache';
import { CATALOG_CACHE_TAG } from '@/shared/cache/tags';
import { commerceRepo } from '@/shared/data/repository';
import type {
  CategoryDTO,
  DeliveryZoneDTO,
  PackagingOptionDTO,
  ProductDTO,
  StoreSettingsDTO,
} from '@/shared/types/commerce';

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

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Distance d'edition (Levenshtein) simple, bornee aux prefixes courts. */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const prev: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  let prevDiag = 0;
  for (let i = 1; i <= a.length; i += 1) {
    prevDiag = prev[0]!;
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const current = prev[j]!;
      const insert = prev[j - 1]! + 1;
      const del = current + 1;
      prev[j] = Math.min(del, insert, prevDiag + cost);
      prevDiag = current;
    }
  }
  return prev[b.length] ?? 0;
}

/**
 * Recherche par mots-cles : chaque mot de la requete doit matcher
 * (nom / description / categorie), avec tolerance d'1 erreur sur les mots
 * de 5 lettres ou plus. Le score (nom > categorie > description) sert a
 * classer les resultats par pertinence.
 */
function searchProductScore(product: ProductDTO, tokens: string[]): { matched: boolean; score: number } {
  const name = normalizeSearchText(product.name);
  const description = normalizeSearchText(product.description);
  const category = product.categoryName ? normalizeSearchText(product.categoryName) : '';
  const descWords = description.split(/\s+/).filter(Boolean);

  let totalScore = 0;
  for (const token of tokens) {
    if (token.length < 2) continue;
    let tokenScore = 0;

    if (name.includes(token)) tokenScore += 3;
    else if (name.split(/\s+/).some((word) => levenshtein(word, token) <= 1)) tokenScore += 2;

    if (tokenScore === 0 && category.includes(token)) tokenScore += 2;

    if (tokenScore === 0 && description.includes(token)) tokenScore += 1;
    else if (
      tokenScore === 0 &&
      descWords.some((word) => word.length >= 5 && levenshtein(word, token) <= 1)
    ) {
      tokenScore += 0.5;
    }

    if (tokenScore === 0) {
      return { matched: false, score: 0 };
    }
    totalScore += tokenScore;
  }

  return { matched: true, score: totalScore };
}

/**
 * Point de test public : filtre et classe une liste de produits par
 * mots-cles multi-mots (AND + score + fuzzy). Utilise par les tests
 * et reutilisable hors cache.
 */
export function searchInProducts(
  products: ProductDTO[],
  query: string
): ProductDTO[] {
  const rawSearch = query.trim();
  if (!rawSearch) return products;
  const tokens = normalizeSearchText(rawSearch).split(/\s+/).filter((t) => t.length > 0);
  if (tokens.length === 0) return [];
  const scored = products
    .map((product) => ({ product, ...searchProductScore(product, tokens) }))
    .filter((entry) => entry.matched);
  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.product);
}

export const getCachedStoreSettings: () => Promise<StoreSettingsDTO> =
  createCatalogCache(
    async () => commerceRepo.getStoreSettings(),
    ['catalog:store-settings']
  );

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
