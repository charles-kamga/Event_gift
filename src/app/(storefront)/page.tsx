import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  Gift,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  Truck,
  Star,
} from 'lucide-react';
import { ProductCard } from '@/components/storefront/ProductCard';
import {
  getCachedCategories,
  getCachedProducts,
  getCachedStoreSettings,
} from '@/modules/catalog/catalog.service';
import { getAppBaseUrl } from '@/shared/supabase/config';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const baseUrl = getAppBaseUrl();
  const title = settings.storeName;
  const description = `${settings.tagline}. Sélectionnez vos articles en FCFA et finalisez votre commande directement sur WhatsApp.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      locale: 'fr_CM',
      type: 'website',
      url: baseUrl,
      siteName: settings.storeName,
      images: [
        {
          url: settings.logoPath || '/brand/event-gift-logo-transparent.png',
          alt: settings.storeName,
        },
      ],
    },
  };
}

export default async function StorefrontHomePage() {
  const [settings, categories, featuredProducts] = await Promise.all([
    getCachedStoreSettings(),
    getCachedCategories(),
    getCachedProducts({ featuredOnly: true }),
  ]);

  const displayedProducts =
    featuredProducts.length > 0
      ? featuredProducts.slice(0, 6)
      : (await getCachedProducts()).slice(0, 6);

  const whatsappContactUrl = buildWhatsAppShareUrl(
    `Bonjour ! 🎁 Je souhaite être conseillé(e) pour un cadeau sur mesure.`,
    settings.whatsappPhone
  );

  return (
    <main className="container-page space-y-14 pb-16 pt-8 sm:pt-12 lg:pt-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl gradient-hero px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-18">
        {/* Decorative orbs */}
        <div
          className="hero-orb-gold -right-20 -top-20 h-64 w-64 sm:-right-32 sm:-top-32 sm:h-80 sm:w-80"
          aria-hidden="true"
        />
        <div
          className="hero-orb-night -left-20 -bottom-20 h-64 w-64 sm:-left-32 sm:-bottom-32 sm:h-80 sm:w-80"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-brand-gold-light">
              <Sparkles className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />
              <span>{settings.storeName} · {settings.city}</span>
            </div>

            <h1 className="text-display-md font-extrabold tracking-tight text-white text-balance">
              {settings.tagline}
            </h1>

            <p className="text-body-lg leading-relaxed text-stone-200 max-w-xl">
              Cadeaux sur mesure, électroménager et high-tech au meilleur prix.
              Sélectionnez vos articles et envoyez votre liste sur WhatsApp.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/catalogue"
                className="btn btn-gold btn-lg gap-2"
              >
                <span>Voir le catalogue</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>

              <Link
                href="/catalogue?evenement=1"
                className="btn bg-white/10 text-white border border-white/20 hover:bg-white/20 btn-lg gap-2"
              >
                <Gift className="h-5 w-5 text-brand-gold-light" aria-hidden="true" />
                <span>Idées Cadeaux</span>
              </Link>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative hidden lg:block">
            <div className="relative aspect-square max-w-md mx-auto">
              <div className="absolute inset-0 bg-gradient-to-br from-brand-gold/20 via-transparent to-brand-night/10 rounded-3xl blur-2xl" />
              <div className="relative aspect-square bg-white/5 rounded-3xl border border-white/10 flex items-center justify-center p-2">
                <div className="w-full h-full bg-gradient-to-br from-brand-night/10 via-white/5 to-brand-gold/10 rounded-2xl flex items-center justify-center">
                  <svg
                    viewBox="0 0 200 200"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-3/4 h-3/4 text-brand-gold/30"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="heroRibbon" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#e6b85c" />
                        <stop offset="50%" stopColor="#D2932D" />
                        <stop offset="100%" stopColor="#a36c17" />
                      </linearGradient>
                    </defs>
                    <rect x="50" y="50" width="100" height="100" rx="15" fill="#01255F" stroke="#D2932D" strokeWidth="2" />
                    <rect x="50" y="50" width="100" height="15" rx="15" fill="#011940" />
                    <rect x="95" y="35" width="10" height="115" rx="5" fill="url(#heroRibbon)" />
                    <rect x="50" y="105" width="100" height="12" rx="6" fill="url(#heroRibbon)" fillOpacity="0.9" />
                    <path d="M100 35C85 35 70 20 78 8C86 -4 106 14 100 35Z" fill="url(#heroRibbon)" />
                    <path d="M100 35C115 35 130 20 122 8C114 -4 94 14 100 35Z" fill="url(#heroRibbon)" />
                    <circle cx="100" cy="33" r="6" fill="#f7e2a8" stroke="#a36c17" strokeWidth="1.5" />
                  </svg>
                </div>
              </div>
              {/* Floating badges */}
              <div className="absolute -top-4 -right-4 animate-pulse-soft">
                <span className="badge badge-gold shadow-lg">Idée Cadeau</span>
              </div>
              <div className="absolute -bottom-4 -left-4 animate-pulse-soft" style={{ animationDelay: '1s' }}>
                <span className="badge badge-primary shadow-lg">Livraison Yaoundé</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators / Value Props */}
      <section aria-labelledby="trust-heading" className="hidden lg:block">
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Produits au meilleur prix',
              desc: 'Tarifs transparents en FCFA, sans surprise',
            },
            {
              icon: Gift,
              title: 'Emballage cadeau sur mesure',
              desc: '3 dimensions × 2 qualités, carte de vœux incluse',
            },
            {
              icon: Truck,
              title: 'Livraison partout au Cameroun',
              desc: 'Yaoundé & hors-ville, retrait gratuit en boutique',
            },
          ].map((item, index) => (
            <div
              key={index}
              className="card p-6 text-center hover:border-brand-gold/40 transition-all duration-300"
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-night/10 text-brand-night">
                <item.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-ink">{item.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works - Visual Steps */}
      <section aria-labelledby="guide-heading" className="space-y-8">
        <div className="section-header">
          <div className="section-header-title">
            <p className="section-header-label">Comment ça marche ?</p>
            <h2 id="guide-heading" className="section-header-heading">
              Simple, rapide et sans création de compte
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              number: '1',
              icon: ShoppingBag,
              title: 'Choisissez vos articles',
              desc: 'Parcourez le catalogue et ajoutez ce qui vous plaît au panier.',
              color: 'brand-night',
              bg: 'brand-night/10',
            },
            {
              number: '2',
              icon: ClipboardList,
              title: 'Vérifiez votre total',
              desc: 'Le récapitulatif s\'actualise en direct avec emballage et livraison.',
              color: 'brand-gold',
              bg: 'brand-gold-light',
            },
            {
              number: '3',
              icon: MessageCircle,
              title: 'Finalisez sur WhatsApp',
              desc: 'Votre récapitulatif est envoyé à l\'équipe Event Gift pour le règlement.',
              color: 'whatsapp',
              bg: 'whatsapp-light',
            },
          ].map((step, index) => (
            <article
              key={index}
              className="group relative card p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="relative mb-5">
                <span className="absolute -top-3 -left-3 h-10 w-10 rounded-full bg-surface border-2 border-current text-2xl font-black text-current/20">
                  {step.number}
                </span>
                <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${step.bg} text-${step.color}`}>
                  <step.icon className="h-7 w-7" aria-hidden="true" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-ink mb-2">{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{step.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Mobile How It Works */}
      <section aria-labelledby="guide-heading-mobile" className="lg:hidden space-y-4">
        <h2 id="guide-heading-mobile" className="section-header-heading text-center">
          Comment ça marche ?
        </h2>
        <div className="space-y-4">
          {[
            {
              number: '1',
              icon: ShoppingBag,
              title: 'Choisissez vos articles',
              desc: 'Parcourez le catalogue et ajoutez ce qui vous plaît au panier.',
              color: 'brand-night',
              bg: 'brand-night/10',
            },
            {
              number: '2',
              icon: ClipboardList,
              title: 'Vérifiez votre total',
              desc: 'Le récapitulatif s\'actualise en direct avec emballage et livraison.',
              color: 'brand-gold',
              bg: 'brand-gold-light',
            },
            {
              number: '3',
              icon: MessageCircle,
              title: 'Finalisez sur WhatsApp',
              desc: 'Votre récapitulatif est envoyé à l\'équipe Event Gift pour le règlement.',
              color: 'whatsapp',
              bg: 'whatsapp-light',
            },
          ].map((step, index) => (
            <article
              key={index}
              className="group flex items-start gap-4 card p-4 transition-all duration-300 hover:border-brand-gold/40"
            >
              <div className="relative shrink-0 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-night text-white font-black text-xl">
                {step.number}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{step.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Categories Section */}
      <section aria-labelledby="categories-heading" className="space-y-8">
        <div className="section-header">
          <div className="section-header-title">
            <p className="section-header-label">Explorer par univers</p>
            <h2 id="categories-heading" className="section-header-heading">
              Nos catégories phares
            </h2>
          </div>
          <Link
            href="/catalogue"
            className="section-header-action inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted hover:border-brand-night"
          >
            <span>Voir tout</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {categories.length === 0 ? (
          <div className="empty-state">
            <FolderKanban className="empty-state-icon" />
            <h3 className="empty-state-title">Catégories en préparation</h3>
            <p className="empty-state-description">Notre équipe prépare les rayons du catalogue.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/catalogue?categorie=${encodeURIComponent(category.slug)}`}
                className="group card card-hover p-6 text-center"
              >
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-night/10 text-brand-night">
                  {category.slug.includes('evenement') && <Gift className="h-8 w-8" />}
                  {category.slug.includes('cuisine') && <ShoppingBag className="h-8 w-8" />}
                  {category.slug.includes('electronique') && <Star className="h-8 w-8" />}
                </div>
                <h3 className="text-lg font-bold text-ink transition-colors group-hover:text-brand-night">
                  {category.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {category.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-night">
                  <span>Parcourir</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section aria-labelledby="vedettes-heading" className="space-y-8">
        <div className="section-header">
          <div className="section-header-title">
            <p className="section-header-label">Notre sélection coup de cœur</p>
            <h2 id="vedettes-heading" className="section-header-heading">
              Nos articles vedettes en stock
            </h2>
          </div>
          <Link
            href="/catalogue"
            className="section-header-action inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            <span>Tout le catalogue</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {displayedProducts.length === 0 ? (
          <div className="empty-state">
            <Gift className="empty-state-icon" />
            <h3 className="empty-state-title">Le catalogue est en cours de mise à jour</h3>
            <p className="empty-state-description">
              De nouveaux cadeaux et appareils arrivent très vite. Écrivez-nous sur WhatsApp pour
              toute demande immédiate.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* CTA WhatsApp Section */}
      <section className="rounded-3xl gradient-gold-subtle p-8 sm:p-10 lg:p-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-night">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Conseil personnalisé — {settings.storeName}
            </span>
            <h2 className="text-display-sm font-extrabold tracking-tight text-ink">
              Besoin d'un conseil pour composer votre sélection ?
            </h2>
            <p className="text-body-lg leading-relaxed text-ink-muted">
              Mariage, anniversaire, naissance, crémaillère ou fête : écrivez
              directement sur WhatsApp pour être accompagné(e) dans
              vos choix et finaliser votre commande.
            </p>
          </div>

          <a
            href={whatsappContactUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-lg gap-2 shrink-0 whatsapp-pulse"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>Discuter sur WhatsApp</span>
          </a>
        </div>
      </section>
    </main>
  );
}

// Import FolderKanban for empty state
import { FolderKanban } from 'lucide-react';