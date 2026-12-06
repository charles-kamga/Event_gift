import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

/**
 * La gestion des emballages et tarifs de livraison est désactivée dans l'administration :
 * ces montants sont convenus sur WhatsApp et saisis par produit au récapitulatif PDF.
 */
export default function AdminServicesPage() {
  redirect('/admin');
}
