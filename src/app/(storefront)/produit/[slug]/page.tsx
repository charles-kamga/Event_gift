import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Gift, Package, ShieldAlert, Truck } from 'lucide-react';
import { PriceDisplay } from '@/components/storefront/PriceDisplay';
import { ProductCard } from '@/components/storefront/ProductCard';
import { ProductPurchasePanel } from '@/components/storefront/ProductPurchasePanel';
import {
  getCachedDeliveryZones,
  getCachedPackagingOptions,
  getCachedProductBySlug,
  getCachedProducts,
  getCachedStoreSettings,
} from '@/modules/catalog/catalog.service';
import {
  getPackagingUnitPriceForTier,
  normalizePackagingQuality,
  PRODUCT_SIZE_TIER_LABELS,
} from '@/shared/domain/packaging-matrix';
import { getAppBaseUrl } from '@/shared/supabase/config';
import { buildProductWhatsAppMessage, buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [product, settings, packagingOptions, deliveryZones] = await Promise.all([
    getCachedProductBySlug(slug),
    getCachedStoreSettings(),
    getCachedPackagingOptions(),
    getCachedDeliveryZones(),
  ]);

  if (!product) {
    notFound();
  }

  const related = (await getCachedProducts({ categorySlug: product.categorySlug }))
    .filter((item) => item.id !== product.id)
    .slice(0, 3);

  const paidPackaging = packagingOptions
    .filter((opt) => normalizePackagingQuality(opt.code) !== 'NONE')
    .map((opt) => ({
      id: opt.id,
      name: opt.name,
      feeXaf: getPackagingUnitPriceForTier(opt, product.sizeTier),
    }));

  const yaoundePaidZones = deliveryZones.filter((z) => !z.isIntercity && !z.isPickup);
  const intercityZones = deliveryZones.filter((z) => z.isIntercity);
  const minYaoundeFee =
    yaoundePaidZones.length > 0 ? Math.min(...yaoundePaidZones.map((z) => z.feeXaf)) : 2000;
  const minIntercityFee =
    intercityZones.length > 0 ? Math.min(...intercityZones.map((z) => z.feeXaf)) : 6000;

  const whatsappQuestionUrl = buildWhatsAppShareUrl(
    buildProductWhatsAppMessage({
      productName: product.name,
      unitPriceXaf: product.unitPriceXaf,
      productUrl: `${getAppBaseUrl()}/produit/${product.slug}`,
    }),
    settings.whatsappPhone
  );

  return (
    <div className="container-page py-6 pb-24 sm:py-12 md:pb-16">
      {/* Fil de navigation contextuel */}
      <nav className="flex items-center gap-2 text-xs font-medium text-muted sm:text-sm" aria-label="Fil d'Ariane">
        <Link
          href={
            product.categorySlug
              ? `/catalogue?categorie=${encodeURIComponent(product.categorySlug)}`
              : '/catalogue'
          }
          className="inline-flex min-h-10 items-center gap-1.5 hover:text-night"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {product.categoryName ?? 'Retour au catalogue'}
        </Link>
      </nav>

      <div className="mt-4 grid gap-7 lg:mt-6 lg:grid-cols-12 lg:gap-12">
        {/* Visuel produit */}
        <div className="min-w-0 lg:col-span-6">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-surface-warm sm:rounded-3xl">
            {product.imagePath ? (
              <img
                src={product.imagePath}
                alt={product.name}
                className="aspect-[4/3] w-full object-cover sm:aspect-square"
              />
            ) : (
              <div className="flex aspect-square items-center justify-center text-night/20">
                <Package className="h-16 w-16" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>

        {/* Détails, prix & commande directe */}
        <div className="flex min-w-0 flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            {product.categoryName && (
              <span className="badge badge-night">{product.categoryName}</span>
            )}
            <span className="badge badge-muted">
              {PRODUCT_SIZE_TIER_LABELS[product.sizeTier]}
            </span>
            {product.isFragile && (
              <span className="badge badge-warning">
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                Fragile · Yaoundé uniquement
              </span>
            )}
          </div>

          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-night sm:text-4xl lg:text-5xl">
            {product.name}
          </h1>

          <div className="mt-3">
            <PriceDisplay amountXaf={product.unitPriceXaf} size="xl" />
          </div>

          <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
            {product.description}
          </p>

          <ProductPurchasePanel
            product={product}
            whatsappQuestionUrl={whatsappQuestionUrl}
          />

          {/* Transparence tarifaire : vrais tarifs d'emballage & de livraison pour ce format */}
          <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-paper px-4 py-1 sm:px-5">
            {paidPackaging.length > 0 && (
              <div className="flex items-start gap-3 py-3.5">
                <Gift className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
                <div className="min-w-0 flex-1 text-xs sm:text-sm">
                  <p className="font-semibold text-ink">
                    Options d&apos;emballage cadeau ({PRODUCT_SIZE_TIER_LABELS[product.sizeTier].toLowerCase()})
                  </p>
                  <ul className="mt-1 space-y-1 text-muted">
                    {paidPackaging.map((pkg) => (
                      <li key={pkg.id} className="flex items-baseline justify-between gap-2">
                        <span className="truncate">{pkg.name}</span>
                        <PriceDisplay
                          amountXaf={pkg.feeXaf}
                          prefix="+"
                          size="sm"
                          tone="ink"
                          className="text-xs font-semibold"
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 py-3.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-night" aria-hidden="true" />
              <div className="min-w-0 flex-1 text-xs sm:text-sm">
                <p className="font-semibold text-ink">Livraison &amp; retrait</p>
                {product.isFragile ? (
                  <p className="mt-1 leading-relaxed text-warning">
                    Pièce fragile : retrait gratuit à {settings.city} ou livraison urbaine à{' '}
                    {settings.city} (dès{' '}
                    <PriceDisplay
                      amountXaf={minYaoundeFee}
                      size="sm"
                      tone="ink"
                      className="text-xs"
                    />
                    ). Non expédiée hors-ville.
                  </p>
                ) : (
                  <p className="mt-1 leading-relaxed text-muted">
                    Retrait gratuit à {settings.city}, coursier en ville dès{' '}
                    <PriceDisplay
                      amountXaf={minYaoundeFee}
                      size="sm"
                      tone="ink"
                      className="text-xs"
                    />{' '}
                    ou expédition Cameroun dès{' '}
                    <PriceDisplay
                      amountXaf={minIntercityFee}
                      size="sm"
                      tone="ink"
                      className="text-xs"
                    />
                    .
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Articles similaires */}
      {related.length > 0 && (
        <section className="mt-14 sm:mt-20">
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-night sm:text-3xl">
              Dans le même univers
            </h2>
            <Link href="/catalogue" className="btn btn-outline btn-sm">
              Tout voir
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
