import Link from 'next/link';
import { MessageCircle, Truck, Gift, ShieldCheck } from 'lucide-react';
import type { StoreSettingsDTO } from '@/shared/types/commerce';

interface SiteFooterProps {
  settings: StoreSettingsDTO;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  return (
    <footer className="mt-20 border-t border-line bg-night-deep text-white">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white p-1">
              <img
                src={settings.logoPath || '/brand/event-gift-logo-transparent.png'}
                alt={settings.storeName}
                className="h-9 w-9 object-contain"
              />
            </span>
            <span className="font-display text-lg font-semibold">{settings.storeName}</span>
          </div>
          <p className="text-sm leading-relaxed text-white/70">
            Cadeaux d&apos;événements, électroménager et high-tech sélectionnés avec soin à
            Yaoundé. Emballage soigné et livraison partout où vous êtes.
          </p>
        </div>

        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            Boutique
          </h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li>
              <Link href="/" className="transition-colors hover:text-gold">
                Accueil
              </Link>
            </li>
            <li>
              <Link href="/catalogue" className="transition-colors hover:text-gold">
                Tout le catalogue
              </Link>
            </li>
            <li>
              <Link href="/catalogue?evenement=1" className="transition-colors hover:text-gold">
                Idées cadeaux
              </Link>
            </li>
            <li>
              <Link href="/panier" className="transition-colors hover:text-gold">
                Mon panier
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            Nos engagements
          </h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gold-soft" aria-hidden="true" />
              Produits au meilleur prix
            </li>
            <li className="flex items-center gap-2">
              <Gift className="h-4 w-4 text-gold-soft" aria-hidden="true" />
              Emballage soigné sur mesure
            </li>
            <li className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-gold-soft" aria-hidden="true" />
              Livraison Yaoundé &amp; hors-ville
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            Contact &amp; règlement
          </h3>
          <a
            href={`https://wa.me/${settings.whatsappPhone.replace(/\D/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-white transition-colors hover:text-gold"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp : {settings.whatsappPhone}
          </a>
          <p className="mt-3 text-sm text-white/60">{settings.city}, Cameroun</p>
          <p className="mt-1 text-sm text-white/60">
            Paiement Orange Money &amp; MTN MoMo
          </p>
          <p className="mt-1 text-sm text-white/60">
            Dépôt privé + preuve de reçu
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-white/50 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. Tous droits réservés.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="transition-colors hover:text-gold">
              Administration
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}