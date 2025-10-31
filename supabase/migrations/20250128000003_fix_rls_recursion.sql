-- =====================================================
-- FIX: Recursión infinita en políticas RLS
-- =====================================================

-- Eliminar políticas problemáticas de usuarios_empresa
DROP POLICY IF EXISTS "Los usuarios pueden ver relaciones de su empresa" ON usuarios_empresa;
DROP POLICY IF EXISTS "Dueños y admins pueden agregar usuarios" ON usuarios_empresa;
DROP POLICY IF EXISTS "Dueños y admins pueden actualizar roles" ON usuarios_empresa;

-- Recrear política SELECT sin recursión usando perfiles
CREATE POLICY "Los usuarios pueden ver relaciones de su empresa"
  ON usuarios_empresa FOR SELECT
  USING (
    -- El usuario puede ver sus propias relaciones
    usuario_id = auth.uid()
    OR
    -- O puede ver relaciones de empresas donde el usuario pertenece (usando perfiles en lugar de usuarios_empresa)
    empresa_id IN (
      SELECT empresa_id FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
    )
  );

-- Política INSERT: Permitir crear primera relación o si ya es admin/dueño
CREATE POLICY "Permitir insertar relación empresa-usuario"
  ON usuarios_empresa FOR INSERT
  WITH CHECK (
    -- El usuario está insertando su propia relación
    usuario_id = auth.uid()
    OR
    -- O el usuario es dueño/admin de la empresa (usando perfiles)
    empresa_id IN (
      SELECT p.empresa_id
      FROM perfiles p
      WHERE p.id = auth.uid()
      AND p.empresa_id IS NOT NULL
      AND p.rol IN ('Dueño', 'Admin')
    )
  );

-- Política UPDATE: Solo dueños y admins pueden actualizar
CREATE POLICY "Dueños y admins pueden actualizar relaciones"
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
-- FIX: Políticas de empresas simplificadas
-- =====================================================

-- Eliminar políticas existentes de empresas
DROP POLICY IF EXISTS "Los usuarios pueden ver sus empresas" ON empresas;
DROP POLICY IF EXISTS "Los dueños y admins pueden actualizar su empresa" ON empresas;

-- Recrear política SELECT sin recursión
CREATE POLICY "Los usuarios pueden ver sus empresas"
  ON empresas FOR SELECT
  USING (
    -- El usuario puede ver empresas donde está en perfiles
    id IN (
      SELECT empresa_id FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
    )
    OR
    -- O empresas donde está en usuarios_empresa (solo verificar existencia)
    id IN (
      SELECT ue.empresa_id
      FROM usuarios_empresa ue
      WHERE ue.usuario_id = auth.uid()
      AND ue.activo = TRUE
    )
  );

-- Política UPDATE sin recursión
CREATE POLICY "Los dueños y admins pueden actualizar su empresa"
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
-- FIX: Políticas de perfiles simplificadas
-- =====================================================

-- Eliminar políticas existentes de perfiles
DROP POLICY IF EXISTS "Los usuarios pueden ver perfiles de su empresa" ON perfiles;

-- Recrear política SELECT sin recursión
CREATE POLICY "Los usuarios pueden ver perfiles de su empresa"
  ON perfiles FOR SELECT
  USING (
    -- El usuario puede ver su propio perfil
    id = auth.uid()
    OR
    -- O perfiles de la misma empresa (usando perfiles en lugar de usuarios_empresa)
    empresa_id IN (
      SELECT empresa_id
      FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
    )
  );

-- =====================================================
-- FIX: Políticas de invitaciones sin recursión
-- =====================================================

-- Eliminar políticas existentes de invitaciones
DROP POLICY IF EXISTS "Los usuarios pueden ver invitaciones de su empresa" ON invitaciones;
DROP POLICY IF EXISTS "Dueños y admins pueden crear invitaciones" ON invitaciones;

-- Recrear política SELECT sin recursión
CREATE POLICY "Los usuarios pueden ver invitaciones de su empresa"
  ON invitaciones FOR SELECT
  USING (
    -- El usuario puede ver invitaciones de su empresa (usando perfiles)
    empresa_id IN (
      SELECT empresa_id
      FROM perfiles
      WHERE id = auth.uid()
      AND empresa_id IS NOT NULL
    )
    OR
    -- O invitaciones dirigidas a su email
    email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

-- Política INSERT sin recursión
CREATE POLICY "Dueños y admins pueden crear invitaciones"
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
