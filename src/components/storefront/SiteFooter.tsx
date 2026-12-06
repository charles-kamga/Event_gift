import Link from 'next/link';
import { MapPin, MessageCircle } from 'lucide-react';
import type { StoreSettingsDTO } from '@/shared/types/commerce';

interface SiteFooterProps {
  settings: StoreSettingsDTO;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const shortName = settings.storeName.split('—')[0]?.trim() || 'Event Gift';
  const cleanPhone = settings.whatsappPhone.replace(/\D/g, '');

  return (
    <footer className="mt-16 border-t border-line bg-night-deep text-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:py-16">
        <div className="space-y-4 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1">
              <img
                src="/brand/event-gift-emblem-transparent.png"
                alt=""
                aria-hidden="true"
                className="h-8 w-8 object-contain"
              />
            </span>
            <div>
              <p className="font-display text-xl font-semibold leading-tight text-white">
                {shortName}
              </p>
              <p className="text-xs text-gold-soft">Ton cadeau sur mesure</p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-white/70">
            Cadeaux de mariage, anniversaires, crémaillères, électroménager et high-tech
            sélectionnés à {settings.city}.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gold-soft">
            Navigation
          </h2>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li>
              <Link href="/" className="hover:text-white">
                Accueil
              </Link>
            </li>
            <li>
              <Link href="/catalogue" className="hover:text-white">
                Tout le catalogue
              </Link>
            </li>
            <li>
              <Link href="/catalogue?evenement=1" className="hover:text-white">
                Idées cadeaux
              </Link>
            </li>
            <li>
              <Link href="/panier" className="hover:text-white">
                Mon panier
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gold-soft">
            Services boutique
          </h2>
          <ul className="space-y-2.5 text-sm text-white/75">
            <li>Tarifs affichés en FCFA entiers</li>
            <li>Emballage cadeau Standard ou Prestige + carte</li>
            <li>Retrait ou livraison à {settings.city} &amp; expédition Cameroun</li>
            <li>Confirmation &amp; règlement uniquement après échange sur WhatsApp</li>
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gold-soft">
            Nous joindre
          </h2>
          <a
            href={`https://wa.me/${cleanPhone}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-md w-full sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {settings.whatsappPhone}
          </a>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-white/70">
            <MapPin className="h-4 w-4 shrink-0 text-gold-soft" aria-hidden="true" />
            {settings.city}, Cameroun
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 pb-20 text-xs text-white/55 sm:flex-row md:pb-5">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. Tous droits réservés.
          </p>
          <Link href="/admin" className="py-1 hover:text-gold-soft">
            Espace administration
          </Link>
        </div>
      </div>
    </footer>
  );
}
