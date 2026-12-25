-- Remove meal categories from the Uloko schema.
-- Run this once in the Supabase SQL Editor after deploying the category-free app.

BEGIN;

DROP INDEX IF EXISTS public.idx_products_category;
ALTER TABLE public.products DROP COLUMN IF EXISTS category_id;
DROP TABLE IF EXISTS public.categories CASCADE;

COMMIT;
