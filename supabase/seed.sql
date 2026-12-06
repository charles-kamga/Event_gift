-- ============================================================================
-- Jeu de Donnees Initial (Seed) : Event Gift — Ton cadeau sur mesure
-- Boutique Event Gift (Yaounde & expeditions Cameroun)
-- ============================================================================

-- 1. Parametres de la boutique (charte Event Gift)
INSERT INTO public.store_settings (
  id,
  store_name,
  tagline,
  whatsapp_phone,
  orange_money_phone,
  orange_money_name,
  mtn_momo_phone,
  mtn_momo_name,
  logo_path,
  city,
  invoice_footer_note
) VALUES (
  1,
  'Event Gift — Ton cadeau sur mesure',
  'Produits au meilleur prix, emballage soigné & livraison partout où vous êtes',
  '+237656834958',
  '+237699000000',
  'Event Gift',
  '+237677000000',
  'Event Gift',
  '/brand/event-gift-logo-transparent.png',
  'Yaoundé',
  'Event Gift — Ton cadeau sur mesure. Merci pour votre confiance ! Service client WhatsApp (+237 656 83 49 58).'
)
ON CONFLICT (id) DO UPDATE SET
  store_name = EXCLUDED.store_name,
  tagline = EXCLUDED.tagline,
  whatsapp_phone = EXCLUDED.whatsapp_phone,
  orange_money_phone = EXCLUDED.orange_money_phone,
  orange_money_name = EXCLUDED.orange_money_name,
  mtn_momo_phone = EXCLUDED.mtn_momo_phone,
  mtn_momo_name = EXCLUDED.mtn_momo_name,
  logo_path = EXCLUDED.logo_path,
  city = EXCLUDED.city,
  invoice_footer_note = EXCLUDED.invoice_footer_note;

-- 2. Categories
INSERT INTO public.categories (id, name, slug, description, display_order, is_active) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Cadeaux d''Événements & Coffrets', 'cadeaux-evenements', 'Sélections raffinées prêtes à offrir pour mariages, anniversaires, naissances, crémaillères et fêtes.', 1, true),
  ('11111111-1111-4111-8111-111111111102', 'Électroménager Cuisine', 'electromenager-cuisine', 'Réfrigérateurs, Air Fryers, blenders et machines à café pour équiper la maison.', 2, true),
  ('11111111-1111-4111-8111-111111111103', 'Électronique & High-Tech', 'electronique-high-tech', 'Téléviseurs Smart LED, ordinateurs portables, smartphones et écouteurs sans fil.', 3, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

-- 3. Grille matricielle d'emballage cadeau (Petit / Moyen / Grand x Aucun / Standard / Premium)
INSERT INTO public.packaging_options (
  id,
  code,
  name,
  description,
  price_xaf,
  price_small_xaf,
  price_medium_xaf,
  price_large_xaf,
  supports_gift_message,
  display_order,
  is_active
) VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'NONE',
    'Aucun emballage cadeau',
    'Article livré dans son carton d''origine neuf et scellé.',
    0, 0, 0, 0,
    false, 1, true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'STANDARD',
    'Emballage Standard',
    'Papier cadeau soigné Bleu Nuit & Or et ruban satiné (tarif ajusté au gabarit de chaque article).',
    2000, 1000, 2000, 3500,
    true, 2, true
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'PREMIUM',
    'Emballage Premium Prestige + Carte de vœux',
    'Papier nacré Or Prestige, nœud satiné et carte de vœux personnalisée pour votre événement.',
    3500, 2000, 3500, 6000,
    true, 3, true
  )
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_xaf = EXCLUDED.price_xaf,
  price_small_xaf = EXCLUDED.price_small_xaf,
  price_medium_xaf = EXCLUDED.price_medium_xaf,
  price_large_xaf = EXCLUDED.price_large_xaf,
  supports_gift_message = EXCLUDED.supports_gift_message,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

-- 4. Zones de livraison (Yaounde + Hors-Ville Douala, Bafoussam, Autres villes)
INSERT INTO public.delivery_zones (
  id,
  code,
  city,
  zone_name,
  neighborhoods_hint,
  fee_xaf,
  is_pickup,
  is_intercity,
  display_order,
  is_active
) VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    'PICKUP',
    'Yaoundé',
    'Retrait sur place (Yaoundé)',
    'Point de retrait communiqué après validation sur WhatsApp (tous produits y compris fragiles)',
    0, true, false, 1, true
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'YAOUNDE_CENTRAL',
    'Yaoundé',
    'Yaoundé — Zone Centrale',
    'Bastos, Centre-ville, Ngoa-Ekelle, Mokolo, Briqueterie, Essos, Mvog-Ada, Omnisports',
    2000, false, false, 2, true
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'YAOUNDE_PERIPHERY',
    'Yaoundé',
    'Yaoundé — Périphérie',
    'Odza, Simbock, Mendong, Biyem-Assi, Nkolbisson, Etoudi, Messassi, Olembe, Ekounou',
    3500, false, false, 3, true
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    'DOUALA',
    'Douala',
    'Douala (Expédition interurbaine)',
    'Akwa, Bonanjo, Bonapriso, Bonamoussadi, Makepe, Logpom, Ndokotti (articles non fragiles)',
    6000, false, true, 4, true
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    'BAFOUSSAM',
    'Bafoussam',
    'Bafoussam & Ouest (Expédition interurbaine)',
    'Centre-ville, Tamdja, Djeleng, Kamkop, Banengo (articles non fragiles)',
    7500, false, true, 5, true
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    'OTHER_CITIES',
    'Cameroun',
    'Autres villes du Cameroun (Kribi, Garoua, Bamenda…)',
    'Expédition par agence partenaire selon ville (articles non fragiles uniquement)',
    9000, false, true, 6, true
  )
ON CONFLICT (code) DO UPDATE SET
  city = EXCLUDED.city,
  zone_name = EXCLUDED.zone_name,
  neighborhoods_hint = EXCLUDED.neighborhoods_hint,
  fee_xaf = EXCLUDED.fee_xaf,
  is_pickup = EXCLUDED.is_pickup,
  is_intercity = EXCLUDED.is_intercity,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

-- 5. Les 14 produits du catalogue Event Gift (stock initial = 10, size_tier, is_fragile)
DELETE FROM public.products
WHERE slug NOT IN (
  'televiseur-smart-led-43-full-hd',
  'friteuse-sans-huile-air-fryer-xxl-6l',
  'mixeur-blender-haute-puissance-15l',
  'refrigerateur-double-porte-250l',
  'laptop-pro-15-6-pouces',
  'ecouteurs-sans-fil-bluetooth',
  'smartphone-128go-double-sim',
  'machine-a-cafe-expresso-inox',
  'montre-classique-bicolore-or-acier',
  'service-de-table-porcelaine-18-pieces-or-blanc',
  'coffret-trio-parfums-luxe-prestige',
  'four-micro-ondes-compact-20l',
  'bouilloire-electrique-verre-inox-1-7l',
  'montre-connectee-smartwatch-sport-sante'
);

INSERT INTO public.products (
  id,
  category_id,
  name,
  slug,
  description,
  unit_price_xaf,
  stock_quantity,
  size_tier,
  is_fragile,
  image_path,
  is_wedding_gift,
  is_featured,
  is_active
) VALUES
  (
    '44444444-4444-4444-8444-444444444401',
    '11111111-1111-4111-8111-111111111103',
    'Téléviseur Smart LED 43" Full HD',
    'televiseur-smart-led-43-full-hd',
    'Écran bord fin Full HD 43 pouces, Wi-Fi intégré, 2 HDMI, 2 USB et son clair pour le salon. Article fragile livré avec soin exclusivement à Yaoundé.',
    145000, 10, 'LARGE', true, '/products/televiseur-smart-led.webp', true, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '11111111-1111-4111-8111-111111111102',
    'Friteuse Sans Huile Air Fryer XXL 6L',
    'friteuse-sans-huile-air-fryer-xxl-6l',
    'Cuisine saine et croustillante grâce à la circulation d''air chaud 360°, panier antiadhésif 6L et panneau digital tactile.',
    55000, 10, 'MEDIUM', false, '/products/air-fryer-xxl.webp', true, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    '11111111-1111-4111-8111-111111111102',
    'Mixeur Blender Haute Puissance 1.5L',
    'mixeur-blender-haute-puissance-15l',
    'Blender 800W avec bol gradué 1,5L et moulin à épices intégré. Classique incontournable à offrir pour un mariage, une crémaillère ou un anniversaire.',
    35000, 10, 'MEDIUM', false, '/products/blender-haute-puissance.webp', true, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444404',
    '11111111-1111-4111-8111-111111111102',
    'Réfrigérateur Double Porte No-Frost 250L',
    'refrigerateur-double-porte-250l',
    'Réfrigérateur-congélateur économique classe A+, finition inox moderne 250L. Article volumineux & fragile livré exclusivement à Yaoundé.',
    235000, 10, 'LARGE', true, '/products/refrigerateur-double-porte.webp', true, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444405',
    '11111111-1111-4111-8111-111111111103',
    'Ordinateur Portable Laptop Pro 15.6" (SSD 512 Go)',
    'laptop-pro-15-6-pouces',
    'Laptop polyvalent écran Full HD 15,6", 16 Go RAM, SSD 512 Go rapide et autonomie longue durée pour travail et études.',
    245000, 10, 'MEDIUM', false, '/products/laptop-pro.webp', true, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444406',
    '11111111-1111-4111-8111-111111111103',
    'Écouteurs Sans Fil Bluetooth Pro + Boîtier',
    'ecouteurs-sans-fil-bluetooth',
    'Écouteurs intra-auriculaires Bluetooth 5.3 avec réduction de bruit active, son cristallin et boîtier de charge compact.',
    22000, 10, 'SMALL', false, '/products/ecouteurs-sans-fil.webp', true, false, true
  ),
  (
    '44444444-4444-4444-8444-444444444407',
    '11111111-1111-4111-8111-111111111103',
    'Smartphone 128 Go Double SIM (Écran 6.6")',
    'smartphone-128go-double-sim',
    'Smartphone fluide 128 Go de stockage, appareil photo haute définition, batterie 5000 mAh et charge rapide USB-C.',
    115000, 10, 'SMALL', false, '/products/smartphone-128go.webp', true, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444408',
    '11111111-1111-4111-8111-111111111101',
    'Machine à Café Expresso Inox 15 Bars',
    'machine-a-cafe-expresso-inox',
    'Machine expresso & cappuccino avec buse vapeur inox et pompe 15 bars. Un cadeau raffiné prêt à offrir pour toute grande occasion.',
    68000, 10, 'MEDIUM', false, '/products/machine-cafe-expresso.webp', true, false, true
  ),
  (
    '44444444-4444-4444-8444-444444444409',
    '11111111-1111-4111-8111-111111111101',
    'Montre Classique Bicolore Or & Acier',
    'montre-classique-bicolore-or-acier',
    'Montre chronographe élégante finition acier et doré, cadran texturé avec dateur. Idée cadeau intemporelle pour mariage, anniversaire ou remise de diplôme.',
    38000, 10, 'SMALL', false, '/products/coffret-montre-classique.webp', true, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444410',
    '11111111-1111-4111-8111-111111111101',
    'Service de Table Porcelaine 18 Pièces Or & Blanc',
    'service-de-table-porcelaine-18-pieces-or-blanc',
    'Service de réception en porcelaine blanche bordée or, idéal pour les dîners de fête, mariages et crémaillères. Article fragile livré exclusivement à Yaoundé.',
    48000, 10, 'MEDIUM', true, '/products/service-table-porcelaine.webp', true, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444411',
    '11111111-1111-4111-8111-111111111101',
    'Coffret Trio Parfums Luxe Prestige',
    'coffret-trio-parfums-luxe-prestige',
    'Coffret cadeau de trois eaux de parfum aux notes ambrées et florales dans un écrin doré. Flacons en verre fragiles livrés avec soin à Yaoundé.',
    32000, 10, 'SMALL', true, '/products/coffret-parfum-bougie.webp', true, false, true
  ),
  (
    '44444444-4444-4444-8444-444444444412',
    '11111111-1111-4111-8111-111111111102',
    'Four Micro-Ondes Compact 20L',
    'four-micro-ondes-compact-20l',
    'Four micro-ondes 20L pratique avec minuterie précise, fonction décongélation et plateau tournant en verre. Article fragile livré à Yaoundé.',
    65000, 10, 'LARGE', true, '/products/four-micro-ondes-digital.webp', true, false, true
  ),
  (
    '44444444-4444-4444-8444-444444444413',
    '11111111-1111-4111-8111-111111111102',
    'Bouilloire Électrique Verre & Inox 1.7L',
    'bouilloire-electrique-verre-inox-1-7l',
    'Bouilloire sans fil 1,7L à corps gradué et base inox rotative 360°, arrêt automatique et résistance rapide 2200W.',
    18500, 10, 'SMALL', false, '/products/bouilloire-electrique-inox.webp', true, false, true
  ),
  (
    '44444444-4444-4444-8444-444444444414',
    '11111111-1111-4111-8111-111111111103',
    'Montre Connectée Smartwatch Sport & Santé',
    'montre-connectee-smartwatch-sport-sante',
    'Montre connectée écran tactile couleur AMOLED, suivi cardiaque, podomètre, notifications appels/messages et autonomie longue durée.',
    35000, 10, 'SMALL', false, '/products/montre-connectee-smartwatch.webp', true, true, true
  )
ON CONFLICT (id) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  unit_price_xaf = EXCLUDED.unit_price_xaf,
  size_tier = EXCLUDED.size_tier,
  is_fragile = EXCLUDED.is_fragile,
  image_path = EXCLUDED.image_path,
  is_wedding_gift = EXCLUDED.is_wedding_gift,
  is_featured = EXCLUDED.is_featured,
  is_active = EXCLUDED.is_active;
