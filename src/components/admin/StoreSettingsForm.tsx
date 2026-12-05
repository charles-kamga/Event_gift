'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Building2, CheckCircle2, Loader2, Phone, Save } from 'lucide-react';
import { updateStoreSettingsAction } from '@/modules/admin/admin.actions';
import type { StoreSettingsDTO } from '@/shared/types/commerce';
import { WebpUploader } from './WebpUploader';

interface StoreSettingsFormProps {
  settings: StoreSettingsDTO;
}

export function StoreSettingsForm({ settings }: StoreSettingsFormProps) {
  const router = useRouter();
  const [storeName, setStoreName] = useState(settings.storeName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [whatsappPhone, setWhatsappPhone] = useState(settings.whatsappPhone);
  const [orangePhone, setOrangePhone] = useState(settings.orangeMoneyPhone);
  const [orangeName, setOrangeName] = useState(settings.orangeMoneyName);
  const [mtnPhone, setMtnPhone] = useState(settings.mtnMomoPhone);
  const [mtnName, setMtnName] = useState(settings.mtnMomoName);
  const [logoPath, setLogoPath] = useState<string | null>(settings.logoPath);
  const [invoiceFooterNote, setInvoiceFooterNote] = useState(settings.invoiceFooterNote);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setIsSaving(true);

    const result = await updateStoreSettingsAction({
      storeName: storeName.trim(),
      tagline: tagline.trim(),
      whatsappPhone: whatsappPhone.trim(),
      orangeMoneyPhone: orangePhone.trim(),
      orangeMoneyName: orangeName.trim() || undefined,
      mtnMomoPhone: mtnPhone.trim(),
      mtnMomoName: mtnName.trim() || undefined,
      logoPath,
      invoiceFooterNote: invoiceFooterNote.trim(),
    });

    setIsSaving(false);

    if (result.ok) {
      setMessage(result.message);
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-night/5 text-night">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">Identité de la boutique</h2>
            <p className="text-xs text-muted">Nom affiché, slogan et emblème officiel.</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="store-name" className="label">
              Nom commercial
            </label>
            <input
              id="store-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={storeName}
              onChange={(event) => setStoreName(event.target.value)}
              className="field"
            />
          </div>

          <div>
            <label htmlFor="store-tagline" className="label">
              Slogan
            </label>
            <input
              id="store-tagline"
              type="text"
              maxLength={240}
              value={tagline}
              onChange={(event) => setTagline(event.target.value)}
              className="field"
            />
          </div>

          <div className="sm:col-span-2">
            <WebpUploader
              value={logoPath}
              onChange={setLogoPath}
              folder="branding"
              label="Emblème de la boutique"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="invoice-footer" className="label">
              Mention en pied de facture
            </label>
            <textarea
              id="invoice-footer"
              rows={2}
              maxLength={400}
              value={invoiceFooterNote}
              onChange={(event) => setInvoiceFooterNote(event.target.value)}
              className="field resize-none"
            />
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-pale text-gold">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              Numéros de règlement
            </h2>
            <p className="text-xs text-muted">
              Dépôt privé Orange Money et MTN Mobile Money affichés au client.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="whatsapp-phone" className="label">
              Numéro WhatsApp de la boutique
            </label>
            <input
              id="whatsapp-phone"
              type="tel"
              required
              value={whatsappPhone}
              onChange={(event) => setWhatsappPhone(event.target.value)}
              className="field"
              placeholder="+237 6XX XX XX XX"
            />
          </div>

          <div>
            <label htmlFor="orange-phone" className="label">
              Numéro Orange Money
            </label>
            <input
              id="orange-phone"
              type="tel"
              required
              value={orangePhone}
              onChange={(event) => setOrangePhone(event.target.value)}
              className="field"
              placeholder="+237 6XX XX XX XX"
            />
          </div>

          <div>
            <label htmlFor="orange-name" className="label">
              Titulaire Orange Money
            </label>
            <input
              id="orange-name"
              type="text"
              maxLength={60}
              value={orangeName}
              onChange={(event) => setOrangeName(event.target.value)}
              className="field"
            />
          </div>

          <div>
            <label htmlFor="mtn-phone" className="label">
              Numéro MTN MoMo
            </label>
            <input
              id="mtn-phone"
              type="tel"
              required
              value={mtnPhone}
              onChange={(event) => setMtnPhone(event.target.value)}
              className="field"
              placeholder="+237 6XX XX XX XX"
            />
          </div>

          <div>
            <label htmlFor="mtn-name" className="label">
              Titulaire MTN MoMo
            </label>
            <input
              id="mtn-name"
              type="text"
              maxLength={60}
              value={mtnName}
              onChange={(event) => setMtnName(event.target.value)}
              className="field"
            />
          </div>
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {message}
        </p>
      )}

      <div className="flex justify-end">
        <button type="submit" disabled={isSaving} className="btn btn-primary btn-md">
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          Enregistrer les paramètres
        </button>
      </div>
    </form>
  );
}
