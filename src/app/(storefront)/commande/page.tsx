import { redirect } from 'next/navigation';

/**
 * Le flux de commande s'effectue des maintenant dans le panier via le popup
 * de commande (CheckoutModal). La route est conservee uniquement pour
 * rediriger proprement les liens existants (partages, favoris).
 */
export default function CommandePage() {
  redirect('/panier');
}
