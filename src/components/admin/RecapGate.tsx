'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MessageCircle,
  Package,
  XCircle,
} from 'lucide-react';
import { unlockRecapOrderAction } from '@/app/(storefront)/suivi/[token]/actions';
import { ReceiptPdfGenerator } from '@/components/admin/ReceiptPdfGenerator';
import { PriceDisplay } from '@/components/storefront/PriceDisplay';
import {
  isOrderPaidOrFulfilling,
  ORDER_STATUS_META,
  type OrderStatus,
} from '@/shared/domain/order-state';
import {
  findPackagingMotifByLabel,
  ITEM_PACKAGING_SIZE_LABELS,
} from '@/shared/domain/packaging-motifs';
import type { PublicOrderDTO } from '@/shared/types/commerce';
import { buildOrderWhatsAppMessage, buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface RecapGateProps {
  token: string;
  storeName: string;
}

const STEPS: { label: string; activeWhen: (status: OrderStatus) => boolean }[] = [
  {
    label: 'Demande reçue',
    activeWhen: (s) => s !== 'CANCELLED' && s !== 'PAYMENT_FAILED',
  },
  {
    label: 'Règlement validé',
    activeWhen: (s) => isOrderPaidOrFulfilling(s),
  },
  {
    label: 'Préparation & emballage',
    activeWhen: (s) =>
      ['IN_PREPARATION', 'GIFT_WRAPPED', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED'].includes(s),
  },
  {
    label: 'Remise / Livraison',
    activeWhen: (s) => s === 'SHIPPED' || s === 'DELIVERED',
  },
];

export function RecapGate({ token, storeName }: RecapGateProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [unlocked, setUnlocked] = useState<{
    order: PublicOrderDTO;
    whatsappPhone: string;
    adminPassword: string;
  } | null>(null);

  const shortName = storeName.split('—')[0]?.trim() || 'Event Gift';

  async function handleUnlock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsChecking(true);

    try {
      const result = await unlockRecapOrderAction(token, password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setUnlocked({
        order: result.order,
        whatsappPhone: result.whatsappPhone,
        adminPassword: password,
      });
    } catch {
      setError('Impossible de vérifier le mot de passe. Réessayez.');
    } finally {
      setIsChecking(false);
    }
  }

  if (!unlocked) {
    return (
      <div className="container-page flex min-h-[70dvh] items-center justify-center py-10">
        <div className="w-full max-w-md">
          <div className="card-elevated overflow-hidden">
            <div className="flex items-center justify-center gap-2 bg-night-deep px-5 py-3 text-white">
              <Lock className="h-3.5 w-3.5 text-gold-soft" aria-hidden="true" />
              <p className="text-xs font-semibold">
                Récapitulatif protégé · {shortName}
              </p>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4 p-6 sm:p-7">
              <p className="text-xs leading-relaxed text-muted">
                Saisissez le mot de passe administrateur pour consulter ce récapitulatif de
                commande et générer le reçu PDF.
              </p>

              {error && (
                <div role="alert" className="alert alert-error text-xs">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="recap-admin-password" className="label">
                  Mot de passe administrateur
                </label>
                <div className="relative">
                  <input
                    id="recap-admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="off"
                    required
                    autoFocus
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Mot de passe"
                    className="field pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                    }
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-night"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={isChecking} className="btn btn-primary btn-md w-full">
                {isChecking ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                )}
                {isChecking ? 'Vérification...' : 'Ouvrir le récapitulatif'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const { order, whatsappPhone, adminPassword } = unlocked;
  const status = ORDER_STATUS_META[order.status];
  const trackingUrl =
    typeof window !== 'undefined' ? window.location.href : `/suivi/${token}`;
  const whatsappUrl = buildWhatsAppShareUrl(
    buildOrderWhatsAppMessage({
      orderNumber: order.orderNumber,
      totalXaf: order.totalXaf,
      trackingUrl,
    }),
    whatsappPhone
  );
  const isPaid = isOrderPaidOrFulfilling(order.status);
  const isClosed = order.status === 'CANCELLED' || order.status === 'PAYMENT_FAILED';

  return (
    <div className="container-page py-8 sm:py-12">
      <Link
        href="/"
        className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted hover:text-night sm:text-sm"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour à la boutique
      </Link>

      <div className="mt-4 grid gap-6 lg:mt-6 lg:grid-cols-[1fr_360px] lg:gap-8">
        <div className="space-y-5">
          <div className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted">Récapitulatif de commande</p>
                <h1 className="mt-0.5 font-display text-3xl font-semibold text-night sm:text-4xl">
                  {order.orderNumber}
                </h1>
              </div>

              <span
                className={`badge ${
                  isPaid
                    ? 'badge-success'
                    : isClosed
                      ? 'badge-error'
                      : 'badge-warning'
                }`}
              >
                {isPaid ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isClosed ? (
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {status.label}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-muted">{status.description}</p>

            {!isClosed && (
              <ol className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {STEPS.map((step, index) => {
                  const done = step.activeWhen(order.status);
                  return (
                    <li
                      key={step.label}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                        done
                          ? 'border-night/25 bg-night-soft text-night'
                          : 'border-line bg-surface text-muted'
                      }`}
                    >
                      <span className="block text-[10px] opacity-70">Étape {index + 1}</span>
                      <span className="mt-0.5 block">{step.label}</span>
                    </li>
                  );
                })}
              </ol>
            )}

            <p className="mt-4 text-xs text-muted">
              Enregistrée le{' '}
              {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="card p-5 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-ink">Pièces commandées</h2>
            <ul className="mt-4 divide-y divide-line">
              {order.items.map((item) => {
                const motif = findPackagingMotifByLabel(item.packagingMotifSnapshot);
                const hasPackaging = item.packagingSizeSnapshot !== 'NONE';
                return (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-3.5">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-warm text-night">
                        <Package className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {item.productNameSnapshot}
                        </p>
                        <p className="text-xs text-muted">Quantité : {item.quantity}</p>
                        {hasPackaging ? (
                          <div className="mt-1.5 inline-flex items-center gap-2 rounded-lg border border-line bg-surface-warm px-2 py-1 text-xs">
                            {motif && (
                              <img
                                src={motif.imagePath}
                                alt={motif.label}
                                className="h-5 w-5 rounded object-cover"
                              />
                            )}
                            <span className="font-medium text-ink">
                              Emballage : {ITEM_PACKAGING_SIZE_LABELS[item.packagingSizeSnapshot]}
                              {item.packagingMotifSnapshot
                                ? ` — ${item.packagingMotifSnapshot}`
                                : ''}
                            </span>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-muted">Sans emballage cadeau</p>
                        )}
                      </div>
                    </div>
                    <PriceDisplay amountXaf={item.lineTotalXaf} size="sm" />
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-sm font-semibold text-ink">Total articles</span>
              <PriceDisplay amountXaf={order.totalXaf} size="lg" />
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Informations</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-muted">Client</dt>
                <dd className="mt-0.5 font-semibold text-ink">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Livraison</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {order.deliveryZoneNameSnapshot}
                </dd>
              </div>
              {order.customerPhone && (
                <div>
                  <dt className="text-xs font-medium text-muted">Téléphone</dt>
                  <dd className="mt-0.5 font-medium text-ink">{order.customerPhone}</dd>
                </div>
              )}
              {order.giftMessage && (
                <div>
                  <dt className="text-xs font-medium text-muted">Précisions transmises</dt>
                  <dd className="mt-0.5 text-ink">{order.giftMessage}</dd>
                </div>
              )}
            </dl>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-lg w-full"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            Échanger sur WhatsApp
          </a>

          <ReceiptPdfGenerator
            token={token}
            orderNumber={order.orderNumber}
            items={order.items}
            subtotalXaf={order.subtotalXaf}
            deliveryLabel={order.deliveryZoneNameSnapshot}
            initialDeliveryFeeXaf={order.deliveryFeeXaf}
            adminPassword={adminPassword}
          />
        </aside>
      </div>
    </div>
  );
}
