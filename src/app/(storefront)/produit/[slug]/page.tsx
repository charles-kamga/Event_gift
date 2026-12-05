import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Gift, MessageCircle, Package, ShieldAlert, Truck } from 'lucide-react';
import { AddToCartButton } from '@/components/storefront/AddToCartButton';
import { ProductCard } from '@/components/storefront/ProductCard';
import {
  getCachedProductBySlug,
  getCachedProducts,
  getCachedStoreSettings,
} from '@/modules/catalog/catalog.service';
import { formatXAF } from '@/shared/domain/money-xaf';
import { PRODUCT_SIZE_TIER_LABELS } from '@/shared/domain/packaging-matrix';
import { buildProductWhatsAppMessage, buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getCachedProductBySlug(slug),
    getCachedStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const related = (await getCachedProducts({ categorySlug: product.categorySlug }))
    .filter((item) => item.id !== product.id)
    .slice(0, 3);

  const whatsappUrl = buildWhatsAppShareUrl(
    buildProductWhatsAppMessage({
      productName: product.name,
      unitPriceXaf: product.unitPriceXaf,
      productUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/produit/${product.slug}`,
    }),
    settings.whatsappPhone
  );

  return (
    <div className="container-page py-10 sm:py-14">
      <Link href="/catalogue" className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-night">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour au catalogue
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-[2rem] border border-line bg-paper">
          {product.imagePath ? (
            <img
              src={product.imagePath}
              alt={product.name}
              className="aspect-square w-full object-cover"
            />
          ) : (
            <div className="flex aspect-square items-center justify-center text-night/20">
              <Package className="h-20 w-20" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {product.categoryName && (
              <span className="badge badge-night">{product.categoryName}</span>
            )}
            {product.isWeddingGift && (
              <span className="badge badge-gold">
                <Gift className="mr-1 h-3 w-3" aria-hidden="true" />
                Idée cadeau
              </span>
            )}
            {product.isFragile && (
              <span className="badge bg-rose-50 text-rose-700">
                <ShieldAlert className="mr-1 h-3 w-3" aria-hidden="true" />
                Fragile
              </span>
            )}
          </div>

          <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight tracking-tight text-night sm:text-5xl">
            {product.name}
          </h1>
          <p className="mt-4 text-2xl font-bold text-ink">{formatXAF(product.unitPriceXaf)}</p>
          <p className="mt-5 text-sm leading-relaxed text-muted sm:text-base">
            {product.description}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-paper p-4">
              <p className="text-[10px] uppercase tracking-wider text-muted">Format</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {PRODUCT_SIZE_TIER_LABELS[product.sizeTier]}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-paper p-4">
              <p className="text-[10px] uppercase tracking-wider text-muted">Livraison</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {product.isFragile ? 'Yaoundé uniquement' : 'Yaoundé et Cameroun'}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <AddToCartButton
              product={product}
              label="Ajouter au panier"
              className="btn-md flex-1"
            />
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-md flex-1"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Demander conseil
            </a>
          </div>

          <div className="mt-8 space-y-3 border-t border-line pt-6 text-sm text-muted">
            <p className="flex items-start gap-3">
              <Gift className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              Emballage cadeau Standard ou Premium disponible au moment de la commande.
            </p>
            <p className="flex items-start gap-3">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              Livraison Yaoundé ou expédition selon votre zone, confirmée sur WhatsApp.
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Vous aimerez aussi</p>
              <h2 className="section-title mt-2">Dans le même univers</h2>
            </div>
            <Link href="/catalogue" className="btn btn-ghost btn-sm text-night">
              Tout voir
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
