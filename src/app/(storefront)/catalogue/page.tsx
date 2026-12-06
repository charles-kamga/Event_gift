import type { Metadata } from 'next';
import { CatalogueClient } from '@/components/storefront/CatalogueClient';
import {
  getCachedCategories,
  getCachedProducts,
} from '@/modules/catalog/catalog.service';

export const metadata: Metadata = {
  title: 'Catalogue',
  description:
    'Parcourez notre sélection de cadeaux d’événements, d’électroménager et d’appareils high-tech en FCFA à Yaoundé.',
};

interface CataloguePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CataloguePage({ searchParams }: CataloguePageProps) {
  const params = await searchParams;
  const categorie = typeof params.categorie === 'string' ? params.categorie : undefined;
  const q = typeof params.q === 'string' ? params.q : undefined;
  const evenement = params.evenement === '1' || params.mariage === '1';

  const [categories, products] = await Promise.all([
    getCachedCategories(),
    getCachedProducts(),
  ]);

  return (
    <CatalogueClient
      categories={categories}
      products={products}
      initialCategory={categorie}
      initialQuery={q}
      initialEventOnly={evenement}
    />
  );
}
