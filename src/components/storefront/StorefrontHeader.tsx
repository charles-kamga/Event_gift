'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  ChevronDown,
} from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

export interface StorefrontHeaderProps {
  storeName: string;
  whatsappPhone: string;
  logoPath?: string | null;
}

export function StorefrontHeader({
  storeName,
  whatsappPhone,
  logoPath = null,
}: StorefrontHeaderProps) {
  const pathname = usePathname();
  const { totalItems, hydrated } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const whatsappUrl = buildWhatsAppShareUrl(
    `Bonjour ! 🎁 J'aimerais des conseils pour choisir un cadeau sur mesure.`,
    whatsappPhone
  );

  const navItems = [
    { href: '/', label: 'Accueil', isActive: pathname === '/' },
    {
      href: '/catalogue',
      label: 'Catalogue',
      isActive: pathname === '/catalogue',
    },
    {
      href: '/catalogue?evenement=1',
      label: 'Idées Cadeaux',
      isActive: pathname === '/catalogue?evenement=1',
      highlight: true,
    },
  ];

  const badgeCount = hydrated ? totalItems : 0;
  const resolvedLogo = logoPath || '/brand/event-gift-logo-transparent.png';

  // Parse brand name for styled display
  const [rawBrandTitle, rawBrandSubtitle] = storeName.split(/\s*[—–-]\s*/);
  const brandWords = (rawBrandTitle || storeName).trim().split(/\s+/);
  const brandFirstPart =
    brandWords.length > 1 ? brandWords.slice(0, -1).join(' ') : brandWords[0] ?? 'Event';
  const brandAccentPart = brandWords.length > 1 ? brandWords[brandWords.length - 1] : '';
  const brandSubtitle = (rawBrandSubtitle || 'Ton cadeau sur mesure').trim();

  return (
    <header
      className={`sticky top-0 z-sticky transition-all duration-300 ease-out ${
        scrolled ? 'header-scrolled bg-surface/95 backdrop-blur-md' : 'bg-surface/80 backdrop-blur-md'
      }`}
      role="banner"
    >
      {/* Top Bar: Brand Promise */}
      <div className="bg-brand-night px-4 py-1.5 text-center">
        <div className="mx-auto max-w-6xl flex items-center justify-center gap-2 sm:justify-between">
          <span className="text-xs font-medium text-stone-100 truncate">
            {storeName} · Yaoundé &amp; Cameroun
          </span>
          <span className="hidden items-center gap-1.5 text-brand-gold-light sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />
            Produits au meilleur prix · Emballage soigné · Livraison partout où vous êtes
          </span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:py-4">
        {/* Logo & Brand */}
        <Link
          href="/"
          className="flex min-h-[48px] min-w-0 items-center gap-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night transition-colors hover:bg-brand-night/5"
          aria-label={`${storeName} - Accueil`}
        >
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-brand-gold/35 bg-white p-1 shadow-xs">
            <img
              src={resolvedLogo}
              alt={storeName}
              className="h-10 w-10 object-contain"
              loading="eager"
            />
          </span>
          <div className="min-w-0 hidden sm:block">
            <span className="flex items-baseline gap-1 truncate text-lg font-black tracking-tight sm:text-xl">
              <span className="text-brand-night">{brandFirstPart}</span>
              {brandAccentPart && (
                <span className="text-brand-gold">{brandAccentPart}</span>
              )}
            </span>
            <span className="block truncate text-[11px] font-medium text-brand-night">
              {brandSubtitle} · FCFA
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-0.5 md:flex"
          role="navigation"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-medium transition-all duration-200 ${
                item.isActive
                  ? 'bg-brand-night text-white shadow-brand-sm'
                  : item.highlight
                    ? 'text-brand-gold-hover hover:bg-brand-gold-light'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
              }`}
              aria-current={item.isActive ? 'page' : undefined}
            >
              {item.highlight && (
                <Sparkles className="h-4 w-4 text-brand-gold" aria-hidden="true" />
              )}
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* WhatsApp Contact */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Contacter la boutique sur WhatsApp"
            className="hidden min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-night/20 bg-white px-4 text-sm font-medium text-brand-night transition-all hover:bg-brand-night/5 lg:inline-flex whatsapp-pulse"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          {/* Cart Link */}
          <Link
            href="/panier"
            aria-label={`Panier (${badgeCount} article${badgeCount > 1 ? 's' : ''})`}
            className="relative inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-night px-4 text-sm font-semibold text-white shadow-brand-sm transition-all hover:bg-brand-night-hover hover:shadow-brand-md"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Panier</span>
            <span
              className={`cart-badge ${
                badgeCount > 0 ? 'bg-brand-gold text-white' : 'bg-white/20 text-white'
              }`}
            >
              {badgeCount}
            </span>
          </Link>

          {/* Admin Access */}
          <Link
            href="/admin"
            title="Espace Administration"
            aria-label="Accès Administration"
            className="hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-muted hover:text-brand-night md:inline-flex"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="storefront-mobile-nav"
            aria-label={
              mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu de navigation'
            }
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border bg-white text-ink transition-colors hover:bg-surface-muted md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && typeof document !== 'undefined' && createPortal(
        <>
          <div
            className="mobile-drawer-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="storefront-mobile-nav"
            aria-label="Navigation mobile"
            className="mobile-drawer-panel flex flex-col"
            role="navigation"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="font-semibold text-ink">Navigation</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="icon-btn-ghost"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-[48px] items-center gap-3 rounded-xl px-4 text-base font-semibold ${
                    item.isActive
                      ? 'bg-brand-night text-white'
                      : item.highlight
                        ? 'bg-brand-gold-light text-brand-gold-hover'
                        : 'text-ink hover:bg-surface-muted'
                  }`}
                >
                  {item.highlight && (
                    <Sparkles className="h-5 w-5 text-brand-gold" aria-hidden="true" />
                  )}
                  {item.label}
                </Link>
              ))}

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 flex min-h-[48px] items-center gap-3 rounded-xl border border-brand-night/20 bg-brand-night/5 px-4 text-base font-semibold text-brand-night"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Contacter sur WhatsApp
              </a>

              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 flex min-h-[48px] items-center gap-3 rounded-xl px-4 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                Espace Administration
              </Link>
            </div>

            <div className="border-t border-border px-4 py-3">
              <p className="text-xs text-ink-muted text-center">
                {storeName} · Yaoundé, Cameroun
              </p>
            </div>
          </nav>
        </>,
        document.body
      )}
    </header>
  );
}