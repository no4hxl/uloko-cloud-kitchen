-- Step 1: prepare the database for WhatsApp orders.
-- Run this once in the Supabase SQL Editor.

BEGIN;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_email TEXT;

-- Replace the original seven-argument function with a compatible version that
-- accepts an optional email as the final argument. Existing callers that do
-- not send an email remain valid because the new argument has a default.
DROP FUNCTION IF EXISTS public.create_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB);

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
AS $$
DECLARE
    v_existing_order public.orders%ROWTYPE;
    v_order_id UUID;
    v_order_number TEXT;
    v_subtotal_kobo INT := 0;
    v_delivery_fee_kobo INT := 0;
    v_total_kobo INT := 0;
    v_item JSONB;
    v_product_id UUID;
    v_quantity INT;
    v_product public.products%ROWTYPE;
    v_line_subtotal INT;
    v_random_suffix INT;
    v_date_str TEXT;
BEGIN
    SELECT * INTO v_existing_order
    FROM public.orders
    WHERE idempotency_key = p_idempotency_key;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'success', true,
            'is_duplicate', true,
            'order_id', v_existing_order.id,
            'order_number', v_existing_order.order_number,
            'total_kobo', v_existing_order.total_kobo
        );
    END IF;

    IF p_customer_name IS NULL OR length(trim(p_customer_name)) < 2 THEN
        RAISE EXCEPTION 'Customer name must be at least 2 characters.';
    END IF;

    IF p_customer_phone IS NULL OR length(trim(p_customer_phone)) < 10 THEN
        RAISE EXCEPTION 'A valid phone number is required.';
    END IF;

    IF p_customer_email IS NOT NULL
       AND length(trim(p_customer_email)) > 0
       AND position('@' IN trim(p_customer_email)) = 0 THEN
        RAISE EXCEPTION 'A valid email address is required.';
    END IF;

    IF p_fulfilment_type NOT IN ('delivery', 'pickup') THEN
        RAISE EXCEPTION 'Invalid fulfilment type. Must be delivery or pickup.';
    END IF;

    IF p_fulfilment_type = 'delivery'
       AND (p_delivery_address IS NULL OR length(trim(p_delivery_address)) < 5) THEN
        RAISE EXCEPTION 'Delivery address is required for doorstep delivery.';
    END IF;

    IF jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Order bag is empty.';
    END IF;

    IF p_fulfilment_type = 'delivery' THEN
        v_delivery_fee_kobo := 100000;
    END IF;

    v_date_str := to_char(now(), 'YYYYMMDD');
    v_random_suffix := floor(1000 + random() * 9000)::INT;
    v_order_number := 'ULK-' || v_date_str || '-' || v_random_suffix::TEXT;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_product_id := (v_item->>'productId')::UUID;
        v_quantity := (v_item->>'quantity')::INT;

        IF v_quantity <= 0 THEN
            RAISE EXCEPTION 'Item quantity must be greater than zero.';
        END IF;

        SELECT * INTO v_product
        FROM public.products
        WHERE id = v_product_id AND is_archived = false;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Dish with ID % does not exist or has been removed.', v_product_id;
        END IF;

        IF NOT v_product.is_available THEN
            RAISE EXCEPTION 'Dish "%" is currently sold out.', v_product.name;
        END IF;

        v_line_subtotal := v_product.price_kobo * v_quantity;
        v_subtotal_kobo := v_subtotal_kobo + v_line_subtotal;
    END LOOP;

    v_total_kobo := v_subtotal_kobo + v_delivery_fee_kobo;

    INSERT INTO public.orders (
        order_number,
        idempotency_key,
        customer_name,
        customer_phone,
        customer_email,
        delivery_address,
        delivery_notes,
        fulfilment_type,
        order_source,
        status,
        payment_status,
        payment_method,
        subtotal_kobo,
        delivery_fee_kobo,
        total_kobo
    ) VALUES (
        v_order_number,
        p_idempotency_key,
        trim(p_customer_name),
        trim(p_customer_phone),
        NULLIF(trim(p_customer_email), ''),
        CASE WHEN p_fulfilment_type = 'delivery' THEN trim(p_delivery_address) ELSE 'Uloko Kitchen Hub (Pickup)' END,
        trim(p_delivery_notes),
        p_fulfilment_type,
        'website',
        'new',
        'pending',
        'cash',
        v_subtotal_kobo,
        v_delivery_fee_kobo,
        v_total_kobo
    )
    RETURNING id INTO v_order_id;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_product_id := (v_item->>'productId')::UUID;
        v_quantity := (v_item->>'quantity')::INT;
        SELECT * INTO v_product FROM public.products WHERE id = v_product_id;

        INSERT INTO public.order_items (
            order_id,
            product_id,
            product_name_snapshot,
            unit_price_kobo,
            quantity,
            subtotal_kobo
        ) VALUES (
            v_order_id,
            v_product.id,
            v_product.name,
            v_product.price_kobo,
            v_quantity,
            v_product.price_kobo * v_quantity
        );
    END LOOP;

    INSERT INTO public.order_status_history (
        order_id,
        from_status,
        to_status,
        notes
    ) VALUES (
        v_order_id,
        NULL,
        'new',
        'Order submitted by customer'
    );

    RETURN jsonb_build_object(
        'success', true,
        'is_duplicate', false,
        'order_id', v_order_id,
        'order_number', v_order_number,
        'total_kobo', v_total_kobo
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT) TO anon, authenticated;

COMMIT;
