'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileDown, Loader2, ShieldCheck } from 'lucide-react';
import { PhoneNumberCM } from '@/shared/domain/phone-cm';

interface ReceiptPdfGeneratorProps {
  token: string;
  orderNumber: string;
  adminPassword?: string;
}

export function ReceiptPdfGenerator({
  token,
  orderNumber,
  adminPassword,
}: ReceiptPdfGeneratorProps) {
  const [receivingPhone, setReceivingPhone] = useState('');
  const [sendingPhone, setSendingPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const filename = `Recu-${orderNumber.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;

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

    setIsGenerating(true);
    try {
      const response = await fetch(`/api/invoices/${token}/pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receivingPhone: receivingPhone.trim(),
          sendingPhone: sendingPhone.trim(),
          adminPassword,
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
        Service client : saisissez uniquement les deux numéros Mobile Money du dépôt conclu sur
        WhatsApp pour générer le reçu officiel ({orderNumber}).
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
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
