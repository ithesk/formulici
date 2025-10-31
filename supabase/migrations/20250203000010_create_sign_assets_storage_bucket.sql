-- =====================================================
-- STORAGE BUCKET FOR SIGN ASSETS
-- =====================================================

-- Create the sign-assets bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'sign-assets',
  'sign-assets',
  true, -- Public bucket so URLs work without authentication
  1048576, -- 1MB limit
  ARRAY['image/png', 'image/jpeg', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Note: RLS is already enabled on storage.objects by Supabase
-- No need to alter system tables

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Users can view sign assets" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload sign assets for their company" ON storage.objects;
DROP POLICY IF EXISTS "Users can update sign assets for their company" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete sign assets for their company" ON storage.objects;

-- Policy: Anyone can view files in sign-assets bucket (public bucket)
CREATE POLICY "Users can view sign assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'sign-assets');

-- Policy: Users can upload files to their company folder in sign-assets
CREATE POLICY "Users can upload sign assets for their company"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'sign-assets'
    AND (storage.foldername(name))[1] IN (
      SELECT empresa_id::text FROM perfiles
      WHERE id = auth.uid()
      UNION
      SELECT empresa_id::text FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
        AND activo = TRUE
    )
  );

-- Policy: Users can update files in their company folder
CREATE POLICY "Users can update sign assets for their company"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'sign-assets'
    AND (storage.foldername(name))[1] IN (
      SELECT empresa_id::text FROM perfiles
      WHERE id = auth.uid()
      UNION
      SELECT empresa_id::text FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
        AND activo = TRUE
    )
  )
  WITH CHECK (
    bucket_id = 'sign-assets'
    AND (storage.foldername(name))[1] IN (
      SELECT empresa_id::text FROM perfiles
      WHERE id = auth.uid()
      UNION
      SELECT empresa_id::text FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
        AND activo = TRUE
    )
  );

-- Policy: Users can delete files from their company folder
CREATE POLICY "Users can delete sign assets for their company"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'sign-assets'
    AND (storage.foldername(name))[1] IN (
      SELECT empresa_id::text FROM perfiles
      WHERE id = auth.uid()
      UNION
      SELECT empresa_id::text FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
        AND activo = TRUE
    )
  );
