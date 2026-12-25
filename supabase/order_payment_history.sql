-- Record payment-status changes for operational auditing.
-- Run this once in the Supabase SQL Editor.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS amount_paid_kobo INT NOT NULL DEFAULT 0
    CHECK (amount_paid_kobo >= 0),
  ADD COLUMN IF NOT EXISTS amount_due_kobo INT NOT NULL DEFAULT 0
    CHECK (amount_due_kobo >= 0);

UPDATE public.orders
SET amount_due_kobo = GREATEST(total_kobo - amount_paid_kobo, 0)
WHERE amount_due_kobo = 0 AND amount_paid_kobo = 0 AND total_kobo > 0;

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_payment_status_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_status_check
  CHECK (payment_status IN ('pending', 'partially_paid', 'collected', 'refunded', 'failed'));

CREATE TABLE IF NOT EXISTS public.order_payment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  from_payment_status TEXT,
  to_payment_status TEXT NOT NULL CHECK (to_payment_status IN ('pending', 'collected', 'refunded', 'failed')),
  changed_by_staff_id UUID REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_payment_history_order
  ON public.order_payment_history(order_id, created_at DESC);

ALTER TABLE public.order_payment_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active admin can view payment history"
  ON public.order_payment_history;
CREATE POLICY "Active admin can view payment history"
  ON public.order_payment_history FOR SELECT
  USING (public.is_active_staff());

DROP POLICY IF EXISTS "Active admin can record payment history"
  ON public.order_payment_history;
CREATE POLICY "Active admin can record payment history"
  ON public.order_payment_history FOR INSERT
  WITH CHECK (public.is_active_staff());

CREATE OR REPLACE FUNCTION public.mark_order_payment_status(
  p_order_id UUID,
  p_payment_status TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_previous_status TEXT;
BEGIN
  IF NOT public.is_active_staff() THEN
    RAISE EXCEPTION 'Only an active admin can update payment status.';
  END IF;

  IF p_payment_status NOT IN ('pending', 'collected', 'refunded', 'failed') THEN
    RAISE EXCEPTION 'Invalid payment status.';
  END IF;

  SELECT payment_status INTO v_previous_status
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  UPDATE public.orders
  SET payment_status = p_payment_status,
      updated_at = now()
  WHERE id = p_order_id;

  INSERT INTO public.order_payment_history (
    order_id, from_payment_status, to_payment_status, changed_by_staff_id, notes
  ) VALUES (
    p_order_id,
    v_previous_status,
    p_payment_status,
    auth.uid(),
    'Payment status changed via Kitchen Manager'
  );

  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_order_payment_status(UUID, TEXT)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_order_payment(
  p_order_id UUID,
  p_amount_paid_kobo INT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_previous_status TEXT;
  v_previous_amount INT;
  v_total INT;
  v_next_status TEXT;
BEGIN
  IF NOT public.is_active_staff() THEN
    RAISE EXCEPTION 'Only an active admin can update payment status.';
  END IF;

  SELECT payment_status, amount_paid_kobo, total_kobo
  INTO v_previous_status, v_previous_amount, v_total
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF p_amount_paid_kobo < 0 OR p_amount_paid_kobo > v_total THEN
    RAISE EXCEPTION 'Paid amount must be between zero and the order total.';
  END IF;

  v_next_status := CASE
    WHEN p_amount_paid_kobo = 0 THEN 'pending'
    WHEN p_amount_paid_kobo >= v_total THEN 'collected'
    ELSE 'partially_paid'
  END;

  UPDATE public.orders
  SET amount_paid_kobo = p_amount_paid_kobo,
      amount_due_kobo = v_total - p_amount_paid_kobo,
      payment_status = v_next_status,
      updated_at = now()
  WHERE id = p_order_id;

  INSERT INTO public.order_payment_history (
    order_id, from_payment_status, to_payment_status, changed_by_staff_id, notes
  ) VALUES (
    p_order_id,
    v_previous_status,
    v_next_status,
    auth.uid(),
    'Payment amount updated from ' || v_previous_amount || ' to ' || p_amount_paid_kobo || ' kobo'
  );

  RETURN TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mark_order_payment_status(UUID, TEXT)
  FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_order_payment(UUID, INT)
  TO authenticated;
