'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Gift, Loader2, MapPin, Save, Truck } from 'lucide-react';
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
    <div className="space-y-10">
      <section>
        <header className="mb-4 flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-pale text-gold">
            <Gift className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Emballage cadeau matriciel
            </h2>
            <p className="mt-1 text-sm text-muted">
              Les tarifs s&apos;appliquent selon le format de chaque produit (petit, moyen,
              grand).
            </p>
          </div>
        </header>
        <div className="grid gap-4 lg:grid-cols-2">
          {packagingOptions.map((option) => (
            <PackagingCard key={option.id} option={option} />
          ))}
        </div>
      </section>

      <section>
        <header className="mb-4 flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-night/5 text-night">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Zones de livraison
            </h2>
            <p className="mt-1 text-sm text-muted">
              Les zones hors-ville sont automatiquement bloquées si le panier contient un
              article fragile.
            </p>
          </div>
        </header>

        <ZoneGroup title="Yaoundé & retrait" zones={cityZones} />
        <div className="mt-6">
          <ZoneGroup title="Hors-ville" zones={intercityZones} />
        </div>
      </section>
    </div>
  );
}

function ZoneGroup({ title, zones }: { title: string; zones: DeliveryZoneDTO[] }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
        {title}
      </p>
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
    <form onSubmit={handleSubmit} className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <input
            aria-label="Nom de l'option d'emballage"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="w-full border-0 bg-transparent p-0 font-serif text-lg font-semibold text-ink focus:outline-none"
            required
            minLength={2}
          />
          <input
            aria-label="Description de l'option d'emballage"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="mt-1 w-full border-0 bg-transparent p-0 text-xs text-muted focus:outline-none"
            maxLength={300}
          />
        </div>
        <span className="badge bg-night/5 text-night">{option.code}</span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <PriceField label="Petit" value={small} onChange={setSmall} />
        <PriceField label="Moyen" value={medium} onChange={setMedium} />
        <PriceField label="Grand" value={large} onChange={setLarge} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={supportsGiftMessage}
              onChange={(event) => setSupportsGiftMessage(event.target.checked)}
              className="h-3.5 w-3.5 rounded border-line text-night focus:ring-night"
            />
            Carte de vœux
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-3.5 w-3.5 rounded border-line text-night focus:ring-night"
            />
            Actif
          </label>
        </div>

        <button type="submit" disabled={state === 'saving'} className="btn btn-outline btn-sm">
          {state === 'saving' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {state === 'saved' ? 'Enregistré' : 'Enregistrer'}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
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
      setError(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <input
            aria-label="Nom de la zone"
            value={zoneName}
            onChange={(event) => setZoneName(event.target.value)}
            className="w-full border-0 bg-transparent p-0 font-serif text-lg font-semibold text-ink focus:outline-none"
            required
            minLength={2}
          />
          <input
            aria-label="Quartiers desservis"
            value={hint}
            onChange={(event) => setHint(event.target.value)}
            className="mt-1 w-full border-0 bg-transparent p-0 text-xs text-muted focus:outline-none"
            placeholder="Quartiers desservis…"
            maxLength={300}
          />
        </div>
        <span className="badge bg-night/5 text-night">{zone.code}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div className="w-32">
          <PriceField label="Frais FCFA" value={fee} onChange={setFee} />
        </div>
        <div className="flex flex-1 flex-wrap gap-4 pb-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={isIntercity}
              onChange={(event) => setIsIntercity(event.target.checked)}
              className="h-3.5 w-3.5 rounded border-line text-night focus:ring-night"
            />
            Hors-ville
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-3.5 w-3.5 rounded border-line text-night focus:ring-night"
            />
            Active
          </label>
        </div>
        <button type="submit" disabled={state === 'saving'} className="btn btn-outline btn-sm">
          {state === 'saving' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {state === 'saved' ? 'Enregistré' : 'Enregistrer'}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </form>
  );
}

function PriceField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">
        {label}
      </span>
      <input
        type="number"
        min={0}
        step={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field py-2 tabular-nums"
        required
      />
    </label>
  );
}
