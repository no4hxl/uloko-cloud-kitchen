-- Allow WhatsApp bank-transfer orders to identify their payment method.
-- Run this once in the Supabase SQL Editor.

BEGIN;

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_payment_method_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_method_check
  CHECK (payment_method IN ('cash', 'bank_transfer'));

COMMIT;
