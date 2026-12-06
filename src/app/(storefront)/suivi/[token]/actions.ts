'use server';

import { verifyAdminPassword } from '@/modules/admin/admin-auth';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';
import { getPublicOrderByToken } from '@/modules/ordering/ordering.service';
import type { PublicOrderDTO } from '@/shared/types/commerce';

export type UnlockRecapResult =
  | { ok: true; order: PublicOrderDTO; whatsappPhone: string }
  | { ok: false; error: string };

/**
 * Verifie le mot de passe administrateur a chaque ouverture de la page recapitulatif
 * sans creer ni lire aucune session persistante.
 */
export async function unlockRecapOrderAction(
  token: string,
  password: string
): Promise<UnlockRecapResult> {
  if (!verifyAdminPassword(password)) {
    return {
      ok: false,
      error: 'Mot de passe administrateur incorrect ou non configuré.',
    };
  }

  const [order, settings] = await Promise.all([
    getPublicOrderByToken(token),
    getCachedStoreSettings(),
  ]);

  if (!order) {
    return {
      ok: false,
      error: 'Commande introuvable pour ce lien récapitulatif.',
    };
  }

  return {
    ok: true,
    order,
    whatsappPhone: settings.whatsappPhone,
  };
}
