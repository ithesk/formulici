-- =====================================================
-- Helper function to resolve the current company for a user
-- =====================================================

CREATE OR REPLACE FUNCTION public.get_current_company()
RETURNS TABLE (
  id UUID,
  nombre_empresa TEXT,
  branding_completed BOOLEAN
) AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_empresa_id UUID;
BEGIN
  PERFORM set_config('search_path', 'public', true);

  IF v_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT perfiles.empresa_id
  INTO v_empresa_id
  FROM perfiles
  WHERE perfiles.id = v_user_id
    AND perfiles.empresa_id IS NOT NULL
  LIMIT 1;

  IF v_empresa_id IS NULL THEN
    SELECT usuarios_empresa.empresa_id
    INTO v_empresa_id
    FROM usuarios_empresa
    WHERE usuarios_empresa.usuario_id = v_user_id
      AND usuarios_empresa.activo = TRUE
    ORDER BY usuarios_empresa.created_at DESC
    LIMIT 1;
  END IF;

  IF v_empresa_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    emp.id,
    emp.nombre_empresa,
    emp.branding_completed
  FROM empresas AS emp
  WHERE emp.id = v_empresa_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.get_current_company TO authenticated;
