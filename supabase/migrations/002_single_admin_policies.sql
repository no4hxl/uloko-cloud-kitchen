-- Uloko: simplify staff access to one active admin model.
-- Run this after 001_initial_schema.sql in the Supabase SQL Editor.
-- The admin must still be signed in through Supabase Auth.

CREATE OR REPLACE FUNCTION public.is_active_staff(required_role TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

-- Remove the old role-based policies.
DROP POLICY IF EXISTS "Staff can manage categories" ON public.categories;
DROP POLICY IF EXISTS "Kitchen staff can update stock availability" ON public.products;
DROP POLICY IF EXISTS "Managers and owners can insert/delete dishes" ON public.products;
DROP POLICY IF EXISTS "Staff can view all dishes" ON public.products;
DROP POLICY IF EXISTS "Owners can view and manage all staff profiles" ON public.staff_profiles;
DROP POLICY IF EXISTS "Staff can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Staff can update orders" ON public.orders;
DROP POLICY IF EXISTS "Staff can view order items" ON public.order_items;
DROP POLICY IF EXISTS "Staff can view order status history" ON public.order_status_history;
DROP POLICY IF EXISTS "Staff can record order status changes" ON public.order_status_history;
DROP POLICY IF EXISTS "Owners can manage settings" ON public.restaurant_settings;

-- Any active authenticated admin can manage menu data.
CREATE POLICY "Active admin can manage categories"
  ON public.categories FOR ALL
  USING (public.is_active_staff())
  WITH CHECK (public.is_active_staff());

CREATE POLICY "Active admin can manage products"
  ON public.products FOR ALL
  USING (public.is_active_staff())
  WITH CHECK (public.is_active_staff());

-- A newly authenticated admin may create their own profile during first login.
CREATE POLICY "Authenticated user can create own admin profile"
  ON public.staff_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admin can manage own profile"
  ON public.staff_profiles FOR UPDATE
  USING (auth.uid() = id AND is_active = true)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Active admin can view orders"
  ON public.orders FOR SELECT
  USING (public.is_active_staff());

CREATE POLICY "Active admin can update orders"
  ON public.orders FOR UPDATE
  USING (public.is_active_staff())
  WITH CHECK (public.is_active_staff());

CREATE POLICY "Active admin can view order items"
  ON public.order_items FOR SELECT
  USING (public.is_active_staff());

CREATE POLICY "Active admin can view order history"
  ON public.order_status_history FOR SELECT
  USING (public.is_active_staff());

CREATE POLICY "Active admin can record order history"
  ON public.order_status_history FOR INSERT
  WITH CHECK (public.is_active_staff());

CREATE POLICY "Active admin can manage settings"
  ON public.restaurant_settings FOR ALL
  USING (public.is_active_staff())
  WITH CHECK (public.is_active_staff());
