import Link from 'next/link';
import { Search } from 'lucide-react';
import { ProductCard } from '@/components/storefront/ProductCard';
import {
  getCachedCategories,
  getCachedProducts,
} from '@/modules/catalog/catalog.service';

interface CataloguePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CataloguePage({ searchParams }: CataloguePageProps) {
  const params = await searchParams;
  const categorie = typeof params.categorie === 'string' ? params.categorie : undefined;
  const q = typeof params.q === 'string' ? params.q : undefined;
  const evenement = params.evenement === '1';

  const [categories, products] = await Promise.all([
    getCachedCategories(),
    getCachedProducts({
      categorySlug: categorie,
      search: q,
      eventGiftOnly: evenement,
    }),
  ]);

  const activeCategory = categories.find((category) => category.slug === categorie);

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">{evenement ? 'Idées cadeaux' : 'Catalogue'}</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-night sm:text-5xl">
          {activeCategory ? activeCategory.name : evenement ? 'Cadeaux d’événements' : 'Toutes nos pièces'}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          {activeCategory
            ? activeCategory.description
            : 'Électroménager, high-tech et cadeaux d’événements sélectionnés pour leur qualité et leur élégance.'}
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-center md:justify-between">
        <form action="/catalogue" method="get" className="relative w-full md:max-w-sm">
          {categorie && <input type="hidden" name="categorie" value={categorie} />}
          {evenement && <input type="hidden" name="evenement" value="1" />}
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Rechercher un article…"
            className="field pl-11"
            aria-label="Rechercher un produit"
          />
        </form>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/catalogue"
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              !categorie && !evenement
                ? 'bg-night text-white'
                : 'border border-line text-muted hover:border-night hover:text-night'
            }`}
          >
            Tout
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/catalogue?categorie=${encodeURIComponent(category.slug)}`}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                categorie === category.slug
                  ? 'bg-night text-white'
                  : 'border border-line text-muted hover:border-night hover:text-night'
              }`}
            >
              {category.name}
            </Link>
          ))}
          <Link
            href="/catalogue?evenement=1"
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              evenement
                ? 'bg-gold text-night'
                : 'border border-gold/40 text-gold hover:bg-gold-pale'
            }`}
          >
            Idées cadeaux
          </Link>
        </div>
      </div>

      <div className="mt-8">
        {products.length === 0 ? (
          <div className="card p-12 text-center">
            <h2 className="font-serif text-2xl font-semibold text-ink">Aucun article trouvé</h2>
            <p className="mt-2 text-sm text-muted">
              Essayez une autre recherche ou explorez l&apos;ensemble du catalogue.
            </p>
            <Link href="/catalogue" className="btn btn-primary btn-md mt-6">
              Voir tout le catalogue
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-muted">
              {products.length} article{products.length > 1 ? 's' : ''}
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
