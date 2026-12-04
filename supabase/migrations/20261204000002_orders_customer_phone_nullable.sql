-- ----------------------------------------------------------------------------
-- Suppression du champ telephone client du flux de commande
-- ----------------------------------------------------------------------------
-- Decision metier : le client n'indique plus son numero au checkout ; le
-- vendeur voit de toute facon le numero WhatsApp de l'expediteur dans la
-- conversation. La colonne customer_phone est rendue NULLE :
-- - les nouvelles commandes WhatsApp inserent NULL,
-- - les commandes existantes conservent leur numero historique (lecture
--   conditionnelle dans le back-office et les documents).
-- ----------------------------------------------------------------------------

ALTER TABLE public.orders
  ALTER COLUMN customer_phone DROP NOT NULL;

-- La fonction create_order_with_reserved_stock (reecrite par la migration
-- 20261204000001) reste compatible : p_customer_phone est un parametre
-- nullable et l'insertion se fait apres la liberation de la contrainte
-- NOT NULL effectuee ci-dessus.
