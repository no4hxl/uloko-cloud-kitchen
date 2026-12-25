-- Create the public bucket used by the admin meal photo uploader.
-- Run this once in the Supabase SQL Editor.

INSERT INTO storage.buckets (id, name, public)
VALUES ('meal-images', 'meal-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Authenticated staff can upload meal images" ON storage.objects;
CREATE POLICY "Authenticated staff can upload meal images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'meal-images');

DROP POLICY IF EXISTS "Authenticated staff can update meal images" ON storage.objects;
CREATE POLICY "Authenticated staff can update meal images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'meal-images')
WITH CHECK (bucket_id = 'meal-images');

DROP POLICY IF EXISTS "Authenticated staff can delete meal images" ON storage.objects;
CREATE POLICY "Authenticated staff can delete meal images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'meal-images');
