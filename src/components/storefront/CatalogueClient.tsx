'use client';

import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { searchInProducts } from '@/shared/domain/product-search';
import type { CategoryDTO, ProductDTO } from '@/shared/types/commerce';
import { ProductCard } from './ProductCard';

interface CatalogueClientProps {
  categories: CategoryDTO[];
  products: ProductDTO[];
  initialCategory?: string;
  initialQuery?: string;
  initialEventOnly?: boolean;
}

type BudgetKey = 'all' | 'under50k' | '50kTo150k' | 'over150k';

const BUDGET_FILTERS: { key: BudgetKey; label: string }[] = [
  { key: 'all', label: 'Tous budgets' },
  { key: 'under50k', label: '< 50 000 FCFA' },
  { key: '50kTo150k', label: '50k – 150k FCFA' },
  { key: 'over150k', label: '150 000 FCFA +' },
];

export function CatalogueClient({
  categories,
  products,
  initialCategory,
  initialQuery = '',
  initialEventOnly = false,
}: CatalogueClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    initialCategory ?? null
  );
  const [eventOnly, setEventOnly] = useState<boolean>(initialEventOnly);
  const [query, setQuery] = useState<string>(initialQuery);
  const [budget, setBudget] = useState<BudgetKey>('all');

  function syncUrl(nextCat: string | null, nextEvent: boolean, nextQuery: string) {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (nextCat) params.set('categorie', nextCat);
    if (nextEvent) params.set('evenement', '1');
    if (nextQuery.trim()) params.set('q', nextQuery.trim());
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `/catalogue?${qs}` : '/catalogue');
  }

  function handleSelectAll() {
    setSelectedCategory(null);
    setEventOnly(false);
    syncUrl(null, false, query);
  }

  function handleSelectCategory(slug: string) {
    const next = selectedCategory === slug ? null : slug;
    setSelectedCategory(next);
    setEventOnly(false);
    syncUrl(next, false, query);
  }

  function handleToggleEvent() {
    const next = !eventOnly;
    setEventOnly(next);
    if (next) setSelectedCategory(null);
    syncUrl(next ? null : selectedCategory, next, query);
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    syncUrl(selectedCategory, eventOnly, value);
  }

  function resetAllFilters() {
    setSelectedCategory(null);
    setEventOnly(false);
    setQuery('');
    setBudget('all');
    syncUrl(null, false, '');
  }

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === selectedCategory) ?? null,
    [categories, selectedCategory]
  );

  const filteredProducts = useMemo(() => {
    let list = products;

    if (selectedCategory) {
      list = list.filter((p) => p.categorySlug === selectedCategory);
    }

    if (eventOnly) {
      list = list.filter((p) => p.isWeddingGift);
    }

    if (budget === 'under50k') {
      list = list.filter((p) => p.unitPriceXaf < 50_000);
    } else if (budget === '50kTo150k') {
      list = list.filter((p) => p.unitPriceXaf >= 50_000 && p.unitPriceXaf <= 150_000);
    } else if (budget === 'over150k') {
      list = list.filter((p) => p.unitPriceXaf > 150_000);
    }

    if (query.trim()) {
      list = searchInProducts(list, query.trim());
    }

    return list;
  }, [products, selectedCategory, eventOnly, budget, query]);

  const hasActiveFilter =
    Boolean(selectedCategory) || eventOnly || budget !== 'all' || query.trim().length > 0;

  return (
    <div className="container-page py-6 sm:py-12">
      {/* En-tête compact pour laisser place aux produits dès le haut d'écran sur mobile */}
      <div className="flex flex-col gap-1 sm:gap-2">
        <h1 className="font-display text-3xl font-semibold text-night sm:text-5xl">
          {activeCategoryObj
            ? activeCategoryObj.name
            : eventOnly
              ? 'Idées cadeaux d’événements'
              : 'Le catalogue'}
        </h1>
        <p className="max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
          {activeCategoryObj
            ? activeCategoryObj.description
            : 'Pièces sélectionnées en FCFA — ajoutez au panier ou commandez directement sur WhatsApp.'}
        </p>
      </div>

      {/* Barre de recherche & filtres sur 1 ligne mobile (réponse < 16 ms) */}
      <div className="mt-5 space-y-3 border-b border-line pb-4 sm:mt-8 sm:pb-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="Rechercher un cadeau, un appareil…"
              className="field pl-10 pr-10"
              aria-label="Rechercher un produit dans le catalogue"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => handleQueryChange('')}
                className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-warm hover:text-ink"
                aria-label="Effacer la recherche"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Filtre rapide par budget (1 ligne défilable) */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            role="group"
            aria-label="Filtrer par budget"
          >
            {BUDGET_FILTERS.map((item) => {
              const active = budget === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setBudget(item.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-gold-pale text-gold-ink border border-gold/45'
                      : 'bg-surface-warm/70 text-muted hover:text-ink border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rail horizontal de catégories sur UNE SEULE LIGNE mobile */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5"
          role="tablist"
          aria-label="Univers du catalogue"
        >
          <button
            type="button"
            onClick={handleSelectAll}
            className={`filter-pill ${
              !selectedCategory && !eventOnly ? 'filter-pill-active' : 'filter-pill-inactive'
            }`}
          >
            Tout ({products.length})
          </button>

          {categories.map((category) => {
            const active = selectedCategory === category.slug;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => handleSelectCategory(category.slug)}
                className={`filter-pill ${
                  active ? 'filter-pill-active' : 'filter-pill-inactive'
                }`}
              >
                {category.name}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleToggleEvent}
            className={`filter-pill ${
              eventOnly
                ? 'bg-gold text-night-deep border border-gold'
                : 'filter-pill-inactive border-gold/40 text-gold-ink'
            }`}
          >
            Idées cadeaux
          </button>
        </div>
      </div>

      {/* Résultats — Grille 2 colonnes dès le mobile */}
      <div className="mt-5 sm:mt-8">
        <div className="mb-4 flex items-center justify-between gap-2 text-xs text-muted sm:text-sm">
          <p>
            {filteredProducts.length} pièce{filteredProducts.length > 1 ? 's' : ''} disponible
            {filteredProducts.length > 1 ? 's' : ''}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="font-semibold text-night underline-offset-4 hover:underline"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="card p-10 text-center sm:p-14">
            <h2 className="font-display text-2xl font-semibold text-ink">
              Aucun article ne correspond à ces critères
            </h2>
            <p className="mt-2 text-sm text-muted">
              Essayez un autre mot-clé ou élargissez la tranche de budget.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="btn btn-primary btn-md mt-6"
            >
              Afficher toutes les pièces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {filteredProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 4} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
