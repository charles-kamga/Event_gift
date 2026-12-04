-- ============================================================================
-- Migration 0004 : Ouverture aux Cadeaux d'Evenements en General (Event Gift)
-- Preserve l'integralite des colonnes, contraintes financieres XAF et RLS.
-- ============================================================================

ALTER TABLE public.store_settings
  ALTER COLUMN tagline SET DEFAULT 'Produits au meilleur prix, emballage soigné & livraison partout où vous êtes',
  ALTER COLUMN logo_path SET DEFAULT '/brand/event-gift-logo-transparent.png';

COMMENT ON COLUMN public.products.is_wedding_gift IS
  'Indique si le produit est mis en avant dans la selection Idees Cadeaux & Evenements (mariages, anniversaires, naissances, cremailleres, fetes). Colonne conservee sous ce nom pour compatibilite ascendante.';

-- Mise a jour douce des valeurs initiales uniquement si elles sont restees aux valeurs seed precedentes
UPDATE public.store_settings
SET
  store_name = 'Event Gift — Ton cadeau sur mesure',
  logo_path = '/brand/event-gift-logo-transparent.png',
  invoice_footer_note = REPLACE(invoice_footer_note, 'Wedding Gift — Ton cadeau sur mesure', 'Event Gift — Ton cadeau sur mesure'),
  updated_at = now()
WHERE id = 1
  AND store_name = 'Wedding Gift — Ton cadeau sur mesure';

UPDATE public.categories
SET
  name = 'Cadeaux d''Événements & Coffrets',
  slug = 'cadeaux-evenements',
  description = 'Sélections raffinées prêtes à offrir pour mariages, anniversaires, naissances, crémaillères et fêtes.'
WHERE slug = 'cadeaux-de-mariage';

UPDATE public.packaging_options
SET
  name = 'Emballage Premium Prestige + Carte de vœux',
  description = 'Papier nacré Or Prestige, nœud satiné et carte de vœux personnalisée pour votre événement.'
WHERE code = 'PREMIUM'
  AND name = 'Emballage Premium Mariage + Carte message';
