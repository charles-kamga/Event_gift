'use client';

import { Check, Gift } from 'lucide-react';
import {
  PRODUCT_SIZE_TIER_LABELS,
  type ProductSizeTier,
} from '@/shared/domain/packaging-matrix';
import {
  getPackagingMotifByCode,
  PACKAGING_MOTIFS,
  type ItemPackagingSizeChoice,
  type PackagingMotifCode,
} from '@/shared/domain/packaging-motifs';

interface ItemPackagingPickerProps {
  productName: string;
  defaultSizeTier: ProductSizeTier;
  packagingSize: ItemPackagingSizeChoice;
  packagingMotifCode: PackagingMotifCode | null;
  onChange: (
    packagingSize: ItemPackagingSizeChoice,
    packagingMotifCode: PackagingMotifCode | null
  ) => void;
}

export function ItemPackagingPicker({
  productName,
  defaultSizeTier,
  packagingSize,
  packagingMotifCode,
  onChange,
}: ItemPackagingPickerProps) {
  const hasPackaging = packagingSize !== 'NONE';
  const sizeLabel = PRODUCT_SIZE_TIER_LABELS[defaultSizeTier];
  const activeMotif = hasPackaging
    ? getPackagingMotifByCode(packagingMotifCode) ?? PACKAGING_MOTIFS[0]!
    : null;

  function handleToggle(enable: boolean) {
    if (!enable) {
      onChange('NONE', null);
      return;
    }
    const nextMotif = packagingMotifCode ?? PACKAGING_MOTIFS[0]!.code;
    onChange(defaultSizeTier, nextMotif);
  }

  function handleMotifSelect(nextCode: PackagingMotifCode) {
    onChange(defaultSizeTier, nextCode);
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-3 sm:p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-night">
          <Gift className="h-4 w-4 text-gold" aria-hidden="true" />
          Emballage cadeau ({sizeLabel})
        </span>

        <div
          className="inline-flex rounded-full border border-line-strong bg-paper p-0.5"
          role="group"
          aria-label={`Emballage cadeau pour ${productName}`}
        >
          <button
            type="button"
            onClick={() => handleToggle(false)}
            className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
              !hasPackaging
                ? 'bg-night text-white shadow-2xs'
                : 'text-muted hover:bg-night/5 hover:text-ink'
            }`}
          >
            Sans
          </button>
          <button
            type="button"
            onClick={() => handleToggle(true)}
            className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
              hasPackaging
                ? 'bg-night text-white shadow-2xs'
                : 'text-muted hover:bg-night/5 hover:text-ink'
            }`}
          >
            Avec emballage
          </button>
        </div>
      </div>

      {hasPackaging && (
        <div className="mt-3 space-y-2 border-t border-line pt-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
            <span className="text-muted">Motif en arrière-plan :</span>
            <span className="font-semibold text-ink">
              {activeMotif?.label}
              {activeMotif?.occasionHint ? (
                <span className="font-normal text-muted"> · {activeMotif.occasionHint}</span>
              ) : null}
            </span>
          </div>

          <div
            className="grid grid-cols-6 gap-2"
            role="radiogroup"
            aria-label={`Motif d'emballage pour ${productName}`}
          >
            {PACKAGING_MOTIFS.map((motif) => {
              const selected = activeMotif?.code === motif.code;
              return (
                <button
                  key={motif.code}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  title={`${motif.label} — ${motif.occasionHint}`}
                  aria-label={motif.label}
                  onClick={() => handleMotifSelect(motif.code)}
                  className={`group relative aspect-square overflow-hidden rounded-xl border-2 transition-all ${
                    selected
                      ? 'scale-[1.04] border-gold ring-2 ring-gold/35 shadow-xs'
                      : 'border-line hover:border-night/40'
                  }`}
                >
                  <img
                    src={motif.imagePath}
                    alt={motif.label}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  {selected && (
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-gold text-white shadow">
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
