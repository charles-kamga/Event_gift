'use client';

import { useEffect, useState } from 'react';
import {
  Banknote,
  ClipboardList,
  Database,
  Gift,
  Package,
  Receipt,
  Store,
  LayoutDashboard,
  Box,
  Truck,
  Settings,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AdminDashboardData } from '@/modules/admin/admin.service';
import { formatXAF } from '@/shared/domain/money-xaf';
import { OrdersFulfillmentBoard } from './OrdersFulfillmentBoard';
import { ProductsManager } from './ProductsManager';
import { ServicesPricingManager } from './ServicesPricingManager';
import { StoreSettingsForm } from './StoreSettingsForm';

type AdminTabKey = 'commandes' | 'produits' | 'services' | 'boutique';

interface AdminDashboardClientProps {
  data: AdminDashboardData;
}

const VALID_TABS: readonly AdminTabKey[] = ['commandes', 'produits', 'services', 'boutique'];

function readTabFromHash(): AdminTabKey {
  if (typeof window === 'undefined') return 'commandes';
  const raw = window.location.hash.replace(/^#/, '') as AdminTabKey;
  return VALID_TABS.includes(raw) ? raw : 'commandes';
}

export function AdminDashboardClient({ data }: AdminDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('commandes');

  useEffect(() => {
    setActiveTab(readTabFromHash());
    const onHashChange = () => {
      setActiveTab(readTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function selectTab(tab: AdminTabKey) {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${tab}`);
    }
  }

  const { kpis } = data;

  const tabs = [
    {
      key: 'commandes' as AdminTabKey,
      label: 'Commandes & Reçus',
      badge: kpis.awaitingVerificationCount > 0
        ? kpis.awaitingVerificationCount
        : kpis.ordersToPrepareCount,
      icon: ClipboardList,
      iconActive: LayoutDashboard,
      color: 'brand-night',
    },
    {
      key: 'produits' as AdminTabKey,
      label: 'Produits',
      badge: null,
      icon: Package,
      iconActive: Box,
      color: 'brand-gold',
    },
    {
      key: 'services' as AdminTabKey,
      label: 'Emballage & Livraison',
      badge: null,
      icon: Gift,
      iconActive: Truck,
      color: 'whatsapp',
    },
    {
      key: 'boutique' as AdminTabKey,
      label: 'Identité de la boutique',
      badge: null,
      icon: Store,
      iconActive: Settings,
      color: 'brand-night',
    },
  ] as const;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Dashboard Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-display-sm font-extrabold tracking-tight text-ink">
            Tableau de bord
          </h1>
          <p className="text-body text-ink-muted">
            Suivi des commandes WhatsApp et gestion du catalogue —{' '}
            <span className="font-medium">{data.storeSettings.storeName}</span>
          </p>
        </div>

        <span className="badge badge-primary shrink-0">
          <Database className="h-3 w-3" aria-hidden="true" />
          Source : {data.storageBackend === 'supabase' ? 'Supabase PostgreSQL' : 'Dépôt local dev'}
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`card p-5 ${kpis.awaitingVerificationCount > 0 ? 'border-warning-border bg-warning-bg' : ''}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                En attente WhatsApp
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {kpis.ordersToPrepareCount} à préparer
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning-bg text-warning">
              <Receipt className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-ink">
            {kpis.awaitingVerificationCount}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Chiffre d'affaires encaissé
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                Sur {kpis.paidOrdersCount} commande(s) acquittée(s)
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success-bg text-success">
              <Banknote className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-brand-night">
            {formatXAF(kpis.collectedRevenueXaf)}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Produits actifs
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {kpis.totalProductsCount} au total
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-night/10 text-brand-night">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-ink">
            {kpis.activeProductsCount}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Cadeaux à emballer
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                Commandes avec emballage
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gold-light text-brand-gold">
              <Gift className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-ink">
            {kpis.giftOrdersPendingCount}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Sections du back-office"
        className="tabs-list"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const IconActive = tab.iconActive;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(tab.key)}
              className={`tab-trigger ${isActive ? 'tab-trigger-active' : 'tab-trigger-inactive'}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors">
                {isActive ? (
                  <IconActive className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <Icon className="h-4.5 w-4.5 text-brand-night/50" aria-hidden="true" />
                )}
              </span>
              <span>{tab.label}</span>
              {tab.badge !== null && tab.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? 'bg-brand-gold text-white'
                      : 'bg-brand-night/10 text-brand-night'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="animate-slide-up">
        {activeTab === 'commandes' && (
          <OrdersFulfillmentBoard initialOrders={data.orders} />
        )}
        {activeTab === 'produits' && (
          <ProductsManager
            initialProducts={data.products}
            categories={data.categories}
          />
        )}
        {activeTab === 'services' && (
          <ServicesPricingManager
            initialPackagingOptions={data.packagingOptions}
            initialDeliveryZones={data.deliveryZones}
          />
        )}
        {activeTab === 'boutique' && (
          <StoreSettingsForm initialSettings={data.storeSettings} />
        )}
      </div>
    </div>
  );
}