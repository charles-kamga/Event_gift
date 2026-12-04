import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold tracking-wide text-amber-900">
        Page introuvable · 404
      </span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900">
        Cette page n&apos;existe pas ou le lien est invalide
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600">
        Vérifiez l&apos;adresse reçue sur WhatsApp ou retournez parcourir notre catalogue de
        cadeaux d&apos;événements, d&apos;électroménager et de high-tech à Yaoundé.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#01255F] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#011b47]"
        >
          Retour à l&apos;accueil
        </Link>
        <Link
          href="/catalogue"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-300 bg-white px-6 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50"
        >
          Voir le catalogue
        </Link>
      </div>
    </div>
  );
}
