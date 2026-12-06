'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Gift, Loader2, MapPin, Save, Truck } from 'lucide-react';
import {
  updateDeliveryZoneAction,
  updatePackagingOptionAction,
} from '@/modules/admin/admin.actions';
import type { DeliveryZoneDTO, PackagingOptionDTO } from '@/shared/types/commerce';

interface ServicesManagerProps {
  packagingOptions: PackagingOptionDTO[];
  deliveryZones: DeliveryZoneDTO[];
}

export function ServicesManager({
  packagingOptions,
  deliveryZones,
}: ServicesManagerProps) {
  const cityZones = deliveryZones.filter((zone) => !zone.isIntercity);
  const intercityZones = deliveryZones.filter((zone) => zone.isIntercity);

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-pale text-gold-ink">
            <Gift className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-ink sm:text-xl">
              Grille d&apos;emballage cadeau matriciel
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-sm">
              Tarifs entiers en FCFA selon le format de chaque produit (petit, moyen, grand).
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {packagingOptions.map((option) => (
            <PackagingCard key={option.id} option={option} />
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-night-soft text-night">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-ink sm:text-xl">Zones de livraison</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-sm">
              Les zones hors-ville sont automatiquement désactivées pour tout panier contenant un
              article fragile.
            </p>
          </div>
        </div>

        <ZoneGroup title="Yaoundé & retrait sur place" zones={cityZones} />
        <ZoneGroup title="Expéditions hors-ville (Cameroun)" zones={intercityZones} />
      </section>
    </div>
  );
}

function ZoneGroup({ title, zones }: { title: string; zones: DeliveryZoneDTO[] }) {
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
        {title}
      </h3>
      <div className="grid gap-4 lg:grid-cols-2">
        {zones.map((zone) => (
          <ZoneCard key={zone.id} zone={zone} />
        ))}
        {zones.length === 0 && (
          <p className="card p-4 text-sm text-muted">Aucune zone configurée.</p>
        )}
      </div>
    </div>
  );
}

function PackagingCard({ option }: { option: PackagingOptionDTO }) {
  const router = useRouter();
  const [name, setName] = useState(option.name);
  const [description, setDescription] = useState(option.description);
  const [small, setSmall] = useState(String(option.priceSmallXaf));
  const [medium, setMedium] = useState(String(option.priceMediumXaf));
  const [large, setLarge] = useState(String(option.priceLargeXaf));
  const [supportsGiftMessage, setSupportsGiftMessage] = useState(
    option.supportsGiftMessage
  );
  const [isActive, setIsActive] = useState(option.isActive);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const isDirty =
    name !== option.name ||
    description !== option.description ||
    small !== String(option.priceSmallXaf) ||
    medium !== String(option.priceMediumXaf) ||
    large !== String(option.priceLargeXaf) ||
    supportsGiftMessage !== option.supportsGiftMessage ||
    isActive !== option.isActive;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const priceSmallXaf = Number.parseInt(small, 10);
    const priceMediumXaf = Number.parseInt(medium, 10);
    const priceLargeXaf = Number.parseInt(large, 10);
    if (
      [priceSmallXaf, priceMediumXaf, priceLargeXaf].some(
        (value) => !Number.isInteger(value) || value < 0
      )
    ) {
      setError('Les trois tarifs doivent être des entiers FCFA positifs.');
      return;
    }

    setState('saving');
    const result = await updatePackagingOptionAction({
      id: option.id,
      name: name.trim(),
      description: description.trim(),
      priceSmallXaf,
      priceMediumXaf,
      priceLargeXaf,
      supportsGiftMessage,
      isActive,
    });

    if (result.ok) {
      setState('saved');
      router.refresh();
      window.setTimeout(() => setState('idle'), 1800);
    } else {
      setState('error');
      setError(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="badge badge-night">{option.code}</span>
        {isDirty && state === 'idle' && (
          <span className="badge badge-gold">Non enregistré</span>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <label htmlFor={`pkg-name-${option.id}`} className="label">
            Libellé de la formule
          </label>
          <input
            id={`pkg-name-${option.id}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="field"
            required
            minLength={2}
          />
        </div>

        <div>
          <label htmlFor={`pkg-desc-${option.id}`} className="label">
            Description
          </label>
          <textarea
            id={`pkg-desc-${option.id}`}
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="field resize-none"
            maxLength={300}
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <PriceField
            id={`pkg-sm-${option.id}`}
            label="Petit (FCFA)"
            value={small}
            onChange={setSmall}
          />
          <PriceField
            id={`pkg-md-${option.id}`}
            label="Moyen (FCFA)"
            value={medium}
            onChange={setMedium}
          />
          <PriceField
            id={`pkg-lg-${option.id}`}
            label="Grand (FCFA)"
            value={large}
            onChange={setLarge}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <MiniSwitch
            label="Carte de vœux"
            checked={supportsGiftMessage}
            onChange={setSupportsGiftMessage}
          />
          <MiniSwitch label="Formule active" checked={isActive} onChange={setIsActive} />
        </div>

        <button
          type="submit"
          disabled={state === 'saving'}
          className={`btn btn-md ${
            state === 'saved'
              ? 'btn-gold confirm-pulse'
              : isDirty
                ? 'btn-primary'
                : 'btn-outline'
          }`}
        >
          {state === 'saving' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : state === 'saved' ? (
            <Check className="h-4 w-4 icon-swap" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {state === 'saved' ? 'Enregistré' : 'Enregistrer'}
        </button>
      </div>

      {error && (
        <p role="alert" className="alert alert-error text-xs">
          {error}
        </p>
      )}
    </form>
  );
}

function ZoneCard({ zone }: { zone: DeliveryZoneDTO }) {
  const router = useRouter();
  const [zoneName, setZoneName] = useState(zone.zoneName);
  const [hint, setHint] = useState(zone.neighborhoodsHint);
  const [fee, setFee] = useState(String(zone.feeXaf));
  const [isIntercity, setIsIntercity] = useState(zone.isIntercity);
  const [isActive, setIsActive] = useState(zone.isActive);
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  const isDirty =
    zoneName !== zone.zoneName ||
    hint !== zone.neighborhoodsHint ||
    fee !== String(zone.feeXaf) ||
    isIntercity !== zone.isIntercity ||
    isActive !== zone.isActive;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const feeXaf = Number.parseInt(fee, 10);
    if (!Number.isInteger(feeXaf) || feeXaf < 0) {
      setError('Les frais doivent être un entier FCFA positif.');
      return;
    }

    setState('saving');
    const result = await updateDeliveryZoneAction({
      id: zone.id,
      zoneName: zoneName.trim(),
      neighborhoodsHint: hint.trim(),
      feeXaf,
      isIntercity,
      isActive,
    });

    if (result.ok) {
      setState('saved');
      router.refresh();
      window.setTimeout(() => setState('idle'), 1800);
    } else {
      setState('idle');
      setError(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="badge badge-muted">{zone.code}</span>
        {isDirty && state === 'idle' && (
          <span className="badge badge-gold">Non enregistré</span>
        )}
      </div>

      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <div>
            <label htmlFor={`zone-name-${zone.id}`} className="label">
              Nom de la zone
            </label>
            <input
              id={`zone-name-${zone.id}`}
              value={zoneName}
              onChange={(event) => setZoneName(event.target.value)}
              className="field"
              required
              minLength={2}
            />
          </div>

          <PriceField
            id={`zone-fee-${zone.id}`}
            label="Frais (FCFA)"
            value={fee}
            onChange={setFee}
          />
        </div>

        <div>
          <label htmlFor={`zone-hint-${zone.id}`} className="label">
            Quartiers ou villes desservis
          </label>
          <textarea
            id={`zone-hint-${zone.id}`}
            rows={2}
            value={hint}
            onChange={(event) => setHint(event.target.value)}
            className="field resize-none"
            placeholder="Ex. Bastos, Essos, Omnisports…"
            maxLength={300}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <MiniSwitch label="Hors-ville" checked={isIntercity} onChange={setIsIntercity} />
          <MiniSwitch label="Zone active" checked={isActive} onChange={setIsActive} />
        </div>

        <button
          type="submit"
          disabled={state === 'saving'}
          className={`btn btn-md ${
            state === 'saved'
              ? 'btn-gold confirm-pulse'
              : isDirty
                ? 'btn-primary'
                : 'btn-outline'
          }`}
        >
          {state === 'saving' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : state === 'saved' ? (
            <Check className="h-4 w-4 icon-swap" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {state === 'saved' ? 'Enregistré' : 'Enregistrer'}
        </button>
      </div>

      {error && (
        <p role="alert" className="alert alert-error text-xs">
          {error}
        </p>
      )}
    </form>
  );
}

function PriceField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="label text-xs">
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={0}
        step={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field px-3 tabular-nums"
        required
      />
    </div>
  );
}

function MiniSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1.5 text-xs font-semibold text-ink hover:bg-surface-warm"
    >
      <span
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
          checked ? 'bg-night' : 'bg-line-strong'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4.5' : 'translate-x-1'
          }`}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}
