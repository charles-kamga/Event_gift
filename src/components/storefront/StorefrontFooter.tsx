import React from 'react';
import Link from 'next/link';
import { MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import type { StoreSettingsDTO } from '@/shared/types/commerce';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

export interface StorefrontFooterProps {
  settings: StoreSettingsDTO;
}

export function StorefrontFooter({ settings }: StorefrontFooterProps) {
  const whatsappUrl = buildWhatsAppShareUrl(
    `Bonjour ! 🎁 J'ai une question concernant une commande.`,
    settings.whatsappPhone
  );

  return (
    <footer className="mt-16 border-t border-brand-night-hover bg-brand-night text-stone-100">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Identité */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1 ring-1 ring-brand-gold/60">
                <img
                  src="/brand/event-gift-emblem-transparent.png"
                  alt={settings.storeName}
                  className="h-full w-full object-contain"
                />
              </div>
              <h2 className="text-base font-bold text-white">
                {settings.storeName}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-stone-200">
              {settings.tagline}
            </p>
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-gold-light">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {settings.city} &amp; expéditions Cameroun
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-brand-gold-light">
              Boutique
            </h3>
            <ul className="space-y-1 text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center text-stone-200 transition-colors hover:text-white"
                >
                  Accueil
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogue"
                  className="inline-flex min-h-[44px] items-center text-stone-200 transition-colors hover:text-white"
                >
                  Tout le catalogue
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogue?evenement=1"
                  className="inline-flex min-h-[44px] items-center text-stone-200 transition-colors hover:text-white"
                >
                  Idées Cadeaux &amp; Événements
                </Link>
              </li>
              <li>
                <Link
                  href="/panier"
                  className="inline-flex min-h-[44px] items-center text-stone-200 transition-colors hover:text-white"
                >
                  Mon panier
                </Link>
              </li>
            </ul>
          </div>

          {/* Fonctionnement commande */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-brand-gold-light">
              Comment commander ?
            </h3>
            <ol className="space-y-2 text-sm text-stone-200">
              <li>1. Ajoutez vos articles à votre liste.</li>
              <li>2. Vérifiez votre total en FCFA.</li>
              <li>3. Cliquez sur le bouton WhatsApp pour régler avec l’équipe Event Gift.</li>
            </ol>
          </div>

          {/* Contact WhatsApp */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-brand-gold-light">
              Contact &amp; Règlement
            </h3>
            <p className="text-xs leading-relaxed text-stone-200">
              Toute commande est résumée automatiquement puis transmise sur le WhatsApp de Dr
              Event Gift pour finaliser le règlement.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 text-sm font-bold text-white transition-colors hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp : {settings.whatsappPhone}
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 text-xs text-stone-300 sm:flex-row sm:items-center">
          <p>{settings.invoiceFooterNote}</p>
          <div className="flex items-center gap-4">
            <span>© {new Date().getFullYear()} {settings.storeName}</span>
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center gap-1 text-stone-300 transition-colors hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
