import Link from 'next/link';
import { ArrowLeft, Gift } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-pale text-gold">
        <Gift className="h-8 w-8" aria-hidden="true" />
      </span>
      <p className="eyebrow mt-6">Erreur 404</p>
      <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-night">
        Cette page n&apos;existe pas
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        Le lien est peut-être incomplet ou la page a été déplacée. Retrouvez nos cadeaux et
        appareils depuis le catalogue.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="btn btn-primary btn-md">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour à l&apos;accueil
        </Link>
        <Link href="/catalogue" className="btn btn-outline btn-md">
          Voir le catalogue
        </Link>
      </div>
    </div>
  );
}
