-- ============================================================================
-- Migration Initiale : Vitrine & E-Commerce Dr Kengne (Yaounde, Cameroun)
-- Conformite : DIAG-06, ADR-0002, ADR-0003, ADR-0004, ADR-0005, OWASP ASVS L2
-- Devise : FCFA / XAF (entiers bigint >= 0 uniquement)
-- Stock par defaut : 10 unites (CHECK >= 0)
-- Securite : RLS active sur 100 % des tables public, owner via app_metadata
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES METIER (DIAG-06)
-- ----------------------------------------------------------------------------

-- 1.1 Parametres de la boutique (singleton modifiable par Dr Kengne)
CREATE TABLE public.store_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL DEFAULT 'Boutique Dr Kengne',
  tagline text NOT NULL DEFAULT 'Cadeaux de mariage, electromenager & electronique a Yaounde',
  whatsapp_phone text NOT NULL DEFAULT '+237699000000',
  logo_path text,
  city text NOT NULL DEFAULT 'Yaoundé',
  invoice_footer_note text NOT NULL DEFAULT 'Merci pour votre confiance. Service client WhatsApp disponible a Yaounde.',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.2 Categories du catalogue
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.3 Produits (stock initial par defaut = 10, prix entier XAF)
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  unit_price_xaf bigint NOT NULL CHECK (unit_price_xaf >= 0),
  stock_quantity integer NOT NULL DEFAULT 10 CHECK (stock_quantity >= 0),
  image_path text,
  is_wedding_gift boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.4 Options d'emballage cadeau (0 / 1 500 / 3 000 XAF par defaut)
CREATE TABLE public.packaging_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price_xaf bigint NOT NULL CHECK (price_xaf >= 0),
  supports_gift_message boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.5 Zones de livraison (Yaounde uniquement en V1 : 0 / 2 000 / 3 500 XAF)
CREATE TABLE public.delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  city text NOT NULL DEFAULT 'Yaoundé' CHECK (city IN ('Yaoundé', 'Yaounde')),
  zone_name text NOT NULL,
  neighborhoods_hint text NOT NULL DEFAULT '',
  fee_xaf bigint NOT NULL CHECK (fee_xaf >= 0),
  is_pickup boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.6 Commandes invites (snapshots immuables + hash SHA-256 du tracking_token)
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  tracking_token_hash text NOT NULL UNIQUE,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_email text,
  recipient_name text,
  packaging_option_id uuid REFERENCES public.packaging_options(id) ON DELETE RESTRICT,
  packaging_name_snapshot text NOT NULL DEFAULT 'Aucun emballage cadeau',
  packaging_fee_xaf bigint NOT NULL DEFAULT 0 CHECK (packaging_fee_xaf >= 0),
  gift_message text,
  delivery_zone_id uuid NOT NULL REFERENCES public.delivery_zones(id) ON DELETE RESTRICT,
  delivery_zone_name_snapshot text NOT NULL,
  delivery_address text NOT NULL,
  delivery_fee_xaf bigint NOT NULL CHECK (delivery_fee_xaf >= 0),
  subtotal_xaf bigint NOT NULL CHECK (subtotal_xaf >= 0),
  total_xaf bigint NOT NULL CHECK (
    total_xaf >= 0 AND total_xaf = subtotal_xaf + packaging_fee_xaf + delivery_fee_xaf
  ),
  status text NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (
    status IN (
      'PENDING_PAYMENT',
      'PAID',
      'PAYMENT_FAILED',
      'CANCELLED',
      'IN_PREPARATION',
      'GIFT_WRAPPED',
      'READY_TO_SHIP',
      'SHIPPED',
      'DELIVERED'
    )
  ),
  stock_released boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.7 Lignes de commande (snapshots immuables des produits et prix unitaires XAF)
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name_snapshot text NOT NULL,
  unit_price_xaf bigint NOT NULL CHECK (unit_price_xaf >= 0),
  quantity integer NOT NULL CHECK (quantity >= 1),
  line_total_xaf bigint NOT NULL CHECK (
    line_total_xaf >= 0 AND line_total_xaf = unit_price_xaf * quantity
  )
);

-- 1.8 Tentatives & confirmations de paiement Mobile Money (idempotence stricte)
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  operator text NOT NULL CHECK (operator IN ('ORANGE_MONEY', 'MTN_MOMO')),
  provider text NOT NULL DEFAULT 'NOTCHPAY',
  provider_reference text NOT NULL UNIQUE,
  idempotency_key text NOT NULL UNIQUE,
  payer_phone text NOT NULL,
  amount_xaf bigint NOT NULL CHECK (amount_xaf >= 0),
  status text NOT NULL DEFAULT 'INITIATED' CHECK (
    status IN ('INITIATED', 'PENDING', 'CONFIRMED', 'FAILED', 'EXPIRED')
  ),
  raw_payload jsonb,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.9 Factures numerotees (le PDF est genere a la volee en memoire par pdf-lib)
CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  invoice_number text NOT NULL UNIQUE,
  issued_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. INDEX SUR TOUTES LES CLES ETRANGERES & RECHERCHES CRITIQUES
-- ----------------------------------------------------------------------------

CREATE INDEX idx_products_category_id ON public.products (category_id);
CREATE INDEX idx_products_active_featured ON public.products (is_active, is_featured);
CREATE INDEX idx_orders_packaging_option_id ON public.orders (packaging_option_id);
CREATE INDEX idx_orders_delivery_zone_id ON public.orders (delivery_zone_id);
CREATE INDEX idx_orders_status_created_at ON public.orders (status, created_at DESC);
CREATE INDEX idx_order_items_order_id ON public.order_items (order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items (product_id);
CREATE INDEX idx_payments_order_id ON public.payments (order_id);
CREATE INDEX idx_invoices_order_id ON public.invoices (order_id);

-- ----------------------------------------------------------------------------
-- 3. TRIGGERS DE MISE A JOUR AUTOMATIQUE updated_at
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trg_packaging_options_updated_at
  BEFORE UPDATE ON public.packaging_options
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trg_delivery_zones_updated_at
  BEFORE UPDATE ON public.delivery_zones
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 4. FONCTIONS SQL ATOMIQUES POUR RESERVATION & RESTITUTION DU STOCK (RG-05)
-- ----------------------------------------------------------------------------

-- Reserve atomiquement une liste d'articles [{"product_id":"...","quantity":2}]
-- Verrouille les lignes dans un ordre deterministe (product_id ASC) pour eviter
-- tout interblocage (deadlock) en cas d'achats simultanes.
CREATE OR REPLACE FUNCTION public.reserve_product_stock(p_items jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item record;
  v_updated integer;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'EMPTY_ITEMS';
  END IF;

  FOR v_item IN
    SELECT
      (elem->>'product_id')::uuid AS product_id,
      SUM((elem->>'quantity')::integer) AS total_qty
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY (elem->>'product_id')::uuid
    ORDER BY (elem->>'product_id')::uuid ASC
  LOOP
    IF v_item.total_qty IS NULL OR v_item.total_qty <= 0 THEN
      RAISE EXCEPTION 'INVALID_QUANTITY:%', v_item.product_id;
    END IF;

    UPDATE public.products
    SET stock_quantity = stock_quantity - v_item.total_qty
    WHERE id = v_item.product_id
      AND is_active = true
      AND stock_quantity >= v_item.total_qty;

    GET DIAGNOSTICS v_updated = ROW_COUNT;
    IF v_updated <> 1 THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK:%', v_item.product_id;
    END IF;
  END LOOP;
END;
$$;

-- Restitue atomiquement le stock d'une commande echouee ou annulee (idempotent)
CREATE OR REPLACE FUNCTION public.release_order_stock(p_order_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order_locked uuid;
  v_item record;
BEGIN
  UPDATE public.orders
  SET stock_released = true
  WHERE id = p_order_id
    AND stock_released = false
    AND status IN ('PAYMENT_FAILED', 'CANCELLED')
  RETURNING id INTO v_order_locked;

  IF v_order_locked IS NULL THEN
    RETURN false;
  END IF;

  FOR v_item IN
    SELECT product_id, quantity
    FROM public.order_items
    WHERE order_id = p_order_id
    ORDER BY product_id ASC
  LOOP
    UPDATE public.products
    SET stock_quantity = stock_quantity + v_item.quantity
    WHERE id = v_item.product_id;
  END LOOP;

  RETURN true;
END;
$$;

-- Restreindre strictement l'execution des RPC de stock au role service_role serveur
REVOKE ALL ON FUNCTION public.reserve_product_stock(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_product_stock(jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.release_order_stock(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_order_stock(uuid) TO service_role;

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) SUR 100 % DES TABLES (ADR-0005)
--    Role admin verifie EXCLUSIVEMENT via app_metadata ->> 'role' = 'owner'
-- ----------------------------------------------------------------------------

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packaging_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- 5.1 store_settings : lecture publique, ecriture owner uniquement
CREATE POLICY "store_settings_public_read"
  ON public.store_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "store_settings_owner_write"
  ON public.store_settings FOR ALL
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- 5.2 categories : lecture publique des actives, gestion complete owner
CREATE POLICY "categories_public_read"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "categories_owner_all"
  ON public.categories FOR ALL
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- 5.3 products : lecture publique des actifs, gestion complete owner
CREATE POLICY "products_public_read"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "products_owner_all"
  ON public.products FOR ALL
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- 5.4 packaging_options : lecture publique des actives, gestion complete owner
CREATE POLICY "packaging_options_public_read"
  ON public.packaging_options FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "packaging_options_owner_all"
  ON public.packaging_options FOR ALL
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- 5.5 delivery_zones : lecture publique des actives, gestion complete owner
CREATE POLICY "delivery_zones_public_read"
  ON public.delivery_zones FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "delivery_zones_owner_all"
  ON public.delivery_zones FOR ALL
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- 5.6 orders : AUCUN acces anon ; lecture & mise a jour reservees a owner (Dr Kengne)
CREATE POLICY "orders_owner_select"
  ON public.orders FOR SELECT
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

CREATE POLICY "orders_owner_update"
  ON public.orders FOR UPDATE
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- 5.7 order_items : AUCUN acces anon ; lecture reservee a owner
CREATE POLICY "order_items_owner_select"
  ON public.order_items FOR SELECT
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- 5.8 payments : AUCUN acces anon ; lecture reservee a owner
CREATE POLICY "payments_owner_select"
  ON public.payments FOR SELECT
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- 5.9 invoices : AUCUN acces anon ; lecture reservee a owner
CREATE POLICY "invoices_owner_select"
  ON public.invoices FOR SELECT
  TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
