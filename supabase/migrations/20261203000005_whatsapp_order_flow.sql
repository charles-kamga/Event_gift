-- ============================================================================
-- Migration 000005 : Flux de commande directe vers WhatsApp
-- - Rend delivery_zone_id nullable sur public.orders (commandes hors livraison site)
-- ============================================================================

ALTER TABLE public.orders
  ALTER COLUMN delivery_zone_id DROP NOT NULL;
