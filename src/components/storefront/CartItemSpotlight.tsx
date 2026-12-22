'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  Minus,
  Package,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  PRODUCT_SIZE_TIER_LABELS,
} from '@/shared/domain/packaging-matrix';
import {
  getPackagingMotifByCode,
  PACKAGING_MOTIFS,
  type ItemPackagingSizeChoice,
  type PackagingMotifCode,
} from '@/shared/domain/packaging-motifs';
import type { CartItem } from '@/shared/types/commerce';
import { ItemPackagingPicker } from './ItemPackagingPicker';
import { PriceDisplay } from './PriceDisplay';

export interface CartItemSpotlightProps {
  items: readonly CartItem[];
  variant?: 'drawer' | 'page';
  onUpdateQuantity: (productId: string, nextQuantity: number) => void;
  onUpdatePackaging: (
    productId: string,
    packagingSize: ItemPackagingSizeChoice,
    packagingMotifCode: PackagingMotifCode | null
  ) => void;
  onRemoveItem: (productId: string) => void;
  onNavigateProduct?: () => void;
}

export function CartItemSpotlight({
  items,
  variant = 'page',
  onUpdateQuantity,
  onUpdatePackaging,
  onRemoveItem,
  onNavigateProduct,
}: CartItemSpotlightProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const prevLengthRef = useRef(items.length);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    const prevLength = prevLengthRef.current;
    if (items.length > prevLength && prevLength > 0) {
      // Focalise automatiquement le nouvel article qui vient d'être ajouté
      setActiveIndex(items.length - 1);
    } else if (activeIndex >= items.length && items.length > 0) {
      setActiveIndex(items.length - 1);
    }
    prevLengthRef.current = items.length;
  }, [items.length, activeIndex]);

  if (items.length === 0) {
    return null;
  }

  const safeIndex = Math.min(Math.max(0, activeIndex), items.length - 1);
  const currentItem = items[safeIndex] ?? items[0];

  if (!currentItem) {
    return null;
  }

  const packagingSize: ItemPackagingSizeChoice = currentItem.packagingSize ?? 'NONE';
  const hasPackaging = packagingSize !== 'NONE';
  const activeMotif = hasPackaging
    ? getPackagingMotifByCode(currentItem.packagingMotifCode) ?? PACKAGING_MOTIFS[0]!
    : null;
  const hasMultipleItems = items.length > 1;
  const canGoPrev = safeIndex > 0;
  const canGoNext = safeIndex < items.length - 1;

  function goPrev() {
    if (canGoPrev) {
      setActiveIndex(safeIndex - 1);
    }
  }

  function goNext() {
    if (canGoNext) {
      setActiveIndex(safeIndex + 1);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!hasMultipleItems) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    }
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (!hasMultipleItems) return;
    const touch = event.changedTouches[0];
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (!touch || startX === null || startY === null) return;
    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;

    // Déclenche le passage d'un article à l'autre uniquement sur un geste horizontal franc
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
      if (deltaX < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  }

  const stageAspectClass =
    variant === 'drawer'
      ? 'aspect-[16/11]'
      : 'aspect-[4/3] sm:aspect-[16/10]';

  const stagePaddingClass =
    variant === 'drawer'
      ? 'px-6 pt-12 pb-5 sm:px-8'
      : 'px-7 pt-14 pb-7 sm:px-12 sm:pt-16 sm:pb-9';

  return (
    <div
      className="space-y-3"
      onKeyDown={handleKeyDown}
      aria-roledescription={hasMultipleItems ? 'carrousel d’articles du panier' : undefined}
    >
      {/* Barre de navigation 1 / N lorsque le panier contient plusieurs articles */}
      {hasMultipleItems && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-paper px-2.5 py-2 shadow-2xs">
          <button
            type="button"
            onClick={goPrev}
            disabled={!canGoPrev}
            aria-label="Article précédent dans le panier"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-night transition-colors hover:border-night/40 hover:bg-night-soft disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 px-1">
            <span
              aria-live="polite"
              className="text-xs font-bold tracking-wide text-night tabular-nums"
            >
              Article {safeIndex + 1} sur {items.length}
            </span>

            {/* Sélecteur rapide par miniatures d'articles */}
            <div
              className="flex max-w-full items-center gap-1.5 overflow-x-auto py-0.5"
              role="tablist"
              aria-label="Articles sélectionnés"
            >
              {items.map((entry, idx) => {
                const isCurrent = idx === safeIndex;
                const entryWrapped = (entry.packagingSize ?? 'NONE') !== 'NONE';
                return (
                  <button
                    key={entry.productId}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`${entry.name} (${idx + 1} sur ${items.length})${entryWrapped ? ', avec emballage' : ''}`}
                    title={entry.name}
                    onClick={() => setActiveIndex(idx)}
                    className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                      isCurrent
                        ? 'scale-105 border-gold ring-2 ring-gold/30'
                        : 'border-line opacity-70 hover:border-night/40 hover:opacity-100'
                    }`}
                  >
                    {entry.imagePath ? (
                      <img
                        src={entry.imagePath}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-surface-warm text-night/40">
                        <Package className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                    {entryWrapped && (
                      <span
                        className="absolute right-0.5 bottom-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-gold text-white shadow-xs"
                        aria-hidden="true"
                      >
                        <Gift className="h-2 w-2" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={!canGoNext}
            aria-label="Article suivant dans le panier"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-night transition-colors hover:border-night/40 hover:bg-night-soft disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Carte Focus : Écrin Visuel Principal + Contrôles de l'article */}
      <article
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="card overflow-hidden p-0 transition-shadow duration-200"
      >
        {/* SCÈNE PRINCIPALE : Image de l'article flottant sur l'arrière-plan du motif d'emballage */}
        <div
          className={`relative w-full overflow-hidden border-b border-line transition-colors duration-300 ${stageAspectClass} ${
            hasPackaging
              ? 'bg-night-deep ring-2 ring-inset ring-gold/65'
              : 'bg-gradient-to-br from-surface-warm via-surface to-surface-warm'
          }`}
        >
          {/* Calques des textures de papier cadeau (préchargés pour transition instantanée sans flash) */}
          {PACKAGING_MOTIFS.map((motif) => {
            const isVisible = hasPackaging && activeMotif?.code === motif.code;
            return (
              <img
                key={motif.code}
                src={motif.imagePath}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-all duration-300 ease-out ${
                  isVisible ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'
                }`}
              />
            );
          })}

          {/* Voile lumineux radial subtil pour détacher l'article sur tous les motifs (clairs ou foncés) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
              hasPackaging
                ? 'bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.22)_0%,rgba(1,24,61,0.18)_100%)] opacity-100'
                : 'opacity-0'
            }`}
          />

          {/* Barre supérieure flottante : Indicateur de motif actif + Bouton supprimer */}
          <div className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
            {hasPackaging && activeMotif ? (
              <span
                key={activeMotif.code}
                className="inline-flex max-w-[78%] items-center gap-1.5 rounded-full border border-gold/50 bg-night/88 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-xs animate-[var(--animate-fade-in)]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold-soft" aria-hidden="true" />
                <span className="truncate">Papier : {activeMotif.label}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/90 px-3 py-1.5 text-xs font-medium text-muted shadow-2xs backdrop-blur-xs">
                <Package className="h-3.5 w-3.5 shrink-0 text-night/60" aria-hidden="true" />
                <span>Sans emballage cadeau</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => onRemoveItem(currentItem.productId)}
              aria-label={`Retirer ${currentItem.name} du panier`}
              title="Retirer cet article"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line/80 bg-paper/92 text-muted shadow-sm backdrop-blur-xs transition-colors hover:border-error/30 hover:bg-error-soft hover:text-error"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Image principale de l'article flottant au centre de l'écrin */}
          <Link
            key={currentItem.productId}
            href={`/produit/${currentItem.slug}`}
            onClick={onNavigateProduct}
            aria-label={`Voir la fiche de ${currentItem.name}`}
            className={`relative z-10 flex h-full w-full items-center justify-center animate-[var(--animate-fade-in)] ${stagePaddingClass}`}
          >
            {currentItem.imagePath ? (
              <img
                src={currentItem.imagePath}
                alt={currentItem.name}
                className="max-h-full max-w-full rounded-2xl object-contain transition-transform duration-300 hover:scale-[1.02] drop-shadow-[0_18px_30px_rgba(1,24,61,0.36)] drop-shadow-[0_2px_6px_rgba(255,255,255,0.45)]"
              />
            ) : (
              <div className="flex h-36 w-36 items-center justify-center rounded-2xl border border-line bg-paper/90 text-night/30 shadow-md backdrop-blur-xs">
                <Package className="h-12 w-12" aria-hidden="true" />
              </div>
            )}
          </Link>
        </div>

        {/* DÉTAILS, QUANTITÉ & CHOIX INTERACTIF DU MOTIF D'EMBALLAGE */}
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded-full bg-surface-warm px-2.5 py-0.5 text-[11px] font-semibold text-night">
                  {PRODUCT_SIZE_TIER_LABELS[currentItem.sizeTier]}
                </span>
                {currentItem.isFragile && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-[11px] font-semibold text-warning">
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                    Fragile (Yaoundé)
                  </span>
                )}
              </div>

              <Link
                href={`/produit/${currentItem.slug}`}
                onClick={onNavigateProduct}
                className="block font-display text-lg font-bold leading-snug text-ink transition-colors hover:text-night sm:text-xl"
              >
                {currentItem.name}
              </Link>

              <p className="text-xs text-muted">
                <PriceDisplay
                  amountXaf={currentItem.unitPriceXaf}
                  size="sm"
                  tone="ink"
                  className="text-xs font-semibold text-muted"
                />{' '}
                / unité
              </p>
            </div>

            {/* Sélecteur de quantité + Total ligne */}
            <div className="flex w-full items-center justify-between gap-3 border-t border-line pt-3 sm:w-auto sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
              <PriceDisplay
                amountXaf={currentItem.unitPriceXaf * currentItem.quantity}
                size={variant === 'page' ? 'lg' : 'md'}
              />

              <div className="inline-flex items-center rounded-full border border-line-strong bg-surface">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuantity(currentItem.productId, currentItem.quantity - 1)
                  }
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-night/5"
                  aria-label={`Diminuer la quantité de ${currentItem.name}`}
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span
                  aria-live="polite"
                  className="min-w-8 text-center text-sm font-bold text-ink tabular-nums"
                >
                  {currentItem.quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuantity(currentItem.productId, currentItem.quantity + 1)
                  }
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-night/5"
                  aria-label={`Augmenter la quantité de ${currentItem.name}`}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Sélecteur d'emballage cadeau & motifs synchronisé avec l'arrière-plan de l'écrin */}
          <ItemPackagingPicker
            productName={currentItem.name}
            defaultSizeTier={currentItem.sizeTier}
            packagingSize={packagingSize}
            packagingMotifCode={currentItem.packagingMotifCode ?? null}
            onChange={(nextSize, nextMotif) =>
              onUpdatePackaging(currentItem.productId, nextSize, nextMotif)
            }
          />
        </div>
      </article>
    </div>
  );
}
