-- ============================================================================
-- Migration 0002 : Transactions Atomiques Commandes/Paiements, Sequences,
--                  Bucket Storage WebP (<= 200 Ko) & Politiques RLS Raffinees
-- Corrige : [BLOQUANT-05], [MAJEUR-03], [MAJEUR-04], [MINEUR-02]
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SEQUENCES DETERMINISTES (elimine toute collision COUNT(*)+1 sous concurrence)
-- ----------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.invoice_number_seq START WITH 1 INCREMENT BY 1;

-- ----------------------------------------------------------------------------
-- 2. RPC ATOMIQUE : CREATION COMMANDE + RESERVATION STOCK + SNAPSHOTS (RG-05)
--    Stock, sequence, orders et order_items dans UNE SEULE transaction SQL.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_order_with_reserved_stock(
  p_tracking_token_hash text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_recipient_name text,
  p_packaging_option_id uuid,
  p_packaging_name_snapshot text,
  p_packaging_fee_xaf bigint,
  p_gift_message text,
  p_delivery_zone_id uuid,
  p_delivery_zone_name_snapshot text,
  p_delivery_address text,
  p_delivery_fee_xaf bigint,
  p_subtotal_xaf bigint,
  p_total_xaf bigint,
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

  IF p_total_xaf <> (p_subtotal_xaf + p_packaging_fee_xaf + p_delivery_fee_xaf) THEN
    RAISE EXCEPTION 'INVALID_TOTAL_INVARIANT';
  END IF;

  -- 1. Reservation atomique du stock en ordre trie (zero interblocage)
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

  -- 2. Numero de commande unique via sequence PostgreSQL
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
    packaging_name_snapshot,
    packaging_fee_xaf,
    gift_message,
    delivery_zone_id,
    delivery_zone_name_snapshot,
    delivery_address,
    delivery_fee_xaf,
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
    p_packaging_name_snapshot,
    p_packaging_fee_xaf,
    p_gift_message,
    p_delivery_zone_id,
    p_delivery_zone_name_snapshot,
    p_delivery_address,
    p_delivery_fee_xaf,
    p_subtotal_xaf,
    p_total_xaf,
    'PENDING_PAYMENT',
    false
  )
  RETURNING id INTO v_order_id;

  -- 4. Insertion lignes snapshots
  INSERT INTO public.order_items (
    order_id,
    product_id,
    product_name_snapshot,
    unit_price_xaf,
    quantity,
    line_total_xaf
  )
  SELECT
    v_order_id,
    (elem->>'product_id')::uuid,
    elem->>'product_name_snapshot',
    (elem->>'unit_price_xaf')::bigint,
    (elem->>'quantity')::integer,
    (elem->>'line_total_xaf')::bigint
  FROM jsonb_array_elements(p_items) AS elem;

  RETURN QUERY SELECT v_order_id, v_order_number;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. RPC ATOMIQUE : CONFIRMATION PAIEMENT & EMISSION FACTURE (RG-01, RG-06, RG-07)
--    Verrouille payments & orders (FOR UPDATE), verifie montant & statut exact.
-- ----------------------------------------------------------------------------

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

  -- Rejeu idempotent deja confirme
  IF v_payment.status = 'CONFIRMED' THEN
    SELECT * INTO v_invoice
    FROM public.invoices
    WHERE invoices.order_id = v_order.id;

    IF FOUND THEN
      RETURN QUERY SELECT true, v_order.id, v_invoice.id, v_invoice.invoice_number, v_invoice.issued_at;
      RETURN;
    END IF;
  END IF;

  -- Controle strict du montant XAF (RG-01)
  IF p_expected_amount_xaf IS NOT NULL AND (
    v_payment.amount_xaf <> p_expected_amount_xaf OR v_order.total_xaf <> p_expected_amount_xaf
  ) THEN
    RAISE EXCEPTION 'AMOUNT_MISMATCH:%:%', v_order.total_xaf, p_expected_amount_xaf;
  END IF;

  -- Ne jamais acquitter une commande deja echouee ou annulee (stock deja restitue)
  IF v_order.status <> 'PENDING_PAYMENT' THEN
    RAISE EXCEPTION 'INVALID_ORDER_STATE_FOR_PAYMENT:%', v_order.status;
  END IF;

  UPDATE public.payments
  SET
    status = 'CONFIRMED',
    confirmed_at = now(),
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

-- ----------------------------------------------------------------------------
-- 4. RPC ATOMIQUE : EXPIRATION COMMANDES PENDING_PAYMENT ABANDONNEES (RG-05)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.expire_stale_pending_orders(p_ttl_minutes integer DEFAULT 30)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order record;
  v_expired_count integer := 0;
BEGIN
  FOR v_order IN
    SELECT id
    FROM public.orders
    WHERE status = 'PENDING_PAYMENT'
      AND created_at < now() - make_interval(mins => GREATEST(p_ttl_minutes, 5))
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.orders
    SET status = 'PAYMENT_FAILED'
    WHERE id = v_order.id;

    UPDATE public.payments
    SET status = 'EXPIRED'
    WHERE order_id = v_order.id
      AND status IN ('INITIATED', 'PENDING');

    PERFORM public.release_order_stock(v_order.id);
    v_expired_count := v_expired_count + 1;
  END LOOP;

  RETURN v_expired_count;
END;
$$;

REVOKE ALL ON FUNCTION public.create_order_with_reserved_stock(
  text, text, text, text, text, uuid, text, bigint, text, uuid, text, text, bigint, bigint, bigint, jsonb
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_with_reserved_stock(
  text, text, text, text, text, uuid, text, bigint, text, uuid, text, text, bigint, bigint, bigint, jsonb
) TO service_role;

REVOKE ALL ON FUNCTION public.confirm_payment_and_issue_invoice(text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_payment_and_issue_invoice(text, bigint, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.expire_stale_pending_orders(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_pending_orders(integer) TO service_role;

-- ----------------------------------------------------------------------------
-- 5. SUPPRESSION DES CHEVAUCHEMENTS RLS multiple_permissive_policies ([MINEUR-02])
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "store_settings_owner_write" ON public.store_settings;
CREATE POLICY "store_settings_owner_insert"
  ON public.store_settings FOR INSERT TO authenticated
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "store_settings_owner_update"
  ON public.store_settings FOR UPDATE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "store_settings_owner_delete"
  ON public.store_settings FOR DELETE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

DROP POLICY IF EXISTS "categories_owner_all" ON public.categories;
CREATE POLICY "categories_owner_select_inactive"
  ON public.categories FOR SELECT TO authenticated
  USING (is_active = false AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "categories_owner_insert"
  ON public.categories FOR INSERT TO authenticated
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "categories_owner_update"
  ON public.categories FOR UPDATE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "categories_owner_delete"
  ON public.categories FOR DELETE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

DROP POLICY IF EXISTS "products_owner_all" ON public.products;
CREATE POLICY "products_owner_select_inactive"
  ON public.products FOR SELECT TO authenticated
  USING (is_active = false AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "products_owner_insert"
  ON public.products FOR INSERT TO authenticated
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "products_owner_update"
  ON public.products FOR UPDATE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "products_owner_delete"
  ON public.products FOR DELETE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

DROP POLICY IF EXISTS "packaging_options_owner_all" ON public.packaging_options;
CREATE POLICY "packaging_options_owner_select_inactive"
  ON public.packaging_options FOR SELECT TO authenticated
  USING (is_active = false AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "packaging_options_owner_insert"
  ON public.packaging_options FOR INSERT TO authenticated
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "packaging_options_owner_update"
  ON public.packaging_options FOR UPDATE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "packaging_options_owner_delete"
  ON public.packaging_options FOR DELETE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

DROP POLICY IF EXISTS "delivery_zones_owner_all" ON public.delivery_zones;
CREATE POLICY "delivery_zones_owner_select_inactive"
  ON public.delivery_zones FOR SELECT TO authenticated
  USING (is_active = false AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "delivery_zones_owner_insert"
  ON public.delivery_zones FOR INSERT TO authenticated
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "delivery_zones_owner_update"
  ON public.delivery_zones FOR UPDATE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'))
  WITH CHECK ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));
CREATE POLICY "delivery_zones_owner_delete"
  ON public.delivery_zones FOR DELETE TO authenticated
  USING ((SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'));

-- ----------------------------------------------------------------------------
-- 6. BUCKET SUPABASE STORAGE product-images (WebP <= 200 Ko) & RLS ([MAJEUR-04])
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 204800, ARRAY['image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "product_images_public_read" ON storage.objects;
CREATE POLICY "product_images_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product_images_owner_insert" ON storage.objects;
CREATE POLICY "product_images_owner_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner')
  );

DROP POLICY IF EXISTS "product_images_owner_update" ON storage.objects;
CREATE POLICY "product_images_owner_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner')
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner')
  );

DROP POLICY IF EXISTS "product_images_owner_delete" ON storage.objects;
CREATE POLICY "product_images_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'owner')
  );
