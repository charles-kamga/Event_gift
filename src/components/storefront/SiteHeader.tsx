'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu, MessageCircle, Search, ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface SiteHeaderProps {
  storeName: string;
  whatsappPhone: string;
  logoPath?: string | null;
}

const NAV_ITEMS = [
  { href: '/', label: 'Accueil', match: (p: string) => p === '/' },
  { href: '/catalogue', label: 'Catalogue', match: (p: string) => p.startsWith('/catalogue') },
  { href: '/panier', label: 'Mon panier', match: (p: string) => p === '/panier' },
];

export function SiteHeader({ storeName, whatsappPhone }: SiteHeaderProps) {
  const pathname = usePathname();
  const { totalItems, hydrated, lastAddedAt, openDrawer } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pulseBadge, setPulseBadge] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!lastAddedAt) return;
    setPulseBadge(true);
    const timer = window.setTimeout(() => setPulseBadge(false), 320);
    return () => window.clearTimeout(timer);
  }, [lastAddedAt]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const shortBrandName = storeName.split('—')[0]?.trim() || 'ELECTROLUX';
  const whatsappUrl = buildWhatsAppShareUrl(
    `Bonjour ${shortBrandName} ! Je souhaite être conseillé(e) pour un cadeau.`,
    whatsappPhone
  );
  const badgeCount = hydrated ? totalItems : 0;

  function handleCartClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0 ||
      pathname === '/panier'
    ) {
      return;
    }
    event.preventDefault();
    openDrawer();
  }

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
          scrolled
            ? 'border-line bg-surface/95 backdrop-blur-md'
            : 'border-line/60 bg-surface'
        }`}
      >
        <div className="container-page flex h-16 items-center justify-between gap-3 sm:h-18">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5"
            aria-label={`${shortBrandName} — Accueil`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/35 bg-paper p-1 shadow-2xs">
              <img
                src="/brand/electrolux-emblem-transparent.png"
                alt=""
                aria-hidden="true"
                className="h-8 w-8 object-contain"
              />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-xl font-semibold leading-none text-night sm:text-2xl">
                {shortBrandName}
              </span>
              <span className="hidden truncate text-[11px] font-medium text-muted sm:block">
                Ton cadeau sur mesure · Yaoundé
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`nav-link ${active ? 'nav-link-active' : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link href="/catalogue?evenement=1" className="nav-link">
              Idées cadeaux
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/catalogue"
              className="btn btn-ghost h-11 w-11 px-0 text-ink md:hidden"
              aria-label="Rechercher dans le catalogue"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </Link>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-md hidden lg:inline-flex"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Conseil WhatsApp
            </a>

            <Link
              href="/panier"
              onClick={handleCartClick}
              className={`btn btn-primary relative h-11 px-3.5 sm:px-4 ${
                pulseBadge ? 'confirm-pulse' : ''
              }`}
              aria-label={`Ouvrir le panier (${badgeCount} article${badgeCount > 1 ? 's' : ''})`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Panier</span>
              {badgeCount > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-night-deep">
                  {badgeCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="btn btn-outline h-11 w-11 px-0 md:hidden"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {mounted &&
        menuOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu principal"
          >
            <button
              type="button"
              className="fixed inset-0 bg-night-deep/55 backdrop-blur-xs animate-[var(--animate-fade-in)]"
              onClick={() => setMenuOpen(false)}
              aria-label="Fermer le menu"
            />
            <nav
              className="fixed right-0 top-0 z-10 flex h-full w-[86%] max-w-xs flex-col bg-paper p-5 shadow-2xl animate-[var(--animate-slide-in-right)]"
              role="navigation"
            >
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/brand/electrolux-emblem-transparent.png"
                    alt=""
                    aria-hidden="true"
                    className="h-7 w-7 object-contain"
                  />
                  <span className="font-display text-xl font-semibold text-night">
                    {shortBrandName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="btn btn-ghost h-11 w-11 px-0"
                  aria-label="Fermer le menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-1 overflow-y-auto py-4">
                {[
                  { href: '/', label: 'Accueil' },
                  { href: '/catalogue', label: 'Tout le catalogue' },
                  { href: '/catalogue?evenement=1', label: 'Idées cadeaux d’événements' },
                  {
                    href: '/panier',
                    label: badgeCount > 0 ? `Mon panier (${badgeCount})` : 'Mon panier',
                  },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`flex min-h-12 items-center rounded-xl px-4 text-base font-medium transition-colors ${
                      pathname === item.href
                        ? 'bg-night text-white font-semibold'
                        : 'text-ink hover:bg-surface-warm'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}

                <div className="mt-4 border-t border-line pt-4">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                    className="btn btn-whatsapp btn-lg w-full"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    Discuter sur WhatsApp
                  </a>
                </div>
              </div>

              <p className="border-t border-line pt-3 text-xs text-muted pb-safe">
                Yaoundé, Cameroun · Commande &amp; suivi via WhatsApp
              </p>
            </nav>
          </div>,
          document.body
        )}
    </>
  );
}
