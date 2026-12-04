-- ============================================================================
-- Migration 0003 : Charte "Wedding Gift", Emballage Matriciel (size_tier x quality),
--                  Livraison Yaounde + Hors-Ville (is_fragile / is_intercity)
--                  & Paiement Depot Prive OM/MoMo + Preuve de Recu
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. STORE_SETTINGS : Numeros prives Orange Money / MTN MoMo & Logo Wedding Gift
-- ----------------------------------------------------------------------------

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS orange_money_phone text NOT NULL DEFAULT '+237699000000',
  ADD COLUMN IF NOT EXISTS orange_money_name text NOT NULL DEFAULT 'Dr KENGNE F. Ange',
  ADD COLUMN IF NOT EXISTS mtn_momo_phone text NOT NULL DEFAULT '+237677000000',
  ADD COLUMN IF NOT EXISTS mtn_momo_name text NOT NULL DEFAULT 'Dr KENGNE F. Ange';

-- ----------------------------------------------------------------------------
-- 2. PRODUCTS : Dimension emballage (size_tier) & blocage interurbain (is_fragile)
-- ----------------------------------------------------------------------------

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS size_tier text NOT NULL DEFAULT 'MEDIUM'
    CHECK (size_tier IN ('SMALL', 'MEDIUM', 'LARGE')),
  ADD COLUMN IF NOT EXISTS is_fragile boolean NOT NULL DEFAULT false;

-- ----------------------------------------------------------------------------
-- 3. PACKAGING_OPTIONS : Grille matricielle (Petit / Moyen / Grand) x Qualite
-- ----------------------------------------------------------------------------

ALTER TABLE public.packaging_options
  ADD COLUMN IF NOT EXISTS price_small_xaf bigint NOT NULL DEFAULT 0 CHECK (price_small_xaf >= 0),
  ADD COLUMN IF NOT EXISTS price_medium_xaf bigint NOT NULL DEFAULT 0 CHECK (price_medium_xaf >= 0),
  ADD COLUMN IF NOT EXISTS price_large_xaf bigint NOT NULL DEFAULT 0 CHECK (price_large_xaf >= 0);

-- ----------------------------------------------------------------------------
-- 4. DELIVERY_ZONES : Yaounde + Hors-Ville (Douala, Bafoussam, Autres villes)
-- ----------------------------------------------------------------------------

ALTER TABLE public.delivery_zones
  DROP CONSTRAINT IF EXISTS delivery_zones_city_check;

ALTER TABLE public.delivery_zones
  ADD COLUMN IF NOT EXISTS is_intercity boolean NOT NULL DEFAULT false;

-- ----------------------------------------------------------------------------
-- 5. ORDERS & ORDER_ITEMS : Statut AWAITING_PAYMENT_VERIFICATION & snapshots
-- ----------------------------------------------------------------------------

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check CHECK (
    status IN (
      'PENDING_PAYMENT',
      'AWAITING_PAYMENT_VERIFICATION',
      'PAID',
      'PAYMENT_FAILED',
      'CANCELLED',
      'IN_PREPARATION',
      'GIFT_WRAPPED',
      'READY_TO_SHIP',
      'SHIPPED',
      'DELIVERED'
    )
  );

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS packaging_quality_snapshot text NOT NULL DEFAULT 'NONE'
    CHECK (packaging_quality_snapshot IN ('NONE', 'STANDARD', 'PREMIUM')),
  ADD COLUMN IF NOT EXISTS has_fragile_items boolean NOT NULL DEFAULT false;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS size_tier_snapshot text NOT NULL DEFAULT 'MEDIUM'
    CHECK (size_tier_snapshot IN ('SMALL', 'MEDIUM', 'LARGE')),
  ADD COLUMN IF NOT EXISTS is_fragile_snapshot boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS packaging_fee_xaf bigint NOT NULL DEFAULT 0 CHECK (packaging_fee_xaf >= 0);

-- ----------------------------------------------------------------------------
-- 6. PAYMENTS : Reference SMS, capture recu WebP (<= 150 Ko), verification admin
-- ----------------------------------------------------------------------------

ALTER TABLE public.payments
  DROP CONSTRAINT IF EXISTS payments_status_check;

ALTER TABLE public.payments
  ADD CONSTRAINT payments_status_check CHECK (
    status IN ('INITIATED', 'PENDING', 'AWAITING_VERIFICATION', 'CONFIRMED', 'FAILED', 'EXPIRED')
  );

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS sms_reference text,
  ADD COLUMN IF NOT EXISTS receipt_image_path text,
  ADD COLUMN IF NOT EXISTS verified_by_owner_at timestamptz;

-- ----------------------------------------------------------------------------
-- 7. BUCKET PRIVE SUPABASE STORAGE POUR REÇUS DE PAIEMENT (WebP <= 150 Ko)
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('payment-receipts', 'payment-receipts', false, 153600, ARRAY['image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "payment_receipts_owner_read" ON storage.objects;
CREATE POLICY "payment_receipts_owner_read"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'payment-receipts'
    AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner')
  );

-- ----------------------------------------------------------------------------
-- 8. MISE A JOUR DES RPC ATOMIQUES POUR NOUVEAUX CHAMPS & VERIFICATION MANUELLE
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_order_with_reserved_stock(
  p_tracking_token_hash text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_recipient_name text,
  p_packaging_option_id uuid,
  p_packaging_quality_snapshot text,
  p_packaging_name_snapshot text,
  p_packaging_fee_xaf bigint,
  p_gift_message text,
  p_delivery_zone_id uuid,
  p_delivery_zone_name_snapshot text,
  p_delivery_address text,
  p_delivery_fee_xaf bigint,
  p_has_fragile_items boolean,
  p_subtotal_xaf bigint,
  p_total_xaf bigint,
  p_initial_status text,
  p_items jsonb
)
RETURNS TABLE (
  order_id uuid,
  order_number text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_seq bigint;
  v_order_number text;
  v_order_id uuid;
  v_item record;
  v_updated integer;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'EMPTY_ITEMS';
  END IF;

  IF p_initial_status NOT IN ('PENDING_PAYMENT', 'AWAITING_PAYMENT_VERIFICATION') THEN
    RAISE EXCEPTION 'INVALID_INITIAL_STATUS';
  END IF;

  IF p_total_xaf <> (p_subtotal_xaf + p_packaging_fee_xaf + p_delivery_fee_xaf) THEN
    RAISE EXCEPTION 'INVALID_TOTAL_INVARIANT';
  END IF;

  -- 1. Reservation atomique du stock en ordre trie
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

  -- 2. Numero de commande unique
  v_seq := nextval('public.order_number_seq');
  v_order_number := 'CMD-' || to_char(now() AT TIME ZONE 'UTC', 'YYYY') || '-' || lpad(v_seq::text, 4, '0');

  -- 3. Insertion commande avec snapshots figes
  INSERT INTO public.orders (
    order_number,
    tracking_token_hash,
    customer_name,
    customer_phone,
    customer_email,
    recipient_name,
    packaging_option_id,
    packaging_quality_snapshot,
    packaging_name_snapshot,
    packaging_fee_xaf,
    gift_message,
    delivery_zone_id,
    delivery_zone_name_snapshot,
    delivery_address,
    delivery_fee_xaf,
    has_fragile_items,
    subtotal_xaf,
    total_xaf,
    status,
    stock_released
  ) VALUES (
    v_order_number,
    p_tracking_token_hash,
    p_customer_name,
    p_customer_phone,
    p_customer_email,
    p_recipient_name,
    p_packaging_option_id,
    p_packaging_quality_snapshot,
    p_packaging_name_snapshot,
    p_packaging_fee_xaf,
    p_gift_message,
    p_delivery_zone_id,
    p_delivery_zone_name_snapshot,
    p_delivery_address,
    p_delivery_fee_xaf,
    p_has_fragile_items,
    p_subtotal_xaf,
    p_total_xaf,
    p_initial_status,
    false
  )
  RETURNING id INTO v_order_id;

  -- 4. Insertion lignes snapshots
  INSERT INTO public.order_items (
    order_id,
    product_id,
    product_name_snapshot,
    size_tier_snapshot,
    is_fragile_snapshot,
    packaging_fee_xaf,
    unit_price_xaf,
    quantity,
    line_total_xaf
  )
  SELECT
    v_order_id,
    (elem->>'product_id')::uuid,
    elem->>'product_name_snapshot',
    COALESCE(elem->>'size_tier_snapshot', 'MEDIUM'),
    COALESCE((elem->>'is_fragile_snapshot')::boolean, false),
    COALESCE((elem->>'packaging_fee_xaf')::bigint, 0),
    (elem->>'unit_price_xaf')::bigint,
    (elem->>'quantity')::integer,
    (elem->>'line_total_xaf')::bigint
  FROM jsonb_array_elements(p_items) AS elem;

  RETURN QUERY SELECT v_order_id, v_order_number;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_payment_and_issue_invoice(
  p_provider_reference text,
  p_expected_amount_xaf bigint,
  p_raw_payload jsonb DEFAULT NULL
)
RETURNS TABLE (
  already_confirmed boolean,
  order_id uuid,
  invoice_id uuid,
  invoice_number text,
  issued_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_payment public.payments%ROWTYPE;
  v_order public.orders%ROWTYPE;
  v_invoice public.invoices%ROWTYPE;
  v_inv_seq bigint;
  v_inv_num text;
BEGIN
  SELECT * INTO v_payment
  FROM public.payments
  WHERE provider_reference = p_provider_reference
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = v_payment.order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_payment.status = 'CONFIRMED' THEN
    SELECT * INTO v_invoice
    FROM public.invoices
    WHERE invoices.order_id = v_order.id;

    IF FOUND THEN
      RETURN QUERY SELECT true, v_order.id, v_invoice.id, v_invoice.invoice_number, v_invoice.issued_at;
      RETURN;
    END IF;
  END IF;

  IF p_expected_amount_xaf IS NOT NULL AND (
    v_payment.amount_xaf <> p_expected_amount_xaf OR v_order.total_xaf <> p_expected_amount_xaf
  ) THEN
    RAISE EXCEPTION 'AMOUNT_MISMATCH:%:%', v_order.total_xaf, p_expected_amount_xaf;
  END IF;

  IF v_order.status NOT IN ('PENDING_PAYMENT', 'AWAITING_PAYMENT_VERIFICATION') THEN
    RAISE EXCEPTION 'INVALID_ORDER_STATE_FOR_PAYMENT:%', v_order.status;
  END IF;

  UPDATE public.payments
  SET
    status = 'CONFIRMED',
    confirmed_at = now(),
    verified_by_owner_at = CASE
      WHEN v_order.status = 'AWAITING_PAYMENT_VERIFICATION' THEN now()
      ELSE verified_by_owner_at
    END,
    raw_payload = COALESCE(p_raw_payload, raw_payload)
  WHERE id = v_payment.id;

  UPDATE public.orders
  SET status = 'PAID'
  WHERE id = v_order.id;

  v_inv_seq := nextval('public.invoice_number_seq');
  v_inv_num := 'FAC-' || to_char(now() AT TIME ZONE 'UTC', 'YYYY') || '-' || lpad(v_inv_seq::text, 4, '0');

  INSERT INTO public.invoices (order_id, invoice_number)
  VALUES (v_order.id, v_inv_num)
  ON CONFLICT (order_id) DO NOTHING;

  SELECT * INTO v_invoice
  FROM public.invoices
  WHERE invoices.order_id = v_order.id;

  RETURN QUERY SELECT false, v_order.id, v_invoice.id, v_invoice.invoice_number, v_invoice.issued_at;
END;
$$;

REVOKE ALL ON FUNCTION public.create_order_with_reserved_stock(
  text, text, text, text, text, uuid, text, text, bigint, text, uuid, text, text, bigint, boolean, bigint, bigint, text, jsonb
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_with_reserved_stock(
  text, text, text, text, text, uuid, text, text, bigint, text, uuid, text, text, bigint, boolean, bigint, bigint, text, jsonb
) TO service_role;

REVOKE ALL ON FUNCTION public.confirm_payment_and_issue_invoice(text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_payment_and_issue_invoice(text, bigint, jsonb) TO service_role;
