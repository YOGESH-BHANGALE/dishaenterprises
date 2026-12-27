-- ============================================================================
-- Migration 0003: Stop anonymous listing of the product-images bucket
--
-- The SELECT policy from 0002 let anyone holding the public key list every file
-- in the bucket, including images of unpublished products. Public image URLs do
-- not use this policy, because the bucket itself is public. Admins keep SELECT:
-- removing a file through an admin session needs it. Safe to run more than once.
-- ============================================================================

DROP POLICY IF EXISTS "Public read access for product images" ON storage.objects;

DROP POLICY IF EXISTS "Admin read access for product images" ON storage.objects;
CREATE POLICY "Admin read access for product images"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin());
