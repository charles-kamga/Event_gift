-- ============================================================================
-- Migration 20261224000001 : Changement d'identite commerciale vers ELECTROLUX
-- Met a jour les valeurs par defaut et migre de facon idempotente store_settings.
-- ============================================================================

ALTER TABLE public.store_settings
  ALTER COLUMN store_name SET DEFAULT 'ELECTROLUX — Ton cadeau sur mesure',
  ALTER COLUMN orange_money_name SET DEFAULT 'ELECTROLUX',
  ALTER COLUMN mtn_momo_name SET DEFAULT 'ELECTROLUX',
  ALTER COLUMN logo_path SET DEFAULT '/brand/electrolux-logo-transparent.png',
  ALTER COLUMN invoice_footer_note SET DEFAULT 'ELECTROLUX — Ton cadeau sur mesure. Merci pour votre confiance ! Service client WhatsApp (+237 656 83 49 58).';

UPDATE public.store_settings
SET
  store_name = CASE
    WHEN store_name ~* '^(event|wedding)\s*gift(\s*[—–-]\s*ton cadeau sur mesure)?$'
      THEN 'ELECTROLUX — Ton cadeau sur mesure'
    WHEN store_name ~* '^(event|wedding)\s*gift$'
      THEN 'ELECTROLUX'
    ELSE regexp_replace(store_name, '(event|wedding)\s*gift', 'ELECTROLUX', 'gi')
  END,
  orange_money_name = CASE
    WHEN orange_money_name ~* '^(event|wedding)\s*gift$'
      THEN 'ELECTROLUX'
    ELSE orange_money_name
  END,
  mtn_momo_name = CASE
    WHEN mtn_momo_name ~* '^(event|wedding)\s*gift$'
      THEN 'ELECTROLUX'
    ELSE mtn_momo_name
  END,
  logo_path = CASE
    WHEN logo_path IS NULL OR logo_path ~* '^/brand/(event|wedding)-gift-'
      THEN '/brand/electrolux-logo-transparent.png'
    ELSE logo_path
  END,
  invoice_footer_note = regexp_replace(
    invoice_footer_note,
    '(event|wedding)\s*gift',
    'ELECTROLUX',
    'gi'
  ),
  updated_at = now()
WHERE id = 1;
