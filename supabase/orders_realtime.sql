-- Enable realtime events for the admin order queue.
-- Run this once in the Supabase SQL Editor.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication pub
    JOIN pg_publication_rel rel ON rel.prpubid = pub.oid
    JOIN pg_class tbl ON tbl.oid = rel.prrelid
    JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
    WHERE pub.pubname = 'supabase_realtime'
      AND ns.nspname = 'public'
      AND tbl.relname = 'orders'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.orders';
  END IF;
END;
$$;
