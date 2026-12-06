import { formatXAF } from '@/shared/domain/money-xaf';
import { PhoneNumberCM } from '@/shared/domain/phone-cm';

/**
 * Construit un lien wa.me pre-rempli (client ou boutique) conforme a REQ-F-01 et REQ-F-09.
 */
export function buildWhatsAppShareUrl(message: string, targetPhone?: string | null): string {
  const encoded = encodeURIComponent(message);
  if (targetPhone) {
    try {
      const digits = PhoneNumberCM.parse(targetPhone).toWhatsAppDigits();
      return `https://wa.me/${digits}?text=${encoded}`;
    } catch {
      // Fallback vers partage libre si numero non parseable
    }
  }
  return `https://wa.me/?text=${encoded}`;
}

export function buildProductWhatsAppMessage(params: {
  productName: string;
  unitPriceXaf: number;
  productUrl: string;
}): string {
  return [
    'Bonjour ! 🎁',
    `Je suis intéressé(e) par : ${params.productName} (${formatXAF(params.unitPriceXaf)}).`,
    `Lien produit :`,
    params.productUrl,
  ].join('\n');
}

export interface WhatsAppCheckoutItemLine {
  name: string;
  quantity: number;
  unitPriceXaf: number;
  lineTotalXaf: number;
  packagingSummary?: string | null;
}

export function buildWhatsAppCheckoutMessage(params: {
  orderNumber: string;
  items: readonly WhatsAppCheckoutItemLine[];
  totalXaf: number;
  customerName: string;
  wantsDelivery?: boolean;
  customerNote?: string | null;
  trackingUrl?: string | null;
}): string {
  const lines: string[] = [
    'Bonjour ! 🎁',
    `Je souhaite commander les articles suivants (Réf. ${params.orderNumber}) :`,
    '',
  ];

  for (const item of params.items) {
    lines.push(
      `• ${item.quantity} × ${item.name} (${formatXAF(item.unitPriceXaf)}) = ${formatXAF(item.lineTotalXaf)}`
    );
    if (item.packagingSummary) {
      lines.push(`  ↳ Emballage : ${item.packagingSummary}`);
    }
  }

  lines.push('');
  lines.push(`*Total des articles : ${formatXAF(params.totalXaf)}*`);
  lines.push('(Hors emballage et livraison)');
  lines.push('');
  lines.push(`Client : ${params.customerName}`);
  lines.push(
    params.wantsDelivery
      ? 'Livraison souhaitée : Oui (tarif à convenir sur WhatsApp)'
      : 'Livraison souhaitée : Non (retrait sur place)'
  );

  if (params.customerNote && params.customerNote.trim().length > 0) {
    lines.push(`Note : ${params.customerNote.trim()}`);
  }

  // Lien de récapitulatif isole sur sa propre ligne : le lien doit rester
  // intacts et cliquable dans WhatsApp (aucun texte colle a l'URL).
  if (params.trackingUrl) {
    lines.push('Récapitulatif :');
    lines.push(params.trackingUrl);
  }

  lines.push('');
  lines.push('Merci de m’indiquer la suite pour finaliser le règlement.');

  return lines.join('\n');
}

export function buildOrderWhatsAppMessage(params: {
  orderNumber: string;
  totalXaf: number;
  trackingUrl: string;
}): string {
  return [
    `Bonjour ! 🎁`,
    `Récapitulatif de commande ${params.orderNumber}`,
    `Total des articles : ${formatXAF(params.totalXaf)} (hors emballage et livraison)`,
    `Lien récapitulatif :`,
    params.trackingUrl,
  ].join('\n');
}
