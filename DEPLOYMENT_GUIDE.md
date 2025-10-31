# Quick Deployment Guide

## 🚀 Deploy in 3 Steps

### Step 1: Apply Database Migration
```bash
cd /Users/pabloholguin/desarrollo2/formulici
supabase db push
```

**Or manually via Supabase Dashboard:**
1. Go to SQL Editor
2. Copy `/supabase/migrations/20250128000005_fix_company_creation_rls.sql`
3. Execute

### Step 2: Deploy Frontend
```bash
# Your deployment command (vercel, netlify, etc.)
npm run build && npm run deploy
# or just push to your git repo if auto-deploy is configured
```

### Step 3: Verify
1. ✅ Test RNC auto-formatting in company form
2. ✅ Test Cédula auto-formatting in company form
3. ✅ Create a test company - should work without errors
4. ✅ Verify all database records created correctly

---

## ⚡ Quick Test

### Test Auto-Formatting
1. Open: http://your-app/onboarding/empresa
2. Type in RNC field: `1319999933`
3. Should auto-format to: `131-999993-3`
4. Type in Cédula field: `00112345678`
5. Should auto-format to: `001-1234567-8`

### Test Company Creation
1. Fill out company form
2. Submit
3. Should see: "¡Empresa creada exitosamente!"
4. Should redirect to dashboard
5. NO "infinite recursion" error

---

## 🆘 If Something Goes Wrong

### Migration Fails
```bash
# Check connection
supabase status

# Check if already applied
psql your-db-url -c "SELECT proname FROM pg_proc WHERE proname = 'setup_new_company';"
```

### Still Getting Recursion Error
- Verify migration was applied (check SQL above)
- Hard refresh browser (Cmd+Shift+R / Ctrl+Shift+F5)
- Check browser console for errors

### Formatting Not Working
- Hard refresh browser
- Check browser console for errors
- Verify file exists: `/src/lib/utils/formatters.ts`

---

## 📋 Rollback Plan (if needed)

If you need to rollback the RLS fix:

```sql
-- Drop the new function
DROP FUNCTION IF EXISTS setup_new_company;

-- Revert to old INSERT policy
DROP POLICY IF EXISTS "usuarios_empresa_insert_policy" ON usuarios_empresa;

CREATE POLICY "usuarios_empresa_insert_policy"
  ON usuarios_empresa FOR INSERT
  WITH CHECK (
    usuario_id = auth.uid()
  );
```

Note: The auto-formatting has no database changes, so it can't break anything.

---

## ✅ Success Checklist

- [ ] Migration applied successfully
- [ ] Frontend deployed
- [ ] RNC auto-formats correctly
- [ ] Cédula auto-formats correctly
- [ ] Can create company without errors
- [ ] All database records created
- [ ] User redirected to dashboard

**All checked?** You're done! 🎉
