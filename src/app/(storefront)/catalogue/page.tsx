import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  MessageCircle,
  RotateCcw,
  Search,
  Sparkles,
  Filter,
  X,
  ChevronDown,
} from 'lucide-react';
import { ProductCard } from '@/components/storefront/ProductCard';
import {
  getCachedCategories,
  getCachedProducts,
  getCachedStoreSettings,
} from '@/modules/catalog/catalog.service';
import { getAppBaseUrl } from '@/shared/supabase/config';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface CatalogueSearchParams {
  categorie?: string | string[];
  evenement?: string | string[];
  mariage?: string | string[];
  q?: string | string[];
}

interface CataloguePageProps {
  searchParams: Promise<CatalogueSearchParams>;
}

function getFirstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return (value[0] ?? '').trim();
  }
  return (value ?? '').trim();
}

export async function generateMetadata({
  searchParams,
}: CataloguePageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const categorySlug = getFirstParam(resolvedParams.categorie);
  const eventGiftOnly =
    getFirstParam(resolvedParams.evenement) === '1' ||
    getFirstParam(resolvedParams.mariage) === '1';
  const query = getFirstParam(resolvedParams.q);

  const [settings, categories] = await Promise.all([
    getCachedStoreSettings(),
    getCachedCategories(),
  ]);

  const activeCategory = categorySlug
    ? categories.find((c) => c.slug === categorySlug)
    : undefined;

  let pageTitle = 'Catalogue Électroménager & Cadeaux';
  if (eventGiftOnly) {
    pageTitle = 'Idées Cadeaux & Événements';
  } else if (activeCategory) {
    pageTitle = activeCategory.name;
  } else if (query) {
    pageTitle = `Recherche « ${query} »`;
  }

  const description = `Découvrez nos articles en stock à ${settings.city} (FCFA) avec emballage cadeau et paiement Orange Money / MTN Mobile Money.`;

  return {
    title: pageTitle,
    description,
    openGraph: {
      title: `${pageTitle} | ${settings.storeName}`,
      description,
      locale: 'fr_CM',
      type: 'website',
      url: `${getAppBaseUrl()}/catalogue`,
      siteName: settings.storeName,
    },
  };
}

export default async function CataloguePage({
  searchParams,
}: CataloguePageProps) {
  const resolvedParams = await searchParams;
  const categorySlug = getFirstParam(resolvedParams.categorie);
  const eventGiftOnly =
    getFirstParam(resolvedParams.evenement) === '1' ||
    getFirstParam(resolvedParams.mariage) === '1';
  const searchQuery = getFirstParam(resolvedParams.q);

  const [settings, categories, products] = await Promise.all([
    getCachedStoreSettings(),
    getCachedCategories(),
    getCachedProducts({
      categorySlug: categorySlug || undefined,
      eventGiftOnly: eventGiftOnly || undefined,
      search: searchQuery || undefined,
    }),
  ]);

  const activeCategory = categorySlug
    ? categories.find((c) => c.slug === categorySlug)
    : undefined;

  const hasActiveFilters = Boolean(categorySlug || eventGiftOnly || searchQuery);

  const headingTitle = eventGiftOnly
    ? 'Idées Cadeaux & Événements'
    : activeCategory
      ? activeCategory.name
      : 'Tout notre catalogue';

  const headingSubtitle = eventGiftOnly
    ? 'Coffrets et appareils sélectionnés pour offrir avec élégance : mariages, anniversaires, naissances, crémaillères et fêtes.'
    : activeCategory
      ? activeCategory.description
      : `Électroménager, électronique et cadeaux sur mesure en stock à ${settings.city}. Prix transparents en FCFA.`;

  const whatsappHelpUrl = buildWhatsAppShareUrl(
    `Bonjour ! 🎁 Je cherche un article${searchQuery ? ` (« ${searchQuery} »)` : ''} à ${settings.city}. Pouvez-vous m'aider ?`,
    settings.whatsappPhone
  );

  return (
    <main className="container-page space-y-10 pb-16 pt-8 sm:pt-12">
      {/* Page Header */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-gold">
              {settings.storeName}
            </p>
            <h1 className="text-display-md font-extrabold tracking-tight text-ink">
              {headingTitle}
            </h1>
            <p className="text-body-lg leading-relaxed text-ink-muted">
              {headingSubtitle}
            </p>
          </div>

          <span className="badge badge-primary shrink-0">
            {products.length} article{products.length > 1 ? 's' : ''} trouvé
            {products.length > 1 ? 's' : ''}
          </span>
        </div>

        {/* Search & Filter Bar */}
        <form
          action="/catalogue"
          method="get"
          role="search"
          className="flex flex-col gap-4 sm:flex-row"
        >
          {categorySlug && (
            <input type="hidden" name="categorie" value={categorySlug} />
          )}
          {eventGiftOnly && <input type="hidden" name="evenement" value="1" />}

          <div className="relative flex-1 search-input-wrapper">
            <Search className="search-icon" aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={searchQuery}
              placeholder="Rechercher un téléviseur, air fryer, blender, smartphone..."
              aria-label="Rechercher un produit dans le catalogue"
              className="search-input"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary shrink-0 gap-2"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Rechercher</span>
          </button>

          {hasActiveFilters && (
            <Link
              href="/catalogue"
              className="btn btn-secondary shrink-0 gap-2"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Réinitialiser</span>
            </Link>
          )}
        </form>

        {/* Category Filter Tabs */}
        <nav
          aria-label="Filtrer par catégorie"
          className="flex flex-wrap gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          <Link
            href={
              searchQuery
                ? `/catalogue?q=${encodeURIComponent(searchQuery)}`
                : '/catalogue'
            }
            className={`shrink-0 btn ${
              !categorySlug && !eventGiftOnly
                ? 'btn-primary'
                : 'btn-secondary'
            }`}
          >
            Tous les produits
          </Link>

          <Link
            href={
              searchQuery
                ? `/catalogue?evenement=1&q=${encodeURIComponent(searchQuery)}`
                : '/catalogue?evenement=1'
            }
            className={`shrink-0 btn gap-1.5 ${
              eventGiftOnly ? 'btn-gold' : 'btn-secondary border-brand-gold/40 bg-brand-gold-light text-brand-gold-hover hover:bg-brand-gold-lighter'
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Idées Cadeaux</span>
          </Link>

          {categories.map((category) => {
            const isSelected = categorySlug === category.slug && !eventGiftOnly;
            const href = searchQuery
              ? `/catalogue?categorie=${encodeURIComponent(category.slug)}&q=${encodeURIComponent(searchQuery)}`
              : `/catalogue?categorie=${encodeURIComponent(category.slug)}`;

            return (
              <Link
                key={category.id}
                href={href}
                className={`shrink-0 btn ${
                  isSelected ? 'btn-primary' : 'btn-secondary'
                }`}
              >
                {category.name}
              </Link>
            );
          })}
        </nav>
      </section>

      {/* Products Grid */}
      {products.length > 0 ? (
        <section aria-label="Liste des produits">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : (
        <section className="empty-state">
          <Search className="empty-state-icon" />
          <h3 className="empty-state-title">Aucun article ne correspond à votre recherche</h3>
          <p className="empty-state-description">
            Essayez un autre mot-clé, parcourez tout le catalogue ou demandez
            directement à l'équipe Event Gift sur WhatsApp si le modèle souhaité est
            disponible.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row mt-4">
            <Link
              href="/catalogue"
              className="btn btn-primary gap-2"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Voir tout le catalogue</span>
            </Link>
            <a
              href={whatsappHelpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary gap-2"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Demander sur WhatsApp</span>
            </a>
          </div>
        </section>
      )}
    </main>
  );
}