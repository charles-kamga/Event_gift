'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileDown, Loader2, ShieldCheck } from 'lucide-react';
import { formatXAF } from '@/shared/domain/money-xaf';
import { ITEM_PACKAGING_SIZE_LABELS } from '@/shared/domain/packaging-motifs';
import { PhoneNumberCM } from '@/shared/domain/phone-cm';
import type { OrderItemDTO } from '@/shared/types/commerce';

interface ReceiptPdfGeneratorProps {
  /** Jeton de suivi 64 hex (/suivi/[token]) ou UUID de commande (/admin/commandes/[orderId]) */
  token: string;
  orderNumber: string;
  items: OrderItemDTO[];
  subtotalXaf: number;
  deliveryLabel: string;
  initialDeliveryFeeXaf: number;
}

export function ReceiptPdfGenerator({
  token,
  orderNumber,
  items,
  subtotalXaf,
  deliveryLabel,
  initialDeliveryFeeXaf,
}: ReceiptPdfGeneratorProps) {
  const [receivingPhone, setReceivingPhone] = useState('');
  const [sendingPhone, setSendingPhone] = useState('');
  const [itemFees, setItemFees] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      items.map((item) => [
        item.id,
        item.packagingFeeXaf && item.packagingFeeXaf > 0 ? String(item.packagingFeeXaf) : '',
      ])
    )
  );
  const [deliveryFee, setDeliveryFee] = useState(
    initialDeliveryFeeXaf && initialDeliveryFeeXaf > 0 ? String(initialDeliveryFeeXaf) : ''
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const filename = `Recu-${orderNumber.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;

  const { totalPackagingXaf, parsedDeliveryXaf, estimatedTotalXaf } = useMemo(() => {
    let packagingSum = 0;
    for (const item of items) {
      const parsed = Number.parseInt(itemFees[item.id] ?? '0', 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        packagingSum += parsed;
      }
    }
    const delParsed = Number.parseInt(deliveryFee || '0', 10);
    const safeDel = Number.isFinite(delParsed) && delParsed > 0 ? delParsed : 0;
    return {
      totalPackagingXaf: packagingSum,
      parsedDeliveryXaf: safeDel,
      estimatedTotalXaf: subtotalXaf + packagingSum + safeDel,
    };
  }, [items, itemFees, deliveryFee, subtotalXaf]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(false);

    if (!PhoneNumberCM.isValid(receivingPhone)) {
      setError('Numéro de réception invalide. Format attendu : +237 6XX XX XX XX.');
      return;
    }

    if (!PhoneNumberCM.isValid(sendingPhone)) {
      setError("Numéro d'envoi invalide. Format attendu : +237 6XX XX XX XX.");
      return;
    }

    const itemPackagingFees: Record<string, number> = {};
    for (const item of items) {
      const raw = (itemFees[item.id] ?? '').trim();
      const parsed = raw === '' ? 0 : Number(raw);
      if (!Number.isInteger(parsed) || parsed < 0) {
        setError(
          `Montant d'emballage invalide pour "${item.productNameSnapshot}" (entier ≥ 0 FCFA requis).`
        );
        return;
      }
      itemPackagingFees[item.id] = parsed;
    }

    const rawDelivery = deliveryFee.trim();
    const deliveryFeeXaf = rawDelivery === '' ? 0 : Number(rawDelivery);
    if (!Number.isInteger(deliveryFeeXaf) || deliveryFeeXaf < 0) {
      setError('Frais de livraison invalides (entier ≥ 0 FCFA requis).');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch(`/api/invoices/${token}/pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receivingPhone: receivingPhone.trim(),
          sendingPhone: sendingPhone.trim(),
          itemPackagingFees,
          deliveryFeeXaf,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'Impossible de générer le reçu PDF.');
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);

      setSuccess(true);
    } catch {
      setError('Erreur réseau lors de la génération du reçu PDF.');
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="card-elevated border-gold/40 p-5 sm:p-6">
      <div className="flex items-center gap-2 text-night">
        <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
        <h2 className="font-display text-lg font-semibold">Générer le reçu PDF</h2>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Service client : saisissez les deux numéros Mobile Money, le montant d&apos;emballage de
        chaque produit et les frais de livraison convenus ({orderNumber}).
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
        {error && (
          <div role="alert" className="alert alert-error text-xs">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div role="status" className="alert alert-success text-xs">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Reçu PDF ({filename}) généré et téléchargé avec succès.</span>
          </div>
        )}

        <div>
          <label htmlFor="receiving-phone" className="label">
            Numéro de réception (OM / MoMo)
          </label>
          <input
            id="receiving-phone"
            type="tel"
            required
            value={receivingPhone}
            onChange={(e) => setReceivingPhone(e.target.value)}
            placeholder="Ex. +237 699 00 00 00"
            className="field"
          />
        </div>

        <div>
          <label htmlFor="sending-phone" className="label">
            Numéro d&apos;envoi client (OM / MoMo)
          </label>
          <input
            id="sending-phone"
            type="tel"
            required
            value={sendingPhone}
            onChange={(e) => setSendingPhone(e.target.value)}
            placeholder="Ex. +237 677 00 00 00"
            className="field"
          />
        </div>

        <div className="space-y-2.5 rounded-xl border border-line bg-surface p-3">
          <p className="text-xs font-semibold text-night">
            Emballages &amp; livraison convenus (FCFA)
          </p>
          {items.map((item) => {
            const sizeLabel = ITEM_PACKAGING_SIZE_LABELS[item.packagingSizeSnapshot];
            const detail =
              item.packagingSizeSnapshot !== 'NONE' && item.packagingMotifSnapshot
                ? `${sizeLabel} · ${item.packagingMotifSnapshot}`
                : sizeLabel;
            return (
              <div key={item.id} className="space-y-1">
                <label htmlFor={`pkg-fee-${item.id}`} className="block text-xs text-ink">
                  <span className="font-semibold">{item.productNameSnapshot}</span>
                  <span className="block text-[11px] text-muted">{detail}</span>
                </label>
                <input
                  id={`pkg-fee-${item.id}`}
                  type="number"
                  min={0}
                  step={100}
                  value={itemFees[item.id] ?? ''}
                  onChange={(e) =>
                    setItemFees((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder="Montant en FCFA"
                  className="field"
                />
              </div>
            );
          })}

          <div className="space-y-1 border-t border-line pt-2">
            <label htmlFor="delivery-fee-xaf" className="block text-xs text-ink">
              <span className="font-semibold">Frais de livraison (FCFA)</span>
              <span className="block text-[11px] text-muted">{deliveryLabel}</span>
            </label>
            <input
              id="delivery-fee-xaf"
              type="number"
              min={0}
              step={100}
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              placeholder="Montant en FCFA"
              className="field"
            />
          </div>

          <div className="space-y-1 border-t border-line pt-2 text-xs">
            <div className="flex justify-between text-muted">
              <span>Total emballages</span>
              <span className="font-semibold text-ink">{formatXAF(totalPackagingXaf)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Livraison</span>
              <span className="font-semibold text-ink">{formatXAF(parsedDeliveryXaf)}</span>
            </div>
            <div className="flex justify-between font-bold text-night">
              <span>Total final reçu</span>
              <span>{formatXAF(estimatedTotalXaf)}</span>
            </div>
          </div>
        </div>

        <button type="submit" disabled={isGenerating} className="btn btn-primary btn-md w-full">
          {isGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileDown className="h-4 w-4" aria-hidden="true" />
          )}
          {isGenerating ? 'Génération...' : 'Générer le reçu PDF'}
        </button>
      </form>
    </div>
  );
}
