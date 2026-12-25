-- Protect public guest checkout from bursts and automated order spam.
-- Limit: 5 successful order insert attempts per normalized phone number per 10 minutes.
-- Authenticated admin/manual orders are not rate limited by this trigger.

BEGIN;

CREATE TABLE IF NOT EXISTS public.order_rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.order_rate_limit_buckets ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.enforce_anonymous_order_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone TEXT;
  v_bucket_key TEXT;
  v_request_count INTEGER;
BEGIN
  -- Staff-created manual orders must remain available to the kitchen team.
  IF auth.uid() IS NOT NULL THEN
    RETURN NEW;
  END IF;

  v_phone := regexp_replace(COALESCE(NEW.customer_phone, ''), '[^0-9]', '', 'g');
  IF length(v_phone) < 10 THEN
    RETURN NEW;
  END IF;

  -- Store only a one-way hash, never the customer's raw phone number.
  v_bucket_key := encode(digest(v_phone, 'sha256'), 'hex');

  INSERT INTO public.order_rate_limit_buckets (
    bucket_key,
    window_started_at,
    request_count,
    updated_at
  ) VALUES (
    v_bucket_key,
    now(),
    1,
    now()
  )
  ON CONFLICT (bucket_key) DO UPDATE
  SET window_started_at = CASE
        WHEN public.order_rate_limit_buckets.window_started_at <= now() - interval '10 minutes'
          THEN now()
        ELSE public.order_rate_limit_buckets.window_started_at
      END,
      request_count = CASE
        WHEN public.order_rate_limit_buckets.window_started_at <= now() - interval '10 minutes'
          THEN 1
        ELSE public.order_rate_limit_buckets.request_count + 1
      END,
      updated_at = now()
  RETURNING request_count INTO v_request_count;

  IF v_request_count > 5 THEN
    RAISE EXCEPTION 'Too many order attempts. Please wait a few minutes and try again.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS anonymous_order_rate_limit ON public.orders;

CREATE TRIGGER anonymous_order_rate_limit
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_anonymous_order_rate_limit();

REVOKE ALL ON public.order_rate_limit_buckets FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_anonymous_order_rate_limit() FROM PUBLIC, anon, authenticated;

COMMIT;
