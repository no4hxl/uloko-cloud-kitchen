-- Uloko production security and order-integrity hardening.
-- Run this once in the Supabase SQL Editor after:
-- whatsapp_orders_step1.sql
-- whatsapp_delivery_payment_choice.sql
-- delivery_fee_from_settings.sql
-- migrations/002_single_admin_policies.sql
--
-- This migration keeps the current model: every active admin has the same access.

BEGIN;

-- Public users must not be able to create their own staff profile.
DROP POLICY IF EXISTS "Authenticated user can create own admin profile"
  ON public.staff_profiles;

-- Only active admins may manage meal images. Public read access remains because
-- the meal-images bucket is intentionally public for the storefront.
DROP POLICY IF EXISTS "Authenticated staff can upload meal images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated staff can update meal images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated staff can delete meal images" ON storage.objects;
DROP POLICY IF EXISTS "Active admin can upload meal images" ON storage.objects;
DROP POLICY IF EXISTS "Active admin can update meal images" ON storage.objects;
DROP POLICY IF EXISTS "Active admin can delete meal images" ON storage.objects;

CREATE POLICY "Active admin can upload meal images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'meal-images'
    AND public.is_active_staff()
  );

CREATE POLICY "Active admin can update meal images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'meal-images'
    AND public.is_active_staff()
  )
  WITH CHECK (
    bucket_id = 'meal-images'
    AND public.is_active_staff()
  );

CREATE POLICY "Active admin can delete meal images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'meal-images'
    AND public.is_active_staff()
  );

-- Create orders and set their source/payment method in one SECURITY DEFINER
-- function. The browser no longer performs a follow-up anonymous UPDATE.
CREATE OR REPLACE FUNCTION public.create_order_with_delivery_payment(
    p_idempotency_key TEXT,
    p_customer_name TEXT,
    p_customer_phone TEXT,
    p_fulfilment_type TEXT,
    p_delivery_address TEXT,
    p_delivery_notes TEXT DEFAULT NULL,
    p_items JSONB DEFAULT '[]'::jsonb,
    p_customer_email TEXT DEFAULT NULL,
    p_delivery_fee_payment_method TEXT DEFAULT 'with_order',
    p_order_source TEXT DEFAULT 'website',
    p_payment_method TEXT DEFAULT 'cash'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_result JSONB;
    v_order_id UUID;
BEGIN
    IF p_delivery_fee_payment_method NOT IN ('with_order', 'on_delivery') THEN
        RAISE EXCEPTION 'Invalid delivery fee payment method.';
    END IF;

    IF p_order_source NOT IN ('website', 'whatsapp', 'phone') THEN
        RAISE EXCEPTION 'Invalid order source.';
    END IF;

    IF p_payment_method NOT IN ('cash', 'bank_transfer') THEN
        RAISE EXCEPTION 'Invalid payment method.';
    END IF;

    IF p_order_source = 'whatsapp' AND p_payment_method <> 'bank_transfer' THEN
        RAISE EXCEPTION 'WhatsApp orders must use bank transfer.';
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
        order_source = p_order_source,
        payment_method = p_payment_method,
        updated_at = now()
    WHERE id = v_order_id;

    RETURN v_result;
END;
$$;

-- Stop direct client calls to the older functions. The new RPC above is the
-- only guest checkout entry point and validates the source/payment combination.
REVOKE EXECUTE ON FUNCTION public.create_order(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT
) FROM anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.create_order_with_delivery_payment(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT
) FROM anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_order_with_delivery_payment(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, TEXT, TEXT
) TO anon, authenticated;

COMMIT;
