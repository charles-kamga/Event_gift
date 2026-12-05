import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ChevronRight,
  Gift,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Heart,
  Share2,
  CheckCircle2,
} from 'lucide-react';
import { AddToCartPanel } from '@/components/storefront/AddToCartPanel';
import { ProductCard } from '@/components/storefront/ProductCard';
import { ProductVisual } from '@/components/storefront/ProductVisual';
import { ShareButtons } from '@/components/storefront/ShareButtons';
import {
  getCachedProductBySlug,
  getCachedProducts,
  getCachedStoreSettings,
} from '@/modules/catalog/catalog.service';
import { formatXAF } from '@/shared/domain/money-xaf';
import { getAppBaseUrl } from '@/shared/supabase/config';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getCachedProductBySlug(slug),
    getCachedStoreSettings(),
  ]);

  if (!product) {
    return {
      title: 'Produit introuvable',
      description: `Cet article n'est plus disponible sur ${settings.storeName}.`,
    };
  }

  const formattedPrice = formatXAF(product.unitPriceXaf);
  const ogTitle = `${product.name} — ${formattedPrice}`;
  const ogDescription = `${product.description} Disponible sur ${settings.storeName} — commande directe sur WhatsApp.`;
  const productUrl = `${getAppBaseUrl()}/produit/${product.slug}`;

  const images =
    product.imagePath && product.imagePath.startsWith('http')
      ? [{ url: product.imagePath, alt: product.name }]
      : [
          {
            url: settings.logoPath || '/brand/event-gift-logo-transparent.png',
            alt: product.name,
          },
        ];

  return {
    title: ogTitle,
    description: ogDescription,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      locale: 'fr_CM',
      type: 'website',
      url: productUrl,
      siteName: settings.storeName,
      images,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;

  const [product, settings, allProducts] = await Promise.all([
    getCachedProductBySlug(slug),
    getCachedStoreSettings(),
    getCachedProducts(),
  ]);

  if (!product) {
    notFound();
  }

  const productUrl = `${getAppBaseUrl()}/produit/${product.slug}`;

  const sameCategory = allProducts.filter(
    (item) => item.id !== product.id && item.categoryId === product.categoryId
  );
  const otherSuggestions = allProducts.filter(
    (item) => item.id !== product.id && item.categoryId !== product.categoryId
  );
  const relatedProducts = [...sameCategory, ...otherSuggestions].slice(0, 4);

  const sizeTierLabels: Record<string, string> = {
    SMALL: 'Petit (≤ 30 cm)',
    MEDIUM: 'Moyen (30–60 cm)',
    LARGE: 'Grand (> 60 cm)',
  };

  return (
    <main className="container-page space-y-12 pb-16 pt-8 sm:pt-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Fil d'Ariane"
        className="breadcrumb"
      >
        <Link href="/" className="hover:text-brand-night transition-colors">
          Accueil
        </Link>
        <ChevronRight className="breadcrumb-separator h-3.5 w-3.5" aria-hidden="true" />
        <Link href="/catalogue" className="hover:text-brand-night transition-colors">
          Catalogue
        </Link>
        {product.categoryName && product.categorySlug && (
          <>
            <ChevronRight className="breadcrumb-separator h-3.5 w-3.5" aria-hidden="true" />
            <Link
              href={`/catalogue?categorie=${encodeURIComponent(product.categorySlug)}`}
              className="hover:text-brand-night transition-colors"
            >
              {product.categoryName}
            </Link>
          </>
        )}
        <ChevronRight className="breadcrumb-separator h-3.5 w-3.5" aria-hidden="true" />
        <span className="breadcrumb-current">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        {/* Product Gallery */}
        <div className="space-y-5 lg:col-span-6">
          {/* Main Image */}
          <div className="overflow-hidden rounded-3xl border border-border/90 bg-white shadow-sm">
            <ProductVisual
              name={product.name}
              imagePath={product.imagePath}
              categorySlug={product.categorySlug}
              categoryName={product.categoryName}
              isWeddingGift={product.isWeddingGift}
              aspect="detail"
              priority
            />
          </div>

          {/* Trust Badges */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="card p-4 flex items-center gap-3 transition-colors hover:border-brand-gold/40">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-night/10 text-brand-night">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-ink text-sm">Produits au meilleur prix</p>
                <p className="text-xs text-ink-muted">Tarifs transparents en FCFA</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3 transition-colors hover:border-brand-gold/40">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold-light text-brand-gold-hover">
                <Gift className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-ink text-sm">Idées cadeaux sur mesure</p>
                <p className="text-xs text-ink-muted">Emballage 3D + carte de vœux</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3 transition-colors hover:border-brand-gold/40">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-whatsapp-light text-whatsapp">
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-ink text-sm">Règlement sur WhatsApp</p>
                <p className="text-xs text-ink-muted">Orange Money / MTN MoMo</p>
              </div>
            </div>
          </div>
        </div>

        {/* Product Info & Purchase */}
        <div className="space-y-6 lg:col-span-6">
          <div className="space-y-4">
            {/* Category & Gift Badge */}
            <div className="flex flex-wrap items-center gap-2">
              {product.categoryName && product.categorySlug && (
                <Link
                  href={`/catalogue?categorie=${encodeURIComponent(product.categorySlug)}`}
                  className="badge badge-neutral hover:bg-brand-night/10 hover:text-brand-night transition-colors"
                >
                  {product.categoryName}
                </Link>
              )}
              {product.isWeddingGift && (
                <span className="gift-badge">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Idée Cadeau Événement
                </span>
              )}
              {product.isFeatured && (
                <span className="featured-badge">
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  Article vedette
                </span>
              )}
            </div>

            {/* Product Title */}
            <h1 className="text-display-sm font-extrabold tracking-tight text-ink">
              {product.name}
            </h1>

            {/* Price */}
            <div className="flex flex-wrap items-baseline gap-4">
              <p className="price-display-lg">
                {formatXAF(product.unitPriceXaf)}
              </p>
              <span className="badge badge-neutral">
                Prix unitaire · Règlement sur WhatsApp
              </span>
            </div>

            {/* Stock/Fragile Status */}
            <div className="flex items-center gap-3">
              {product.isFragile ? (
                <span className="fragile-badge">
                  <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                  Article fragile — Livraison Yaoundé uniquement
                </span>
              ) : (
                <span className="badge badge-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Disponible à la commande — Livraison partout au Cameroun
                </span>
              )}

              {/* Size Tier */}
              <span className={`badge ${
                product.sizeTier === 'SMALL' ? 'tier-small' :
                product.sizeTier === 'MEDIUM' ? 'tier-medium' : 'tier-large'
              }`}>
                <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
                Dimension emballage : {sizeTierLabels[product.sizeTier] || product.sizeTier}
              </span>
            </div>

            {/* Description */}
            <div className="prose prose-zinc max-w-none text-body-lg leading-relaxed text-ink-muted">
              <p>{product.description}</p>
            </div>
          </div>

          {/* Add to Cart Panel */}
          <AddToCartPanel product={product} />

          {/* Share Buttons */}
          <ShareButtons
            storeName={settings.storeName}
            whatsappPhone={settings.whatsappPhone}
            productName={product.name}
            unitPriceXaf={product.unitPriceXaf}
            productUrl={productUrl}
          />
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section aria-labelledby="similaires-heading" className="space-y-8">
          <div className="section-header">
            <h2 id="similaires-heading" className="section-header-heading">
              Vous aimerez aussi
            </h2>
            <Link
              href="/catalogue"
              className="section-header-action inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-night hover:underline"
            >
              Voir tout le catalogue
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Full Width CTA */}
      <section className="rounded-3xl gradient-gold-subtle p-8 sm:p-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-night">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Besoin d'un conseil ?
            </span>
            <h2 className="text-display-sm font-extrabold tracking-tight text-ink">
              Une question sur ce produit ?
            </h2>
            <p className="text-body-lg leading-relaxed text-ink-muted">
              Notre équipe vous accompagne pour choisir l'emballage, la livraison
              et finaliser votre commande sur WhatsApp.
            </p>
          </div>

          <a
            href={`https://wa.me/${settings.whatsappPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour ! 🎁 Je m'intéresse au produit « ${product.name} » (${formatXAF(product.unitPriceXaf)}). Pourrais-je avoir plus d'infos ?`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-lg gap-2 shrink-0 whatsapp-pulse"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>Poser une question sur WhatsApp</span>
          </a>
        </div>
      </section>
    </main>
  );
}