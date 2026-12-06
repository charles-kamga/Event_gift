import type { ProductDTO } from '@/shared/types/commerce';

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Distance d'édition (Levenshtein) simple, bornée aux préfixes courts. */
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
 * Recherche par mots-clés : chaque mot de la requête doit matcher
 * (nom / description / catégorie), avec tolérance d'1 erreur sur les mots
 * de 5 lettres ou plus. Le score (nom > catégorie > description) sert à
 * classer les résultats par pertinence.
 */
function searchProductScore(
  product: ProductDTO,
  tokens: string[]
): { matched: boolean; score: number } {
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
 * Filtre et classe une liste de produits par mots-clés multi-mots (AND + score + fuzzy).
 * Utilisable côté serveur (ISR / tests) comme côté client (filtrage instantané < 16 ms).
 */
export function searchInProducts(products: ProductDTO[], query: string): ProductDTO[] {
  const rawSearch = query.trim();
  if (!rawSearch) return products;
  const tokens = normalizeSearchText(rawSearch)
    .split(/\s+/)
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return [];
  const scored = products
    .map((product) => ({ product, ...searchProductScore(product, tokens) }))
    .filter((entry) => entry.matched);
  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.product);
}
