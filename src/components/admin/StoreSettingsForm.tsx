'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Phone,
  Save,
  Store,
  Globe,
  MessageCircle,
  CreditCard,
} from 'lucide-react';
import { updateStoreSettingsAction } from '@/modules/admin/admin.actions';
import type { StoreSettingsDTO } from '@/shared/types/commerce';
import { ImageWebpUploader } from './ImageWebpUploader';

interface StoreSettingsFormProps {
  initialSettings: StoreSettingsDTO;
}

export function StoreSettingsForm({ initialSettings }: StoreSettingsFormProps) {
  const router = useRouter();
  const [storeName, setStoreName] = useState(initialSettings.storeName);
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [whatsappPhone, setWhatsappPhone] = useState(initialSettings.whatsappPhone);
  const [orangeMoneyPhone, setOrangeMoneyPhone] = useState(initialSettings.orangeMoneyPhone);
  const [orangeMoneyName, setOrangeMoneyName] = useState(initialSettings.orangeMoneyName);
  const [mtnMomoPhone, setMtnMomoPhone] = useState(initialSettings.mtnMomoPhone);
  const [mtnMomoName, setMtnMomoName] = useState(initialSettings.mtnMomoName);
  const [logoPath, setLogoPath] = useState<string | null>(initialSettings.logoPath);
  const [invoiceFooterNote, setInvoiceFooterNote] = useState(
    initialSettings.invoiceFooterNote
  );
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const result = await updateStoreSettingsAction({
        storeName,
        tagline,
        whatsappPhone,
        orangeMoneyPhone,
        orangeMoneyName,
        mtnMomoPhone,
        mtnMomoName,
        logoPath,
        invoiceFooterNote,
      });

      if (!result.ok) {
        setFeedback({ type: 'error', text: result.error });
        return;
      }

      setStoreName(result.data.storeName);
      setTagline(result.data.tagline);
      setWhatsappPhone(result.data.whatsappPhone);
      setOrangeMoneyPhone(result.data.orangeMoneyPhone);
      setOrangeMoneyName(result.data.orangeMoneyName);
      setMtnMomoPhone(result.data.mtnMomoPhone);
      setMtnMomoName(result.data.mtnMomoName);
      setLogoPath(result.data.logoPath);
      setInvoiceFooterNote(result.data.invoiceFooterNote);
      setFeedback({ type: 'success', text: result.message });
      router.refresh();
    });
  }

  return (
    <section id="boutique" className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink">
          Identité de la Boutique
        </h2>
        <p className="text-sm text-ink-muted">
          Ces informations s'affichent dynamiquement sur la vitrine et sur les factures PDF.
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

      <form
        onSubmit={handleSubmit}
        className="card p-6"
      >
        {/* Section Header */}
        <div className="flex items-center gap-3 border-b border-border/50 pb-4 mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-night text-white">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">
              Paramètres généraux (<code className="px-1.5 py-0.5 text-xs bg-surface rounded font-mono">store_settings</code>)
            </h3>
            <p className="text-xs text-ink-muted">
              Siège : {initialSettings.city} · Devise : FCFA (XAF)
            </p>
          </div>
        </div>

        {/* General Info */}
        <div className="space-y-5 mb-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="store-name" className="label">
                Nom commercial de la boutique <span className="text-error">*</span>
              </label>
              <input
                id="store-name"
                type="text"
                required
                maxLength={120}
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="store-tagline" className="label">
                Slogan / Accroche vitrine
              </label>
              <input
                id="store-tagline"
                type="text"
                maxLength={240}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="input"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="store-invoice-footer" className="label">
              Mention en pied de facture PDF
            </label>
            <textarea
              id="store-invoice-footer"
              rows={3}
              maxLength={400}
              value={invoiceFooterNote}
              onChange={(e) => setInvoiceFooterNote(e.target.value)}
              className="input"
            />
          </div>
        </div>

        {/* Contact & WhatsApp */}
        <div className="space-y-5 mb-6 border-t border-border/50 pt-6">
          <h3 className="text-base font-semibold text-ink flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-whatsapp" />
            Contact WhatsApp
          </h3>
          <div className="space-y-1.5">
            <label htmlFor="whatsapp-phone" className="label">
              Numéro WhatsApp boutique <span className="text-error">*</span>
            </label>
            <input
              id="whatsapp-phone"
              type="tel"
              required
              maxLength={15}
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              placeholder="+237 6XX XX XX XX"
              className="input"
            />
          </div>
        </div>

        {/* Payment - Orange Money */}
        <div className="space-y-5 mb-6 border-t border-border/50 pt-6">
          <h3 className="text-base font-semibold text-ink flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-warning" />
            Orange Money (Dépôt privé)
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="orange-money-phone" className="label">
                Numéro Orange Money <span className="text-error">*</span>
              </label>
              <input
                id="orange-money-phone"
                type="tel"
                required
                maxLength={15}
                value={orangeMoneyPhone}
                onChange={(e) => setOrangeMoneyPhone(e.target.value)}
                placeholder="+237 6XX XX XX XX"
                className="input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="orange-money-name" className="label">
                Nom destinataire
              </label>
              <input
                id="orange-money-name"
                type="text"
                maxLength={60}
                value={orangeMoneyName ?? ''}
                onChange={(e) => setOrangeMoneyName(e.target.value || '')}
                className="input"
              />
            </div>
          </div>
        </div>

        {/* Payment - MTN MoMo */}
        <div className="space-y-5 mb-6 border-t border-border/50 pt-6">
          <h3 className="text-base font-semibold text-ink flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-warning" />
            MTN Mobile Money (Dépôt privé)
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="mtn-momo-phone" className="label">
                Numéro MTN MoMo <span className="text-error">*</span>
              </label>
              <input
                id="mtn-momo-phone"
                type="tel"
                required
                maxLength={15}
                value={mtnMomoPhone}
                onChange={(e) => setMtnMomoPhone(e.target.value)}
                placeholder="+237 6XX XX XX XX"
                className="input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mtn-momo-name" className="label">
                Nom destinataire
              </label>
              <input
                id="mtn-momo-name"
                type="text"
                maxLength={60}
                value={mtnMomoName ?? ''}
                onChange={(e) => setMtnMomoName(e.target.value || '')}
                className="input"
              />
            </div>
          </div>
        </div>

        {/* Logo */}
        <div className="space-y-5 mb-6 border-t border-border/50 pt-6">
          <ImageWebpUploader
            value={logoPath}
            onChange={setLogoPath}
            folder="branding"
            filenameHint="logo-boutique"
            label="Logo de la boutique (WebP ≤ 200 Ko)"
            hint="Par défaut : logo transparent Event Gift (/brand/event-gift-logo-transparent.png)."
            disabled={isPending}
          />
        </div>

        {/* Submit */}
        <div className="flex justify-end border-t border-border/50 pt-4">
          <button
            type="submit"
            disabled={isPending}
            className="btn btn-primary btn-lg gap-2"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            Enregistrer l'identité boutique
          </button>
        </div>
      </form>
    </section>
  );
}