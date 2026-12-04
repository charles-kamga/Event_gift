-- ----------------------------------------------------------------------------
-- Desactivation de la gestion des quantites en stock (V1 WhatsApp)
-- ----------------------------------------------------------------------------
-- Decision metier : tous les articles actifs restent commandables. Le stock
-- physique n'est plus suivi pour bloquer une vente ; le reglement et la
-- disponibilite se confirment dans la conversation WhatsApp.
--
-- La colonne public.products.stock_quantity est CONSERVEE (dormante, defaut 10)
-- pour ne detruire aucune donnee et permettre un retour arriere sans migration
-- destructive. Seules les fonctions qui la modifiaient sont neutralisees.
-- ----------------------------------------------------------------------------

-- 1. Creation de commande : plus aucune reservation/decroissance de stock.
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

  -- 1. Validation des lignes (quantites strictement positives) sans toucher au stock.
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

    IF NOT EXISTS (
      SELECT 1 FROM public.products
      WHERE id = v_item.product_id AND is_active = true
    ) THEN
      RAISE EXCEPTION 'PRODUCT_UNAVAILABLE:%', v_item.product_id;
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
    true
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

-- 2. Reserve produit : valide les lignes, ne decremente plus rien.
CREATE OR REPLACE FUNCTION public.reserve_product_stock(p_items jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item record;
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

    IF NOT EXISTS (
      SELECT 1 FROM public.products
      WHERE id = v_item.product_id AND is_active = true
    ) THEN
      RAISE EXCEPTION 'PRODUCT_UNAVAILABLE:%', v_item.product_id;
    END IF;
  END LOOP;
END;
$$;

-- 3. Restitution produit : marque la commande comme liberee, sans incrementer
--    de stock (idempotent, compatible avec expire_stale_pending_orders).
CREATE OR REPLACE FUNCTION public.release_order_stock(p_order_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order_locked uuid;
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

  RETURN true;
END;
$$;

-- 4. Permissions inchangees : execution reservee au service_role serveur.
REVOKE ALL ON FUNCTION public.reserve_product_stock(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_product_stock(jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.release_order_stock(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_order_stock(uuid) TO service_role;
