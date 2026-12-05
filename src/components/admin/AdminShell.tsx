'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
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
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Pilotage',
    items: [
      { href: '/admin', label: 'Tableau de bord', icon: LayoutDashboard },
      { href: '/admin/commandes', label: 'Commandes', icon: ShoppingBag },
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
    label: 'Logistique',
    items: [
      { href: '/admin/services', label: 'Emballage & livraison', icon: Truck },
      { href: '/admin/parametres', label: 'Identité & paiement', icon: Settings },
    ],
  },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  session,
  storeName,
  storageBackend,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const activeLabel =
    NAV_GROUPS.flatMap((group) => group.items).find((item) =>
      isActivePath(pathname, item.href)
    )?.label ?? 'Administration';

  const isPreview = session.mode === 'local-dev-preview';

  return (
    <div className="min-h-screen bg-surface lg:flex">
      {/* Sidebar desktop */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-night-deep/40 bg-night text-white lg:flex">
        <SidebarContent storeName={storeName} pathname={pathname} />
        <SidebarFooter session={session} />
      </aside>

      {/* Drawer mobile — portail sur <body> pour rester indépendant du header sticky */}
      {mounted &&
        open &&
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu administrateur">
            <button
              type="button"
              aria-label="Fermer le menu"
              className="absolute inset-0 bg-night/50 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <aside className="absolute left-0 top-0 flex h-full w-[85%] max-w-xs flex-col bg-night text-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <span className="font-serif text-lg font-semibold">{storeName}</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                  aria-label="Fermer le menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <SidebarContent storeName={storeName} pathname={pathname} compact />
              <SidebarFooter session={session} />
            </aside>
          </div>,
          document.body
        )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-10">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-night lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
                Administration
              </p>
              <h1 className="truncate font-serif text-lg font-semibold text-night">
                {activeLabel}
              </h1>
            </div>

            <span
              className={`badge hidden sm:inline-flex ${
                storageBackend === 'supabase'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
              title="Source de données active"
            >
              {storageBackend === 'supabase' ? 'Supabase connecté' : 'Mode local'}
            </span>

            <Link
              href="/"
              className="btn btn-outline btn-sm"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Voir la boutique</span>
            </Link>
          </div>
        </header>

        {isPreview && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800 sm:px-6 lg:px-10">
            Aperçu local : Supabase Auth n&apos;est pas actif sur cet environnement.
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}

function SidebarContent({
  storeName,
  pathname,
  compact = false,
}: {
  storeName: string;
  pathname: string;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-4 py-5">
      {!compact && (
        <div className="mb-6 flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 p-1">
            <img
              src="/brand/event-gift-emblem-transparent.png"
              alt={storeName}
              className="h-8 w-8 object-contain"
            />
          </span>
          <div className="min-w-0">
            <p className="truncate font-serif text-base font-semibold">{storeName}</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/50">
              Back-office
            </p>
          </div>
        </div>
      )}

      <nav className="space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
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
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-white/10 text-white'
                          : 'text-white/65 hover:bg-white/5 hover:text-white'
                      }`}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon
                        className={`h-4 w-4 ${active ? 'text-gold' : 'text-white/45'}`}
                        aria-hidden="true"
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {active && <ChevronRight className="h-3.5 w-3.5 text-gold" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto pt-6">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Event Gift
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/55">
            Console réservée au compte administrateur de la boutique.
          </p>
        </div>
      </div>
    </div>
  );
}

function SidebarFooter({ session }: { session: AdminSession }) {
  return (
    <div className="border-t border-white/10 px-4 py-4">
      <div className="mb-3 flex items-center gap-3 px-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/15 text-gold">
          <Store className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-white">{session.email}</p>
          <p className="text-[10px] uppercase tracking-wider text-white/40">
            Propriétaire
          </p>
        </div>
      </div>
      <form action={signOutAdminAction}>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/75 transition-colors hover:border-white/30 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Se déconnecter
        </button>
      </form>
    </div>
  );
}
