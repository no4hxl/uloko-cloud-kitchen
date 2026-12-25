-- Uloko production cleanup: single-admin, delivery-only, category-free schema.
-- Run after the existing migrations and order hardening scripts.

BEGIN;

-- Categories are no longer part of the menu model.
DROP INDEX IF EXISTS public.idx_products_category;
ALTER TABLE public.products DROP COLUMN IF EXISTS category_id;
DROP TABLE IF EXISTS public.categories CASCADE;

-- The app has one access model: an active staff profile is an admin.
ALTER TABLE public.staff_profiles DROP COLUMN IF EXISTS role;

-- Pickup is not offered by this delivery-only business.
DELETE FROM public.restaurant_settings WHERE key = 'pickup_address';
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_fulfilment_type_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_fulfilment_type_check CHECK (fulfilment_type = 'delivery');

-- Keep the existing RPC signature for deployed clients, but reject the retired
-- fulfillment mode at the database boundary.
CREATE OR REPLACE FUNCTION public.create_order(
    p_idempotency_key TEXT,
    p_customer_name TEXT,
    p_customer_phone TEXT,
    p_fulfilment_type TEXT,
    p_delivery_address TEXT,
    p_delivery_notes TEXT DEFAULT NULL,
    p_items JSONB DEFAULT '[]'::jsonb,
    p_customer_email TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_existing_order public.orders%ROWTYPE;
    v_order_id UUID;
    v_order_number TEXT;
    v_subtotal_kobo INT := 0;
    v_delivery_fee_kobo INT := 0;
    v_total_kobo INT := 0;
    v_item JSONB;
    v_product public.products%ROWTYPE;
    v_line_subtotal INT;
BEGIN
    SELECT * INTO v_existing_order FROM public.orders WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
        RETURN jsonb_build_object('success', true, 'is_duplicate', true,
          'order_id', v_existing_order.id, 'order_number', v_existing_order.order_number,
          'total_kobo', v_existing_order.total_kobo);
    END IF;

    IF p_fulfilment_type <> 'delivery' THEN
        RAISE EXCEPTION 'Only delivery orders are supported.';
    END IF;
    IF p_customer_name IS NULL OR length(trim(p_customer_name)) < 2 THEN
        RAISE EXCEPTION 'Customer name must be at least 2 characters.';
    END IF;
    IF p_customer_phone IS NULL OR length(trim(p_customer_phone)) < 10 THEN
        RAISE EXCEPTION 'A valid phone number is required.';
    END IF;
    IF p_customer_email IS NOT NULL AND length(trim(p_customer_email)) > 0
       AND position('@' IN trim(p_customer_email)) = 0 THEN
        RAISE EXCEPTION 'A valid email address is required.';
    END IF;
    IF p_delivery_address IS NULL OR length(trim(p_delivery_address)) < 5 THEN
        RAISE EXCEPTION 'Delivery address is required for doorstep delivery.';
    END IF;
    IF jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Order bag is empty.';
    END IF;

    SELECT COALESCE((value #>> '{}')::INT, 0) INTO v_delivery_fee_kobo
    FROM public.restaurant_settings WHERE key = 'delivery_fee_kobo';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Delivery fee is not configured.';
    END IF;

    v_order_number := 'ULK-' || to_char(now(), 'YYYYMMDD') || '-' || floor(1000 + random() * 9000)::INT;
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
        IF (v_item->>'quantity')::INT <= 0 THEN
            RAISE EXCEPTION 'Item quantity must be greater than zero.';
        END IF;
        SELECT * INTO v_product FROM public.products
        WHERE id = (v_item->>'productId')::UUID AND is_archived = false;
        IF NOT FOUND THEN RAISE EXCEPTION 'Dish does not exist or has been removed.'; END IF;
        IF NOT v_product.is_available THEN RAISE EXCEPTION 'Dish "%" is currently sold out.', v_product.name; END IF;
        v_line_subtotal := v_product.price_kobo * (v_item->>'quantity')::INT;
        v_subtotal_kobo := v_subtotal_kobo + v_line_subtotal;
    END LOOP;
    v_total_kobo := v_subtotal_kobo + v_delivery_fee_kobo;

    INSERT INTO public.orders (
      order_number, idempotency_key, customer_name, customer_phone, customer_email,
      delivery_address, delivery_notes, fulfilment_type, order_source, status,
      payment_status, payment_method, subtotal_kobo, delivery_fee_kobo, total_kobo
    ) VALUES (
      v_order_number, p_idempotency_key, trim(p_customer_name), trim(p_customer_phone),
      NULLIF(trim(p_customer_email), ''), trim(p_delivery_address), trim(p_delivery_notes),
      'delivery', 'website', 'new', 'pending', 'cash', v_subtotal_kobo,
      v_delivery_fee_kobo, v_total_kobo
    ) RETURNING id INTO v_order_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
        SELECT * INTO v_product FROM public.products WHERE id = (v_item->>'productId')::UUID;
        INSERT INTO public.order_items
          (order_id, product_id, product_name_snapshot, unit_price_kobo, quantity, subtotal_kobo)
        VALUES (v_order_id, v_product.id, v_product.name, v_product.price_kobo,
          (v_item->>'quantity')::INT, v_product.price_kobo * (v_item->>'quantity')::INT);
    END LOOP;

    INSERT INTO public.order_status_history (order_id, from_status, to_status, notes)
    VALUES (v_order_id, NULL, 'new', 'Order submitted by customer');
    RETURN jsonb_build_object('success', true, 'is_duplicate', false,
      'order_id', v_order_id, 'order_number', v_order_number, 'total_kobo', v_total_kobo);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT)
  TO anon, authenticated;

COMMIT;
