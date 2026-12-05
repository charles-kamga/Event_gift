import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, MessageCircle, Package } from 'lucide-react';
import { getPublicOrderByToken } from '@/modules/ordering/ordering.service';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';
import { formatXAF } from '@/shared/domain/money-xaf';
import { ORDER_STATUS_META } from '@/shared/domain/order-state';
import { buildOrderWhatsAppMessage, buildWhatsAppShareUrl } from '@/shared/whatsapp/links';
import { getAppBaseUrl } from '@/shared/supabase/config';

interface TrackingPageProps {
  params: Promise<{ token: string }>;
}

export default async function TrackingPage({ params }: TrackingPageProps) {
  const { token } = await params;
  const [order, settings] = await Promise.all([
    getPublicOrderByToken(token),
    getCachedStoreSettings(),
  ]);

  if (!order) {
    notFound();
  }

  const status = ORDER_STATUS_META[order.status];
  const trackingUrl = `${getAppBaseUrl()}/suivi/${token}`;
  const whatsappUrl = buildWhatsAppShareUrl(
    buildOrderWhatsAppMessage({
      orderNumber: order.orderNumber,
      totalXaf: order.totalXaf,
      trackingUrl,
    }),
    settings.whatsappPhone
  );

  const isPaid = ['PAID', 'IN_PREPARATION', 'GIFT_WRAPPED', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED'].includes(order.status);

  return (
    <div className="container-page py-12 sm:py-16">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-night">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour à la boutique
      </Link>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted">Commande</p>
                <h1 className="mt-1 font-serif text-3xl font-semibold text-night">
                  {order.orderNumber}
                </h1>
              </div>
              <span
                className={`badge ${
                  isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}
              >
                {isPaid ? (
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Clock className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                )}
                {status.label}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{status.description}</p>
            <p className="mt-4 text-xs text-muted">
              Créée le{' '}
              {new Date(order.createdAt).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="card p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-ink">Articles</h2>
            <ul className="mt-4 divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-night">
                      <Package className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink">{item.productNameSnapshot}</p>
                      <p className="text-xs text-muted">
                        {item.quantity} × {formatXAF(item.unitPriceXaf)}
                      </p>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                    {formatXAF(item.lineTotalXaf)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-sm font-semibold text-ink">Total articles</span>
              <span className="text-2xl font-bold text-night tabular-nums">
                {formatXAF(order.totalXaf)}
              </span>
            </div>
            <p className="mt-2 text-xs text-muted">
              Hors emballage cadeau et livraison, à confirmer sur WhatsApp.
            </p>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-6">
            <h2 className="font-serif text-xl font-semibold text-ink">Vos coordonnées</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">Client</dt>
                <dd className="mt-0.5 font-medium text-ink">{order.customerName}</dd>
              </div>
              {order.customerPhone && (
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted">Téléphone</dt>
                  <dd className="mt-0.5 font-medium text-ink">{order.customerPhone}</dd>
                </div>
              )}
              {order.giftMessage && (
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted">Note</dt>
                  <dd className="mt-0.5 text-ink">{order.giftMessage}</dd>
                </div>
              )}
            </dl>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-gold btn-md w-full"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Suivre sur WhatsApp
          </a>
        </aside>
      </div>
    </div>
  );
}
