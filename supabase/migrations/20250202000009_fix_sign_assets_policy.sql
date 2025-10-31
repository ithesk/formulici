-- =====================================================
-- Fix sign_assets policies to avoid recursive lookups
-- =====================================================

DO $$
BEGIN
  PERFORM set_config('search_path', 'public', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.can_access_company(p_org_id UUID)
RETURNS BOOLEAN
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  PERFORM set_config('search_path', 'public', true);

  IF v_user_id IS NULL OR p_org_id IS NULL THEN
    RETURN FALSE;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM perfiles
    WHERE perfiles.id = v_user_id
      AND perfiles.empresa_id = p_org_id
  ) THEN
    RETURN TRUE;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM usuarios_empresa
    WHERE usuarios_empresa.usuario_id = v_user_id
      AND usuarios_empresa.empresa_id = p_org_id
      AND usuarios_empresa.activo = TRUE
  ) THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.can_access_company TO authenticated;

DO $policy$
DECLARE
  policy_name TEXT;
BEGIN
  FOR policy_name IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'sign_assets'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.sign_assets;', policy_name);
  END LOOP;
END;
$policy$;

CREATE POLICY "Usuarios pueden ver sign assets de su empresa"
  ON sign_assets
  FOR SELECT
  USING (public.can_access_company(org_id));

CREATE POLICY "Usuarios pueden crear sign assets de su empresa"
  ON sign_assets
  FOR INSERT
  WITH CHECK (public.can_access_company(org_id));

CREATE POLICY "Usuarios pueden actualizar sign assets de su empresa"
  ON sign_assets
  FOR UPDATE
  USING (public.can_access_company(org_id))
  WITH CHECK (public.can_access_company(org_id));

CREATE POLICY "Usuarios pueden eliminar sign assets de su empresa"
  ON sign_assets
  FOR DELETE
  USING (public.can_access_company(org_id));
