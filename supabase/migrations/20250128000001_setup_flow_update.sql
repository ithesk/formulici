-- =====================================================
-- ACTUALIZACIÓN DE SCHEMA PARA NUEVO FLUJO DE REGISTRO
-- Versión corregida sin usar nuevos valores de enum
-- =====================================================

-- =====================================================
-- TABLA: solicitudes_acceso
-- Para gestionar solicitudes de acceso por RNC
-- =====================================================
CREATE TABLE IF NOT EXISTS solicitudes_acceso (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE NOT NULL,
  empresa_id UUID REFERENCES empresas(id) ON DELETE CASCADE NOT NULL,
  mensaje TEXT,
  estado TEXT DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  rol_asignado rol_usuario_enum,
  aprobado_por UUID REFERENCES perfiles(id),
  fecha_aprobacion TIMESTAMP WITH TIME ZONE,

  -- Metadatos
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),

  -- Un usuario solo puede tener una solicitud activa por empresa
  UNIQUE(usuario_id, empresa_id)
);

-- =====================================================
-- ÍNDICES para solicitudes_acceso
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_solicitudes_usuario ON solicitudes_acceso(usuario_id);
CREATE INDEX IF NOT EXISTS idx_solicitudes_empresa ON solicitudes_acceso(empresa_id);
CREATE INDEX IF NOT EXISTS idx_solicitudes_estado ON solicitudes_acceso(estado);

-- =====================================================
-- TRIGGER para updated_at en solicitudes_acceso
-- =====================================================
CREATE TRIGGER update_solicitudes_acceso_updated_at
  BEFORE UPDATE ON solicitudes_acceso
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY para solicitudes_acceso
-- =====================================================
ALTER TABLE solicitudes_acceso ENABLE ROW LEVEL SECURITY;

-- Los usuarios pueden ver sus propias solicitudes
-- Admins y Dueños pueden ver solicitudes de su empresa
CREATE POLICY "Los usuarios pueden ver solicitudes relevantes"
  ON solicitudes_acceso FOR SELECT
  USING (
    usuario_id = auth.uid()
    OR
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND rol IN ('Dueño', 'Admin')
      AND activo = TRUE
    )
  );

-- Los usuarios pueden crear solicitudes para empresas donde no estén
CREATE POLICY "Los usuarios pueden crear solicitudes"
  ON solicitudes_acceso FOR INSERT
  WITH CHECK (
    usuario_id = auth.uid()
    AND NOT EXISTS (
      SELECT 1 FROM usuarios_empresa
      WHERE usuarios_empresa.usuario_id = auth.uid()
      AND usuarios_empresa.empresa_id = solicitudes_acceso.empresa_id
    )
  );

-- Solo admins y dueños pueden actualizar solicitudes
CREATE POLICY "Admins pueden actualizar solicitudes"
  ON solicitudes_acceso FOR UPDATE
  USING (
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND rol IN ('Dueño', 'Admin')
      AND activo = TRUE
    )
  );

-- =====================================================
-- ACTUALIZAR TABLA: invitaciones
-- Agregar campos necesarios para el nuevo flujo
-- =====================================================

-- Agregar campo estado si no existe
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='invitaciones' AND column_name='estado'
  ) THEN
    ALTER TABLE invitaciones ADD COLUMN estado TEXT DEFAULT 'pendiente'
      CHECK (estado IN ('pendiente', 'aceptada', 'rechazada', 'expirada'));
  END IF;
END $$;

-- Agregar campo fecha_aceptacion si no existe
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='invitaciones' AND column_name='fecha_aceptacion'
  ) THEN
    ALTER TABLE invitaciones ADD COLUMN fecha_aceptacion TIMESTAMP WITH TIME ZONE;
  END IF;
END $$;

-- Actualizar campo 'aceptada' existente para migrar a 'estado'
UPDATE invitaciones
SET estado = CASE
  WHEN aceptada = TRUE THEN 'aceptada'
  WHEN fecha_expiracion < CURRENT_TIMESTAMP THEN 'expirada'
  ELSE 'pendiente'
END
WHERE estado = 'pendiente' OR estado IS NULL;

-- =====================================================
-- FUNCIONES AUXILIARES
-- =====================================================

-- Función para generar token único de invitación
CREATE OR REPLACE FUNCTION generate_invite_token()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..32 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Función para crear invitación con token automático
CREATE OR REPLACE FUNCTION crear_invitacion(
  p_empresa_id UUID,
  p_email TEXT,
  p_rol rol_usuario_enum,
  p_invitado_por UUID
)
RETURNS UUID AS $$
DECLARE
  v_token TEXT;
  v_invitacion_id UUID;
BEGIN
  -- Generar token único
  LOOP
    v_token := generate_invite_token();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM invitaciones WHERE token = v_token);
  END LOOP;

  -- Crear invitación
  INSERT INTO invitaciones (
    empresa_id,
    email,
    rol,
    token,
    invitado_por,
    fecha_expiracion,
    estado
  ) VALUES (
    p_empresa_id,
    p_email,
    p_rol,
    v_token,
    p_invitado_por,
    CURRENT_TIMESTAMP + INTERVAL '7 days',
    'pendiente'
  )
  RETURNING id INTO v_invitacion_id;

  RETURN v_invitacion_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para aprobar solicitud de acceso
CREATE OR REPLACE FUNCTION aprobar_solicitud_acceso(
  p_solicitud_id UUID,
  p_rol_asignado rol_usuario_enum,
  p_aprobado_por UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  v_usuario_id UUID;
  v_empresa_id UUID;
BEGIN
  -- Obtener datos de la solicitud
  SELECT usuario_id, empresa_id
  INTO v_usuario_id, v_empresa_id
  FROM solicitudes_acceso
  WHERE id = p_solicitud_id
  AND estado = 'pendiente';

  IF v_usuario_id IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Actualizar la solicitud
  UPDATE solicitudes_acceso
  SET estado = 'aprobada',
      rol_asignado = p_rol_asignado,
      aprobado_por = p_aprobado_por,
      fecha_aprobacion = CURRENT_TIMESTAMP
  WHERE id = p_solicitud_id;

  -- Crear relación usuario-empresa
  INSERT INTO usuarios_empresa (
    usuario_id,
    empresa_id,
    rol,
    activo
  ) VALUES (
    v_usuario_id,
    v_empresa_id,
    p_rol_asignado,
    TRUE
  )
  ON CONFLICT (usuario_id, empresa_id) DO UPDATE
  SET rol = p_rol_asignado,
      activo = TRUE;

  -- Actualizar perfil del usuario si no tiene empresa
  UPDATE perfiles
  SET empresa_id = v_empresa_id
  WHERE id = v_usuario_id
  AND empresa_id IS NULL;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para rechazar solicitud
CREATE OR REPLACE FUNCTION rechazar_solicitud_acceso(
  p_solicitud_id UUID,
  p_rechazado_por UUID
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE solicitudes_acceso
  SET estado = 'rechazada',
      aprobado_por = p_rechazado_por,
      fecha_aprobacion = CURRENT_TIMESTAMP
  WHERE id = p_solicitud_id
  AND estado = 'pendiente';

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- COMENTARIOS EN TABLAS
-- =====================================================

COMMENT ON TABLE solicitudes_acceso IS 'Gestiona solicitudes de acceso a empresas por RNC';
COMMENT ON COLUMN solicitudes_acceso.mensaje IS 'Mensaje opcional del usuario explicando por qué quiere unirse';
COMMENT ON COLUMN solicitudes_acceso.estado IS 'Estado de la solicitud: pendiente, aprobada, rechazada';
COMMENT ON COLUMN solicitudes_acceso.rol_asignado IS 'Rol que se asignará al usuario cuando se apruebe';

COMMENT ON FUNCTION crear_invitacion IS 'Crea una invitación con token único y fecha de expiración';
COMMENT ON FUNCTION aprobar_solicitud_acceso IS 'Aprueba una solicitud y crea la relación usuario-empresa';
COMMENT ON FUNCTION rechazar_solicitud_acceso IS 'Rechaza una solicitud de acceso';
