-- Defer delivery-fee pricing until the kitchen confirms the address on WhatsApp.
-- The Paystack/address-based pricing phase can replace this setting later.

BEGIN;

INSERT INTO public.restaurant_settings (key, value, updated_at)
VALUES ('delivery_fee_kobo', '0'::jsonb, now())
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = now();

COMMIT;
