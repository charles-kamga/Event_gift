import 'server-only';
import { revalidateTag } from 'next/cache';

export const CATALOG_CACHE_TAG = 'catalog';

/**
 * Invalide le cache ISR du catalogue apres une mutation admin ou un epuisement de stock.
 * Sans erreur hors contexte Next.js (ex: tests Vitest).
 */
export function invalidateCatalogCache(): void {
  try {
    revalidateTag(CATALOG_CACHE_TAG);
  } catch {
    // Hors contexte de requete Next.js (Vitest / script CLI)
  }
}
