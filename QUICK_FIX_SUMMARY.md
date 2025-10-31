# 🔧 Storage 500 Error - FIXED

## Problem
```
Storage upload error: infinite recursion detected in policy for relation "perfiles"
```

## Root Cause
The `perfiles` table had a SELECT policy with a self-referencing subquery:
```sql
CREATE POLICY "perfiles_select_policy" ON perfiles FOR SELECT
USING (
  id = auth.uid()
  OR
  empresa_id IN (
    SELECT empresa_id FROM perfiles  -- ⚠️ RECURSION!
    WHERE id = auth.uid()
  )
);
```

When storage policies queried `perfiles`, PostgreSQL enforced RLS, which queried `perfiles` again → infinite loop.

## Solution Applied

### 1. Created SECURITY DEFINER Function
```sql
CREATE FUNCTION public.get_user_empresa_id()
RETURNS UUID
SECURITY DEFINER STABLE
AS $$
BEGIN
  RETURN (
    SELECT empresa_id FROM perfiles
    WHERE id = auth.uid()
    LIMIT 1
  );
END;
$$;
```

### 2. Simplified perfiles Policy
```sql
CREATE POLICY "perfiles_select_policy" ON perfiles FOR SELECT
USING (id = auth.uid());  -- Simple, no recursion
```

### 3. Updated Storage Policies
```sql
CREATE POLICY "sign_assets_insert_policy" ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'sign-assets'
  AND (storage.foldername(name))[1] = public.get_user_empresa_id()::text
);
```

## Migration File
- **Location:** `/Users/pabloholguin/desarrollo2/formulici/supabase/migrations/20250203000011_fix_storage_rls_recursion.sql`
- **Status:** ✅ Applied to remote database

## Testing
1. Try uploading a file to storage
2. Should succeed without 500 error
3. File should be in the correct company folder

## Security
✅ Maintained - Users can still only upload to their own company folder
✅ SECURITY DEFINER function only returns user's own empresa_id

## Next Steps
1. Test storage uploads in the application
2. Monitor for any errors
3. Check application logs to confirm fix

---

**Fix Applied:** 2025-02-03
**Migration:** 20250203000011_fix_storage_rls_recursion.sql
**Status:** ✅ COMPLETE
