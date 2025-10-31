-- =====================================================
-- FORCE FIX: Eliminar y recrear todas las políticas RLS
-- =====================================================

-- Deshabilitar RLS temporalmente para hacer limpieza
ALTER TABLE usuarios_empresa DISABLE ROW LEVEL SECURITY;
ALTER TABLE empresas DISABLE ROW LEVEL SECURITY;
ALTER TABLE perfiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE invitaciones DISABLE ROW LEVEL SECURITY;

-- Eliminar TODAS las políticas existentes
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT schemaname, tablename, policyname
              FROM pg_policies
              WHERE schemaname = 'public'
              AND tablename IN ('usuarios_empresa', 'empresas', 'perfiles', 'invitaciones'))
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
    END LOOP;
END $$;

-- Re-habilitar RLS
ALTER TABLE usuarios_empresa ENABLE ROW LEVEL SECURITY;
ALTER TABLE empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitaciones ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- POLÍTICAS: usuarios_empresa (SIN RECURSIÓN)
-- =====================================================

CREATE POLICY "usuarios_empresa_select_policy"
  ON usuarios_empresa FOR SELECT
  USING (
    usuario_id = auth.uid()
    OR
    empresa_id IN (
      SELECT empresa_id FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
    )
  );

CREATE POLICY "usuarios_empresa_insert_policy"
  ON usuarios_empresa FOR INSERT
  WITH CHECK (
    usuario_id = auth.uid()
    OR
    empresa_id IN (
      SELECT empresa_id
      FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
      AND rol IN ('Dueño', 'Admin')
    )
  );

CREATE POLICY "usuarios_empresa_update_policy"
  ON usuarios_empresa FOR UPDATE
  USING (
    empresa_id IN (
      SELECT empresa_id
      FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
      AND rol IN ('Dueño', 'Admin')
    )
  );

-- =====================================================
-- POLÍTICAS: empresas (SIN RECURSIÓN)
-- =====================================================

CREATE POLICY "empresas_select_policy"
  ON empresas FOR SELECT
  USING (
    id IN (
      SELECT empresa_id FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
    )
  );

CREATE POLICY "empresas_insert_policy"
  ON empresas FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "empresas_update_policy"
  ON empresas FOR UPDATE
  USING (
    id IN (
      SELECT empresa_id
      FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
      AND rol IN ('Dueño', 'Admin')
    )
  );

-- =====================================================
-- POLÍTICAS: perfiles (SIN RECURSIÓN)
-- =====================================================

CREATE POLICY "perfiles_select_policy"
  ON perfiles FOR SELECT
  USING (
    id = auth.uid()
    OR
    empresa_id IN (
      SELECT empresa_id
      FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
    )
  );

CREATE POLICY "perfiles_insert_policy"
  ON perfiles FOR INSERT
  WITH CHECK (id = auth.uid());

CREATE POLICY "perfiles_update_policy"
  ON perfiles FOR UPDATE
  USING (id = auth.uid());

-- =====================================================
-- POLÍTICAS: invitaciones (SIN RECURSIÓN)
-- =====================================================

CREATE POLICY "invitaciones_select_policy"
  ON invitaciones FOR SELECT
  USING (
    empresa_id IN (
      SELECT empresa_id
      FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
    )
    OR
    email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

CREATE POLICY "invitaciones_insert_policy"
  ON invitaciones FOR INSERT
  WITH CHECK (
    empresa_id IN (
      SELECT empresa_id
      FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
      AND rol IN ('Dueño', 'Admin')
    )
  );
