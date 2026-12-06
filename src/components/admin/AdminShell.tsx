'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Tags,
  Truck,
  X,
  type LucideIcon,
} from 'lucide-react';
import { signOutAdminAction } from '@/modules/admin/admin.actions';
import type { AdminSession } from '@/modules/admin/admin-auth';

interface AdminShellProps {
  session: AdminSession;
  storeName: string;
  storageBackend: 'supabase' | 'local';
  pendingOrdersCount?: number;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  session,
  storeName,
  storageBackend,
  pendingOrdersCount = 0,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const shortName = storeName.split('—')[0]?.trim() || 'Event Gift';

  const navGroups: { label: string; items: NavItem[] }[] = [
    {
      label: 'Pilotage',
      items: [
        { href: '/admin', label: 'Tableau de bord', icon: LayoutDashboard },
        {
          href: '/admin/commandes',
          label: 'Commandes',
          icon: ShoppingBag,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
        },
      ],
    },
    {
      label: 'Catalogue',
      items: [
        { href: '/admin/produits', label: 'Produits', icon: Package },
        { href: '/admin/categories', label: 'Catégories', icon: Tags },
      ],
    },
    {
      label: 'Logistique & boutique',
      items: [
        { href: '/admin/services', label: 'Emballage & livraison', icon: Truck },
        { href: '/admin/parametres', label: 'Identité & paiement', icon: Settings },
      ],
    },
  ];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  const activeItem = navGroups
    .flatMap((group) => group.items)
    .find((item) => isActivePath(pathname, item.href));

  const isSecondaryRoute =
    pathname.startsWith('/admin/categories') ||
    pathname.startsWith('/admin/services') ||
    pathname.startsWith('/admin/parametres');

  const isPreview = session.mode === 'local-dev-preview';

  return (
    <div className="min-h-dvh bg-surface lg:flex">
      {/* Sidebar Desktop (≥ 1024px) */}
      <aside className="admin-sidebar">
        <div className="flex flex-1 flex-col overflow-y-auto px-4 py-5">
          <Link href="/admin" className="mb-6 flex items-center gap-3 px-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1">
              <img
                src="/brand/event-gift-emblem-transparent.png"
                alt=""
                aria-hidden="true"
                className="h-8 w-8 object-contain"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold text-white">
                {shortName}
              </p>
              <p className="text-[11px] text-gold-soft">Console d&apos;administration</p>
            </div>
          </Link>

          <nav className="space-y-6" aria-label="Navigation administration">
            {navGroups.map((group) => (
              <div key={group.label}>
                <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                  {group.label}
                </p>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const active = isActivePath(pathname, item.href);
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={`admin-nav-item ${active ? 'admin-nav-item-active' : ''}`}
                          aria-current={active ? 'page' : undefined}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-gold-soft' : 'text-white/55'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.badge !== undefined && (
                            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-night-deep">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 px-4 py-4">
          <div className="mb-3 flex items-center gap-2.5 px-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold-soft">
              <Store className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{session.email}</p>
              <p className="text-[11px] text-white/50">Propriétaire</p>
            </div>
          </div>

          <form action={signOutAdminAction}>
            <button
              type="submit"
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 text-xs font-semibold text-white/80 transition-colors hover:border-white/35 hover:bg-white/5 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Se déconnecter
            </button>
          </form>
        </div>
      </aside>

      {/* Colonne principale */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar épurée sans chevauchement de badge ni double H1 */}
        <header className="admin-topbar">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-10">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold/35 bg-paper p-1 lg:hidden">
                <img
                  src="/brand/event-gift-emblem-transparent.png"
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain"
                />
              </span>
              <p className="truncate text-sm font-bold text-night sm:text-base">
                {activeItem?.label ?? 'Administration'}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-semibold text-muted"
                title={
                  storageBackend === 'supabase'
                    ? 'Base de données Supabase active'
                    : 'Stockage local de développement actif'
                }
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    storageBackend === 'supabase' ? 'bg-success' : 'bg-warning'
                  }`}
                />
                <span>{storageBackend === 'supabase' ? 'Supabase' : 'Local'}</span>
              </span>

              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline h-9 px-3 text-xs"
                aria-label="Voir la boutique publique"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Boutique</span>
              </Link>
            </div>
          </div>
        </header>

        {isPreview && (
          <div className="border-b border-warning/20 bg-warning-soft px-4 py-2 text-center text-xs font-medium text-warning">
            Mode aperçu local actif (aucun mot de passe administrateur défini).
          </div>
        )}

        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-8 lg:px-10 lg:pb-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Barre de navigation basse Mobile (< 1024px) — Ergonomie à 1 pouce */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-2 pt-1.5 pb-safe shadow-[var(--shadow-floating)] backdrop-blur-md lg:hidden"
        aria-label="Navigation rapide administration"
      >
        <div className="grid grid-cols-4 gap-1">
          {[
            { href: '/admin', label: 'Accueil', icon: LayoutDashboard },
            {
              href: '/admin/commandes',
              label: 'Commandes',
              icon: ShoppingBag,
              badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
            },
            { href: '/admin/produits', label: 'Produits', icon: Package },
          ].map((tab) => {
            const active = isActivePath(pathname, tab.href) && !moreOpen;
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition-colors ${
                  active ? 'bg-night-soft text-night' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="absolute right-3 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-night-deep">
                    {tab.badge}
                  </span>
                )}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            aria-expanded={moreOpen}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition-colors ${
              moreOpen || isSecondaryRoute
                ? 'bg-night-soft text-night'
                : 'text-muted hover:text-ink'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            <span>Plus</span>
          </button>
        </div>
      </nav>

      {/* Tiroir Mobile « Plus » en vrai fond Bleu Nuit Profond opaque (texte blanc 100% lisible) */}
      {mounted &&
        moreOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Plus d'options d'administration"
          >
            <button
              type="button"
              onClick={() => setMoreOpen(false)}
              aria-label="Fermer le menu"
              className="fixed inset-0 bg-night-deep/60 backdrop-blur-xs animate-[var(--animate-fade-in)]"
            />
            <div className="relative z-10 w-full rounded-t-3xl bg-night-deep p-5 pb-safe text-white shadow-2xl animate-[var(--animate-slide-up-sheet)]">
              <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-white/20" />
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div>
                  <p className="font-display text-xl font-semibold text-white">{shortName}</p>
                  <p className="text-xs text-white/60">{session.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
                  aria-label="Fermer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid gap-1.5 py-4">
                {[
                  { href: '/admin/categories', label: 'Catégories du catalogue', icon: Tags },
                  {
                    href: '/admin/services',
                    label: 'Emballage cadeau & zones de livraison',
                    icon: Truck,
                  },
                  {
                    href: '/admin/parametres',
                    label: 'Identité boutique & numéros Mobile Money',
                    icon: Settings,
                  },
                ].map((item) => {
                  const active = isActivePath(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className={`flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'text-white/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-gold-soft" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="border-t border-white/10 pt-3">
                <form action={signOutAdminAction}>
                  <button
                    type="submit"
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/20 text-sm font-semibold text-white hover:bg-white/10"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Se déconnecter
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
