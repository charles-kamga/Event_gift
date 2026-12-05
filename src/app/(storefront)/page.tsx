import Link from 'next/link';
import { ArrowRight, Gift, MessageCircle, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { ProductCard } from '@/components/storefront/ProductCard';
import {
  getCachedCategories,
  getCachedProducts,
  getCachedStoreSettings,
} from '@/modules/catalog/catalog.service';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

export default async function HomePage() {
  const [settings, categories, featured] = await Promise.all([
    getCachedStoreSettings(),
    getCachedCategories(),
    getCachedProducts({ featuredOnly: true }),
  ]);

  const products = featured.length > 0 ? featured.slice(0, 6) : (await getCachedProducts()).slice(0, 6);
  const whatsappUrl = buildWhatsAppShareUrl(
    'Bonjour ! Je souhaite être conseillé(e) pour un cadeau sur mesure.',
    settings.whatsappPhone
  );

  return (
    <>
      {/* Hero éditorial — center aligned, max-w-narrow */}
      <section className="container-page grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div className="max-w-xl animate-[var(--animate-fade-up)]">
          <span className="eyebrow inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {settings.storeName} · {settings.city}
          </span>
          <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-night sm:text-5xl lg:text-6xl text-balance">
            Des cadeaux qui restent dans les mémoires.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg text-pretty">
            Mariages, anniversaires, naissances, crémaillères ou simples attentions : nous
            sélectionnons des pièces utiles et élégantes, emballées avec soin et livrées partout
            où vous êtes.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/catalogue" className="btn btn-primary btn-lg">
              Découvrir le catalogue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/catalogue?evenement=1" className="btn btn-outline btn-lg">
              <Gift className="h-4 w-4 text-gold" aria-hidden="true" />
              Idées cadeaux
            </Link>
          </div>

          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Prix</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-night">En FCFA</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Emballage</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-night">Sur mesure</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted">Livraison</dt>
              <dd className="mt-1 font-display text-lg font-semibold text-night">Yaoundé &amp; plus</dd>
            </div>
          </dl>
        </div>

        <div className="relative animate-[var(--animate-fade-in)] animate-stagger-1">
          <div className="absolute -inset-4 rounded-[2.5rem] bg-gold/10 blur-2xl" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-[2rem] border border-line bg-paper shadow-soft">
            <img
              src="/products/machine-cafe-expresso.webp"
              alt="Machine à café expresso — sélection Event Gift"
              className="aspect-[4/5] w-full object-cover"
            />
            <div className="absolute bottom-4 left-4 rounded-full bg-paper/95 px-4 py-2 text-xs font-semibold text-night shadow-sm backdrop-blur">
              Sélection premium · {settings.city}
            </div>
          </div>
        </div>
      </section>

      {/* Engagements — 3 piliers */}
      <section className="border-y border-line bg-paper">
        <div className="container-page grid gap-8 py-12 sm:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Produits au meilleur prix',
              text: 'Des tarifs transparents en FCFA, sans surprise.',
            },
            {
              icon: Gift,
              title: 'Emballage soigné',
              text: 'Standard ou Premium, avec carte de vœux sur demande.',
            },
            {
              icon: Truck,
              title: 'Livraison partout',
              text: 'Yaoundé, retrait en boutique et expéditions au Cameroun.',
            },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-pale text-gold">
                <item.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Catégories — grille 2/3 cols */}
      {categories.length > 0 && (
        <section className="container-page py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Explorer</p>
              <h2 className="section-title mt-2">Nos univers</h2>
            </div>
            <Link href="/catalogue" className="btn btn-ghost btn-sm text-night">
              Tout voir
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/catalogue?categorie=${encodeURIComponent(category.slug)}`}
                className="group card-interactive flex flex-col justify-between p-7"
              >
                <div>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-night/5 text-night">
                    <Gift className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-semibold text-ink transition-colors group-hover:text-night">
                    {category.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                    {category.description}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-night">
                  Parcourir
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Sélection — produits featured */}
      <section className="container-page pb-16 sm:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Coup de cœur</p>
            <h2 className="section-title mt-2">La sélection Event Gift</h2>
          </div>
          <Link href="/catalogue" className="btn btn-outline btn-sm">
            Tout le catalogue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="card mt-8 p-12 text-center text-sm text-muted">
            Le catalogue est en cours de mise à jour. Revenez très vite.
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        )}
      </section>

      {/* CTA WhatsApp — terracotta, warm accent */}
      <section className="container-page pb-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-night px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-terracotta/20 blur-3xl" aria-hidden="true" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-terracotta-soft">
              Conseil personnalisé
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl text-balance">
              Un événement à préparer ? Parlons-en.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/75 sm:text-base text-pretty">
              Dites-nous l&apos;occasion, votre budget et la personne à surprendre. Nous vous
              proposons une sélection et finalisons le règlement directement sur WhatsApp.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-terracotta btn-lg mt-8"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              Discuter sur WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}