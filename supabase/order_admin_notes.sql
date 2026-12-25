-- Add an internal note field for order operations.
-- Run this once in the Supabase SQL Editor.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS admin_note TEXT;
