'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  ClipboardList,
  ExternalLink,
  Gift,
  Info,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Store,
  X,
  ChevronRight,
  Settings,
  BarChart2,
  LayoutDashboard,
} from 'lucide-react';
import { signOutAdminAction } from '@/modules/admin/admin.actions';
import type { AdminSession } from '@/modules/admin/admin-auth';

interface AdminNavShellProps {
  session: AdminSession | null;
  storeName: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/admin#commandes', label: 'Commandes & Reçus', icon: ClipboardList, iconActive: LayoutDashboard },
  { href: '/admin#produits', label: 'Catalogue Produits', icon: Package, iconActive: Package },
  { href: '/admin#services', label: 'Emballage & Livraison', icon: Gift, iconActive: Gift },
  { href: '/admin#boutique', label: 'Identité & Comptes MoMo', icon: Store, iconActive: Settings },
] as const;

export function AdminNavShell({ session, storeName, children }: AdminNavShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!session || pathname === '/admin/login') {
    return <>{children}</>;
  }

  const isLocalPreview = session.mode === 'local-dev-preview';

  // Get current hash for active tab
  const getCurrentTab = () => {
    if (typeof window === 'undefined') return 'commandes';
    const raw = window.location.hash.replace(/^#/, '');
    return ['commandes', 'produits', 'services', 'boutique'].includes(raw) ? raw : 'commandes';
  };

  const currentTab = getCurrentTab();

  return (
    <div className="min-h-screen bg-surface text-ink lg:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-white">
        {/* Sidebar Header */}
        <div className="border-b border-border bg-brand-night px-5 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-xs">
              <img
                src="/brand/event-gift-emblem-transparent.png"
                alt={storeName}
                className="h-10 w-10 object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-gold">
                Back-Office Event Gift
              </p>
              <p className="truncate text-sm font-bold text-white">{storeName}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Navigation administration" className="flex-1 space-y-1 p-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const IconActive = item.iconActive;
            const isActive = currentTab === item.href.split('#')[1];
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.history.replaceState(null, '', item.href);
                  }
                }}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-night text-white shadow-brand-sm'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-brand-night'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors">
                  {isActive ? (
                    <IconActive className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Icon className="h-5 w-5 text-brand-night/50" aria-hidden="true" />
                  )}
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="space-y-3 border-t border-border p-4">
          <div className="rounded-xl bg-surface p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Compte connecté ({session.role})
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-ink">
              {session.email}
            </p>
          </div>

          <Link
            href="/"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-muted transition-colors hover:border-brand-night hover:text-brand-night hover:bg-brand-night/5"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Retour à la vitrine
          </Link>

          <form action={signOutAdminAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-error-border bg-error-bg px-3.5 py-2.5 text-sm font-semibold text-error transition-colors hover:bg-error-bg/80"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Déconnexion
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-sticky border-b border-border bg-brand-night text-white lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-brand-gold" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                  Back-Office Event Gift
                </p>
                <p className="truncate text-sm font-bold">{storeName}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Ouvrir le menu d'administration"
              className="icon-btn-ghost text-white/90 hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="space-y-1 border-t border-white/15 bg-brand-night/95 px-4 py-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.href.split('#')[1];
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'text-white/90 hover:bg-white/10'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? 'text-brand-gold' : 'text-brand-gold/70'}`} aria-hidden="true" />
                    {item.label}
                  </a>
                );
              })}

              <div className="mt-2 flex items-center gap-2 border-t border-white/15 pt-3">
                <Link
                  href="/"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Vitrine
                </Link>
                <form action={signOutAdminAction} className="flex-1">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-error px-3 py-2 text-xs font-semibold text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Déconnexion
                  </button>
                </form>
              </div>
            </div>
          )}
        </header>

        {/* Local Preview Banner */}
        {isLocalPreview && (
          <div className="border-b border-brand-gold/50 bg-brand-gold-light px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-6xl items-start gap-2.5 text-xs text-brand-gold-hover">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
              <p>
                <strong>Mode Aperçu Développement Local</strong> ({session.email}) : Supabase
                Auth n'est pas encore configuré dans <code className="font-mono">.env.local</code>.
                En production, l'accès est strictement verrouillé par Supabase Auth (
                <code className="font-mono">app_metadata.role = 'owner'</code>).
              </p>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}