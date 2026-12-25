-- Add the customer's delivery-fee payment choice to WhatsApp orders.
-- Run this after whatsapp_orders_step1.sql and delivery_fee_from_settings.sql.

BEGIN;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_fee_payment_method TEXT NOT NULL DEFAULT 'with_order';

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_delivery_fee_payment_method_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_delivery_fee_payment_method_check
  CHECK (delivery_fee_payment_method IN ('with_order', 'on_delivery'));

CREATE OR REPLACE FUNCTION public.create_order_with_delivery_payment(
    p_idempotency_key TEXT,
    p_customer_name TEXT,
    p_customer_phone TEXT,
    p_fulfilment_type TEXT,
    p_delivery_address TEXT,
    p_delivery_notes TEXT DEFAULT NULL,
    p_items JSONB DEFAULT '[]'::jsonb,
    p_customer_email TEXT DEFAULT NULL,
    p_delivery_fee_payment_method TEXT DEFAULT 'with_order'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSONB;
    v_order_id UUID;
BEGIN
    IF p_delivery_fee_payment_method NOT IN ('with_order', 'on_delivery') THEN
        RAISE EXCEPTION 'Invalid delivery fee payment method.';
    END IF;

    v_result := public.create_order(
        p_idempotency_key,
        p_customer_name,
        p_customer_phone,
        p_fulfilment_type,
        p_delivery_address,
        p_delivery_notes,
        p_items,
        p_customer_email
    );

    v_order_id := (v_result->>'order_id')::UUID;

    UPDATE public.orders
    SET delivery_fee_payment_method = p_delivery_fee_payment_method,
        updated_at = now()
    WHERE id = v_order_id;

    RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order_with_delivery_payment(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT) TO anon, authenticated;

COMMIT;
