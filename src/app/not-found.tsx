import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/35 bg-paper p-2 shadow-2xs">
        <img
          src="/brand/event-gift-emblem-transparent.png"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain"
        />
      </span>
      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-gold-ink">
        Page introuvable · 404
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-night sm:text-4xl">
        Cette adresse ne correspond à aucune pièce
      </h1>
      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted">
        Le lien a peut-être expiré ou été déplacé. Retrouvez l&apos;ensemble de nos cadeaux et
        équipements depuis le catalogue.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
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
