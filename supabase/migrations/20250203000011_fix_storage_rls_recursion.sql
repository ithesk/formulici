-- =====================================================
-- FIX: Infinite Recursion in Storage Policies
-- =====================================================
-- ROOT CAUSE: The perfiles SELECT policy has a self-referencing
-- subquery that creates infinite recursion when storage.objects
-- policies query the perfiles table.
--
-- RECURSION CHAIN:
-- 1. storage.objects INSERT policy queries perfiles
-- 2. perfiles SELECT policy triggers RLS check
-- 3. perfiles SELECT policy queries perfiles AGAIN (recursion!)
-- 4. Postgres detects infinite loop → 500 error
--
-- SOLUTION:
-- 1. Simplify perfiles SELECT policy to remove self-reference
-- 2. Use direct auth.uid() checks only
-- 3. Simplify storage policies to avoid complex subqueries
-- =====================================================

-- =====================================================
-- STEP 1: Fix perfiles SELECT policy (remove recursion)
-- =====================================================

DROP POLICY IF EXISTS "perfiles_select_policy" ON perfiles;

-- New policy: Simplified to prevent ANY recursion
-- Users can ONLY see their own profile directly
-- To see other profiles, they must use a SECURITY DEFINER function
CREATE POLICY "perfiles_select_policy"
  ON perfiles FOR SELECT
  USING (
    -- User can ONLY see their own profile
    -- This completely prevents recursion
    id = auth.uid()
  );

-- =====================================================
-- STEP 2: Simplify storage.objects policies
-- =====================================================

-- Drop all existing storage policies for sign-assets
DROP POLICY IF EXISTS "Users can view sign assets" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload sign assets for their company" ON storage.objects;
DROP POLICY IF EXISTS "Users can update sign assets for their company" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete sign assets for their company" ON storage.objects;

-- =====================================================
-- NEW APPROACH: Use a SECURITY DEFINER function to get user's empresa_id
-- This bypasses RLS and prevents recursion
-- =====================================================

CREATE OR REPLACE FUNCTION public.get_user_empresa_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT empresa_id
    FROM perfiles
    WHERE id = auth.uid()
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_empresa_id TO authenticated;

COMMENT ON FUNCTION public.get_user_empresa_id IS
'Returns the empresa_id for the current user. Uses SECURITY DEFINER to bypass RLS and prevent recursion.';

-- =====================================================
-- NEW STORAGE POLICIES: Using the SECURITY DEFINER function
-- =====================================================

-- Policy: Anyone can view files in sign-assets bucket (public bucket)
CREATE POLICY "sign_assets_select_policy"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'sign-assets');

-- Policy: Users can upload files to their company folder
-- Uses SECURITY DEFINER function to avoid RLS recursion
CREATE POLICY "sign_assets_insert_policy"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'sign-assets'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = public.get_user_empresa_id()::text
  );

-- Policy: Users can update files in their company folder
CREATE POLICY "sign_assets_update_policy"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'sign-assets'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = public.get_user_empresa_id()::text
  )
  WITH CHECK (
    bucket_id = 'sign-assets'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = public.get_user_empresa_id()::text
  );

-- Policy: Users can delete files from their company folder
CREATE POLICY "sign_assets_delete_policy"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'sign-assets'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = public.get_user_empresa_id()::text
  );

-- =====================================================
-- POLICIES CREATED SUCCESSFULLY
-- =====================================================
-- NOTE: Cannot add COMMENT on storage.objects policies as we
-- don't own the storage.objects table. The comments above each
-- policy explain their purpose.
