import Link from 'next/link';
import { MessageCircle, Package } from 'lucide-react';
import { PriceDisplay } from '@/components/storefront/PriceDisplay';
import { ProductCard } from '@/components/storefront/ProductCard';
import {
  getCachedCategories,
  getCachedProducts,
  getCachedStoreSettings,
} from '@/modules/catalog/catalog.service';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

export default async function HomePage() {
  const [settings, categories, allProducts, featuredProducts] = await Promise.all([
    getCachedStoreSettings(),
    getCachedCategories(),
    getCachedProducts(),
    getCachedProducts({ featuredOnly: true }),
  ]);

  const selection =
    featuredProducts.length > 0 ? featuredProducts.slice(0, 6) : allProducts.slice(0, 6);

  // Deux pièces réelles du catalogue mises en scène dès le premier écran (mobile & desktop)
  const heroPrimary =
    allProducts.find((item) => item.slug === 'machine-a-cafe-expresso-inox') ??
    selection[0] ??
    allProducts[0];
  const heroSecondary =
    allProducts.find(
      (item) => item.id !== heroPrimary?.id && item.slug === 'friteuse-sans-huile-air-fryer-xxl-6l'
    ) ??
    allProducts.find((item) => item.id !== heroPrimary?.id);

  const heroPreviewItems = [heroPrimary, heroSecondary].filter(
    (item): item is NonNullable<typeof item> => Boolean(item)
  );

  // Associe à chaque univers un visuel réel issu de ses produits et son nombre d'articles actifs
  const categoriesWithVisual = categories.map((category) => {
    const categoryProducts = allProducts.filter((item) => item.categoryId === category.id);
    const coverProduct = categoryProducts.find((item) => item.imagePath) ?? categoryProducts[0];
    return {
      ...category,
      productCount: categoryProducts.length,
      coverImage: coverProduct?.imagePath ?? null,
    };
  });

  const shortBrandName = settings.storeName.split('—')[0]?.trim() || 'ELECTROLUX';
  const whatsappUrl = buildWhatsAppShareUrl(
    `Bonjour ${shortBrandName} ! Je prépare un événement et je souhaite être conseillé(e) pour choisir un cadeau.`,
    settings.whatsappPhone
  );

  return (
    <div className="space-y-12 pb-8 sm:space-y-20">
      {/* Scène d'ouverture éditoriale — Mobile-First : produits réels visibles sans scroller */}
      <section className="border-b border-line bg-gradient-to-b from-surface to-surface-warm/50 pt-6 pb-8 sm:pt-12 sm:pb-16 lg:py-20">
        <div className="container-page grid items-center gap-7 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-6 animate-[var(--animate-fade-up)]">
            <p className="text-xs font-semibold text-gold-ink sm:text-sm">
              Maison de cadeaux &amp; équipement · {settings.city}
            </p>

            <h1 className="mt-2.5 font-display text-[2.25rem] font-semibold leading-[1.06] text-night sm:mt-4 sm:text-5xl lg:text-[3.75rem]">
              Offrir juste, pour chaque grande occasion.
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:mt-5 sm:text-base lg:text-lg">
              Mariages, anniversaires, naissances ou crémaillères : choisissez parmi nos pièces
              sélectionnées en FCFA, préparées avec emballage cadeau sur mesure et livrées à{' '}
              {settings.city} ou expédiées au Cameroun.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3">
              <Link href="/catalogue" className="btn btn-primary btn-lg flex-1 sm:flex-none">
                Explorer le catalogue
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-lg flex-1 sm:flex-none"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Conseil WhatsApp
              </a>
            </div>

            {/* Raccourcis d'occasions — 1 ligne défilable tactile sur mobile */}
            <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar sm:mt-7">
              <Link
                href="/catalogue?evenement=1"
                className="rounded-full border border-gold/35 bg-gold-pale px-3.5 py-1.5 text-xs font-semibold text-gold-ink whitespace-nowrap hover:border-gold"
              >
                Mariages &amp; cérémonies
              </Link>
              {categories.slice(0, 3).map((category) => (
                <Link
                  key={category.id}
                  href={`/catalogue?categorie=${encodeURIComponent(category.slug)}`}
                  className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-medium text-muted whitespace-nowrap hover:border-night hover:text-night"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Mise en scène de 2 vraies pièces : 2 colonnes dès le mobile (visible d'emblée), composition asymétrique sur desktop */}
          {heroPreviewItems.length > 0 && (
            <div className="min-w-0 lg:col-span-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-5">
                {heroPreviewItems.map((product, index) => (
                  <Link
                    key={product.id}
                    href={`/produit/${product.slug}`}
                    className={`group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-[var(--shadow-card)] transition-transform duration-300 hover:-translate-y-1 sm:rounded-3xl ${
                      index === 1 ? 'lg:mt-8' : ''
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-warm sm:aspect-[4/4]">
                      {product.imagePath ? (
                        <img
                          src={product.imagePath}
                          alt={product.name}
                          loading="eager"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-night/20">
                          <Package className="h-8 w-8" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
                      <p className="line-clamp-1 text-xs font-semibold text-ink sm:text-sm">
                        {product.name}
                      </p>
                      <div className="mt-1 flex items-baseline justify-between gap-1">
                        <PriceDisplay amountXaf={product.unitPriceXaf} size="sm" />
                        <span className="hidden text-xs font-medium text-muted group-hover:text-night sm:inline">
                          Voir la pièce
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bandeau éditorial sobre des 3 engagements (sans rangée de boîtes d'icônes génériques) */}
        <div className="container-page mt-8 border-t border-line/80 pt-6 sm:mt-12 sm:pt-8">
          <dl className="grid gap-4 sm:grid-cols-3 sm:divide-x sm:divide-line">
            <div className="sm:pr-6">
              <dt className="text-sm font-bold text-night">Produits au meilleur prix</dt>
              <dd className="mt-0.5 text-xs leading-relaxed text-muted">
                Tarifs affichés en FCFA entiers, vérifiés avant chaque remise.
              </dd>
            </div>
            <div className="sm:px-6">
              <dt className="text-sm font-bold text-night">Emballage cadeau sur mesure</dt>
              <dd className="mt-0.5 text-xs leading-relaxed text-muted">
                Formule Standard ou Prestige avec carte de vœux personnalisée selon le format.
              </dd>
            </div>
            <div className="sm:pl-6">
              <dt className="text-sm font-bold text-night">
                Livraison {settings.city} &amp; Cameroun
              </dt>
              <dd className="mt-0.5 text-xs leading-relaxed text-muted">
                Retrait gratuit, coursier en ville ou expédition sécurisée hors-ville.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Sélection produits — Deux par deux sur mobile, trois par rangée sur grand écran */}
      <section className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-semibold text-night sm:text-4xl">
              Pièces phares du moment
            </h2>
            <p className="mt-1 text-sm text-muted">
              Prêtes à offrir ou à réserver directement sur WhatsApp.
            </p>
          </div>
          <Link href="/catalogue" className="btn btn-outline btn-sm">
            Tout le catalogue ({allProducts.length})
          </Link>
        </div>

        {selection.length === 0 ? (
          <div className="card mt-6 p-10 text-center text-sm text-muted">
            Le catalogue est en cours de mise à jour.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {selection.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        )}
      </section>

      {/* Univers photographiques asymétriques (Bento éditorial remplaçant les 3 cartes à icône identique) */}
      {categoriesWithVisual.length > 0 && (
        <section className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-3xl font-semibold text-night sm:text-4xl">
                Parcourir par univers
              </h2>
              <p className="mt-1 text-sm text-muted">
                Trois collections complémentaires pour équiper un foyer ou marquer une étape.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3.5 lg:grid-cols-12 lg:gap-6">
            {categoriesWithVisual.map((category, index) => {
              const isLead = index === 0;
              return (
                <Link
                  key={category.id}
                  href={`/catalogue?categorie=${encodeURIComponent(category.slug)}`}
                  className={`group card-interactive overflow-hidden ${
                    isLead
                      ? 'flex flex-col lg:col-span-6 lg:row-span-2'
                      : 'flex items-center gap-4 p-3.5 sm:p-5 lg:col-span-6'
                  }`}
                >
                  <div
                    className={`shrink-0 overflow-hidden bg-surface-warm ${
                      isLead
                        ? 'aspect-[16/9] w-full lg:aspect-[16/10]'
                        : 'h-20 w-20 rounded-xl sm:h-28 sm:w-28 sm:rounded-2xl'
                    }`}
                  >
                    {category.coverImage ? (
                      <img
                        src={category.coverImage}
                        alt={category.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-night/20">
                        <Package className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className={isLead ? 'flex flex-1 flex-col justify-between p-5 sm:p-6' : 'min-w-0 flex-1'}>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xl font-semibold text-ink group-hover:text-night sm:text-2xl">
                          {category.name}
                        </h3>
                        <span className="badge badge-muted shrink-0">
                          {category.productCount} pièce{category.productCount > 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                        {category.description}
                      </p>
                    </div>

                    {isLead && (
                      <span className="mt-4 inline-block text-sm font-semibold text-night underline-offset-4 group-hover:underline">
                        Explorer cette collection
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Scène finale — Conseil sur mesure (contraste blanc pur sur Bleu Nuit Profond, zéro halo artificiel) */}
      <section className="container-page">
        <div className="rounded-3xl border border-night bg-night-deep px-6 py-10 text-white sm:px-12 sm:py-14">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-soft">
                Accompagnement personnalisé · {settings.city}
              </p>
              <h2 className="mt-2.5 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
                Un mariage, une crémaillère ou un budget précis ?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                Indiquez-nous l&apos;occasion et votre enveloppe en FCFA. Nous vous conseillons les
                pièces adaptées, préparons l&apos;emballage cadeau avec carte de vœux et organisons
                la remise ou l&apos;expédition directement sur WhatsApp.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-lg"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Écrire à l&apos;équipe sur WhatsApp
              </a>
              <p className="text-center text-xs text-white/60">
                Aucun paiement sur le site · Dépôt confirmé sur WhatsApp
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
