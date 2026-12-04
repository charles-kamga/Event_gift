'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Gift,
  Loader2,
  MapPin,
  Save,
} from 'lucide-react';
import {
  updateDeliveryZoneAction,
  updatePackagingOptionAction,
} from '@/modules/admin/admin.actions';
import { formatXAF } from '@/shared/domain/money-xaf';
import type { DeliveryZoneDTO, PackagingOptionDTO } from '@/shared/types/commerce';

interface ServicesPricingManagerProps {
  initialPackagingOptions: PackagingOptionDTO[];
  initialDeliveryZones: DeliveryZoneDTO[];
}

interface PackagingDraft {
  name: string;
  description: string;
  priceSmallXaf: string;
  priceMediumXaf: string;
  priceLargeXaf: string;
  supportsGiftMessage: boolean;
  isActive: boolean;
}

interface ZoneDraft {
  zoneName: string;
  neighborhoodsHint: string;
  feeXaf: string;
  isIntercity: boolean;
  isActive: boolean;
}

function parseIntXaf(raw: string): number | null {
  const cleaned = raw.replace(/\s+/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const num = Number.parseInt(cleaned, 10);
  if (!Number.isSafeInteger(num) || num < 0) return null;
  return num;
}

export function ServicesPricingManager({
  initialPackagingOptions,
  initialDeliveryZones,
}: ServicesPricingManagerProps) {
  const router = useRouter();
  const [packagingList, setPackagingList] = useState<PackagingOptionDTO[]>(
    initialPackagingOptions
  );
  const [zonesList, setZonesList] = useState<DeliveryZoneDTO[]>(initialDeliveryZones);

  const [packagingDrafts, setPackagingDrafts] = useState<Record<string, PackagingDraft>>(() => {
    const map: Record<string, PackagingDraft> = {};
    for (const opt of initialPackagingOptions) {
      map[opt.id] = {
        name: opt.name,
        description: opt.description,
        priceSmallXaf: String(opt.priceSmallXaf),
        priceMediumXaf: String(opt.priceMediumXaf),
        priceLargeXaf: String(opt.priceLargeXaf),
        supportsGiftMessage: opt.supportsGiftMessage,
        isActive: opt.isActive,
      };
    }
    return map;
  });

  const [zoneDrafts, setZoneDrafts] = useState<Record<string, ZoneDraft>>(() => {
    const map: Record<string, ZoneDraft> = {};
    for (const zone of initialDeliveryZones) {
      map[zone.id] = {
        zoneName: zone.zoneName,
        neighborhoodsHint: zone.neighborhoodsHint,
        feeXaf: String(zone.feeXaf),
        isIntercity: zone.isIntercity,
        isActive: zone.isActive,
      };
    }
    return map;
  });

  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  function updatePackagingField<K extends keyof PackagingDraft>(
    id: string,
    key: K,
    value: PackagingDraft[K]
  ) {
    setPackagingDrafts((prev) => {
      const current = prev[id];
      if (!current) return prev;
      return {
        ...prev,
        [id]: { ...current, [key]: value },
      };
    });
  }

  function updateZoneField<K extends keyof ZoneDraft>(
    id: string,
    key: K,
    value: ZoneDraft[K]
  ) {
    setZoneDrafts((prev) => {
      const current = prev[id];
      if (!current) return prev;
      return {
        ...prev,
        [id]: { ...current, [key]: value },
      };
    });
  }

  function handleSavePackaging(id: string) {
    const draft = packagingDrafts[id];
    if (!draft) return;

    const priceSmallXaf = parseIntXaf(draft.priceSmallXaf);
    const priceMediumXaf = parseIntXaf(draft.priceMediumXaf);
    const priceLargeXaf = parseIntXaf(draft.priceLargeXaf);
    if (priceSmallXaf === null || priceMediumXaf === null || priceLargeXaf === null) {
      setFeedback({
        type: 'error',
        text: "Les tarifs d'emballage FCFA (Petit / Moyen / Grand) doivent être des entiers positifs ou nuls.",
      });
      return;
    }

    setFeedback(null);
    setSavingId(id);
    startTransition(async () => {
      try {
        const result = await updatePackagingOptionAction({
          id,
          name: draft.name,
          description: draft.description,
          priceSmallXaf,
          priceMediumXaf,
          priceLargeXaf,
          supportsGiftMessage: draft.supportsGiftMessage,
          isActive: draft.isActive,
        });
        if (!result.ok) {
          setFeedback({ type: 'error', text: result.error });
          return;
        }
        setPackagingList((prev) =>
          prev.map((item) => (item.id === result.data.id ? result.data : item))
        );
        setFeedback({ type: 'success', text: result.message });
        router.refresh();
      } finally {
        setSavingId(null);
      }
    });
  }

  function handleSaveZone(id: string) {
    const draft = zoneDrafts[id];
    if (!draft) return;

    const fee = parseIntXaf(draft.feeXaf);
    if (fee === null) {
      setFeedback({
        type: 'error',
        text: 'Le tarif de livraison FCFA doit être un entier positif ou nul.',
      });
      return;
    }

    setFeedback(null);
    setSavingId(id);
    startTransition(async () => {
      try {
        const result = await updateDeliveryZoneAction({
          id,
          zoneName: draft.zoneName,
          neighborhoodsHint: draft.neighborhoodsHint,
          feeXaf: fee,
          isIntercity: draft.isIntercity,
          isActive: draft.isActive,
        });
        if (!result.ok) {
          setFeedback({ type: 'error', text: result.error });
          return;
        }
        setZonesList((prev) =>
          prev.map((item) => (item.id === result.data.id ? result.data : item))
        );
        setFeedback({ type: 'success', text: result.message });
        router.refresh();
      } finally {
        setSavingId(null);
      }
    });
  }

  return (
    <section id="services" className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink">
          Emballage Matriciel (3 Dimensions × 2 Qualités) &amp; Livraison Yaoundé / Hors-Ville
        </h2>
        <p className="text-sm text-ink-muted">
          Administrez la grille tarifaire FCFA (Petit / Moyen / Grand) ainsi que les zones
          Yaoundé et interurbaines (Douala, Bafoussam…).
        </p>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium animate-fade-in ${
            feedback.type === 'success'
              ? 'border-success-border bg-success-bg text-success'
              : 'border-error-border bg-error-bg text-error'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-8 xl:grid-cols-2">
        {/* Packaging Grid */}
        <div className="card p-6">
          <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-4 mb-5">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gold-light text-brand-gold">
                <Gift className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-ink">
                  Grille d'emballage cadeau (Petit · Moyen · Grand)
                </h3>
                <p className="text-xs text-ink-muted">
                  Le serveur additionne le tarif correspondant au gabarit de chaque article.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {packagingList.map((opt) => {
              const draft = packagingDrafts[opt.id];
              if (!draft) return null;
              const isSaving = isPending && savingId === opt.id;
              const sVal = parseIntXaf(draft.priceSmallXaf);
              const mVal = parseIntXaf(draft.priceMediumXaf);
              const lVal = parseIntXaf(draft.priceLargeXaf);

              return (
                <div
                  key={opt.id}
                  className="space-y-4 rounded-xl border border-border/50 bg-surface p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Qualité : {opt.code}
                    </span>
                    <span className="badge badge-gold">
                      {sVal !== null && mVal !== null && lVal !== null
                        ? `${formatXAF(sVal)} / ${formatXAF(mVal)} / ${formatXAF(lVal)}`
                        : 'Montant invalide'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`pkg-name-${opt.id}`}
                      className="label text-xs"
                    >
                      Libellé affiché
                    </label>
                    <input
                      id={`pkg-name-${opt.id}`}
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        updatePackagingField(opt.id, 'name', e.target.value)
                      }
                      className="input input-sm"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label
                        htmlFor={`pkg-small-${opt.id}`}
                        className="label text-xs"
                      >
                        Petit (SMALL) FCFA
                      </label>
                      <input
                        id={`pkg-small-${opt.id}`}
                        type="number"
                        min={0}
                        step={1}
                        value={draft.priceSmallXaf}
                        onChange={(e) =>
                          updatePackagingField(opt.id, 'priceSmallXaf', e.target.value)
                        }
                        className="input input-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`pkg-medium-${opt.id}`}
                        className="label text-xs"
                      >
                        Moyen (MEDIUM) FCFA
                      </label>
                      <input
                        id={`pkg-medium-${opt.id}`}
                        type="number"
                        min={0}
                        step={1}
                        value={draft.priceMediumXaf}
                        onChange={(e) =>
                          updatePackagingField(opt.id, 'priceMediumXaf', e.target.value)
                        }
                        className="input input-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`pkg-large-${opt.id}`}
                        className="label text-xs"
                      >
                        Grand (LARGE) FCFA
                      </label>
                      <input
                        id={`pkg-large-${opt.id}`}
                        type="number"
                        min={0}
                        step={1}
                        value={draft.priceLargeXaf}
                        onChange={(e) =>
                          updatePackagingField(opt.id, 'priceLargeXaf', e.target.value)
                        }
                        className="input input-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`pkg-desc-${opt.id}`}
                      className="label text-xs"
                    >
                      Description
                    </label>
                    <input
                      id={`pkg-desc-${opt.id}`}
                      type="text"
                      value={draft.description}
                      onChange={(e) =>
                        updatePackagingField(opt.id, 'description', e.target.value)
                      }
                      className="input input-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-border/50">
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                        <input
                          type="checkbox"
                          checked={draft.supportsGiftMessage}
                          onChange={(e) =>
                            updatePackagingField(
                              opt.id,
                              'supportsGiftMessage',
                              e.target.checked
                            )
                          }
                          className="h-3.5 w-3.5 rounded border-border text-brand-gold"
                        />
                        Carte de vœux incluse
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                        <input
                          type="checkbox"
                          checked={draft.isActive}
                          onChange={(e) =>
                            updatePackagingField(opt.id, 'isActive', e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded border-border text-brand-night"
                        />
                        Option active
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSavePackaging(opt.id)}
                      className="btn btn-primary btn-sm gap-1.5"
                    >
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Enregistrer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Delivery Zones */}
        <div className="card p-6">
          <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-4 mb-5">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-night/10 text-brand-night">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-ink">
                  Zones de livraison — Yaoundé &amp; Hors-Ville
                </h3>
                <p className="text-xs text-ink-muted">
                  Les zones marquées « Interurbain » sont bloquées si le panier contient un article
                  fragile.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {zonesList.map((zone) => {
              const draft = zoneDrafts[zone.id];
              if (!draft) return null;
              const isSaving = isPending && savingId === zone.id;
              const parsedPreview = parseIntXaf(draft.feeXaf);

              return (
                <div
                  key={zone.id}
                  className="space-y-4 rounded-xl border border-border/50 bg-surface p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      {zone.city} · {zone.code}
                    </span>
                    <div className="flex items-center gap-2">
                      {draft.isIntercity && (
                        <span className="badge badge-warning">
                          Hors Yaoundé
                        </span>
                      )}
                      <span className="badge badge-primary">
                        {parsedPreview !== null ? formatXAF(parsedPreview) : 'Montant invalide'}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1 sm:col-span-2">
                      <label
                        htmlFor={`zone-name-${zone.id}`}
                        className="label text-xs"
                      >
                        Nom de la zone
                      </label>
                      <input
                        id={`zone-name-${zone.id}`}
                        type="text"
                        value={draft.zoneName}
                        onChange={(e) =>
                          updateZoneField(zone.id, 'zoneName', e.target.value)
                        }
                        className="input input-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`zone-fee-${zone.id}`}
                        className="label text-xs"
                      >
                        Frais (FCFA)
                      </label>
                      <input
                        id={`zone-fee-${zone.id}`}
                        type="number"
                        min={0}
                        step={1}
                        value={draft.feeXaf}
                        onChange={(e) =>
                          updateZoneField(zone.id, 'feeXaf', e.target.value)
                        }
                        className="input input-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`zone-hint-${zone.id}`}
                      className="label text-xs"
                    >
                      Quartiers / Villes couverts
                    </label>
                    <input
                      id={`zone-hint-${zone.id}`}
                      type="text"
                      value={draft.neighborhoodsHint}
                      onChange={(e) =>
                        updateZoneField(zone.id, 'neighborhoodsHint', e.target.value)
                      }
                      className="input input-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-border/50">
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                        <input
                          type="checkbox"
                          checked={draft.isIntercity}
                          onChange={(e) =>
                            updateZoneField(zone.id, 'isIntercity', e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded border-border text-brand-gold"
                        />
                        Expédition hors Yaoundé (bloque produits fragiles)
                      </label>

                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted">
                        <input
                          type="checkbox"
                          checked={draft.isActive}
                          onChange={(e) =>
                            updateZoneField(zone.id, 'isActive', e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded border-border text-brand-night"
                        />
                        Zone active
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveZone(zone.id)}
                      className="btn btn-primary btn-sm gap-1.5"
                    >
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Enregistrer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}