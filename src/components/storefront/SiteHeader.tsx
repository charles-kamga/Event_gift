'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface SiteHeaderProps {
  storeName: string;
  whatsappPhone: string;
  logoPath?: string | null;
}

const NAV_ITEMS = [
  { href: '/', label: 'Accueil' },
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/catalogue?evenement=1', label: 'Idées cadeaux' },
];

export function SiteHeader({ storeName, whatsappPhone, logoPath }: SiteHeaderProps) {
  const { totalItems, hydrated } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Le tiroir est rendu dans un portail sur <body> : il ne peut donc pas être
  // contraint par le containing block créé par le backdrop-filter du header.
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

  const whatsappUrl = buildWhatsAppShareUrl(
    'Bonjour ! Je souhaite être conseillé(e) pour un cadeau sur mesure.',
    whatsappPhone
  );
  const logo = logoPath || '/brand/event-gift-logo-transparent.png';
  const badgeCount = hydrated ? totalItems : 0;

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          scrolled ? 'border-line bg-surface/95 shadow-sm backdrop-blur-md' : 'border-transparent bg-surface'
        }`}
      >
        <div className="container-page flex h-20 items-center justify-between gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={`${storeName} — Accueil`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-white p-1">
              <img src={logo} alt={storeName} className="h-9 w-9 object-contain" />
            </span>
            <span className="hidden min-w-0 sm:block">
              <span className="block truncate font-serif text-lg font-semibold leading-tight text-night">
                {storeName}
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                Ton cadeau sur mesure
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-night/5 hover:text-night"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline hidden h-11 px-4 lg:inline-flex"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp
            </a>

            <Link
              href="/panier"
              className="btn btn-primary relative h-11 px-4"
              aria-label={`Panier (${badgeCount} article${badgeCount > 1 ? 's' : ''})`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Panier</span>
              {badgeCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-night">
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
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button
              type="button"
              className="absolute inset-0 bg-night/40 backdrop-blur-sm"
              onClick={() => setMenuOpen(false)}
              aria-label="Fermer le menu"
            />
            <nav className="absolute right-0 top-0 flex h-full w-[82%] max-w-sm flex-col bg-paper p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <span className="font-serif text-lg font-semibold text-night">Menu</span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="btn btn-ghost h-10 w-10 px-0"
                  aria-label="Fermer le menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex flex-1 flex-col gap-1 overflow-y-auto pt-4">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-4 py-3 text-base font-medium text-ink hover:bg-night/5"
                  >
                    {item.label}
                  </Link>
                ))}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="mt-2 flex items-center gap-3 rounded-xl bg-gold-pale px-4 py-3 text-base font-semibold text-night"
                >
                  <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
                  Contacter sur WhatsApp
                </a>
              </div>
              <p className="border-t border-line pt-4 text-xs text-muted">
                {storeName} · Yaoundé, Cameroun
              </p>
            </nav>
          </div>,
          document.body
        )}
    </>
  );
}
