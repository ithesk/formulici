-- =====================================================
-- TIPOS DE EMPRESA
-- =====================================================
CREATE TYPE tipo_empresa_enum AS ENUM ('SRL', 'EIRL', 'S.A.', 'Persona Física');

-- =====================================================
-- ROLES DE USUARIO
-- =====================================================
CREATE TYPE rol_usuario_enum AS ENUM ('Dueño', 'Admin', 'Analista', 'Usuario');

-- =====================================================
-- TABLA: empresas
-- Cada usuario tendrá su propia empresa (multi-tenant)
-- =====================================================
CREATE TABLE empresas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_empresa TEXT NOT NULL,
  rnc TEXT UNIQUE NOT NULL,
  tipo_empresa tipo_empresa_enum NOT NULL,
  representante_legal TEXT NOT NULL,
  cedula_representante TEXT NOT NULL,
  direccion_empresa TEXT NOT NULL,
  correo_empresa TEXT NOT NULL,
  telefono_empresa TEXT NOT NULL,
  pagina_web TEXT,

  -- Metadatos
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  deleted_at TIMESTAMP WITH TIME ZONE,

  -- Índices
  CONSTRAINT rnc_format CHECK (rnc ~ '^\d{3}-\d{5,8}-\d{1}$'),
  CONSTRAINT cedula_format CHECK (cedula_representante ~ '^\d{3}-\d{7}-\d{1}$')
);

-- =====================================================
-- TABLA: perfiles
-- Extiende auth.users con información adicional
-- =====================================================
CREATE TABLE perfiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  empresa_id UUID REFERENCES empresas(id) ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL,
  telefono TEXT NOT NULL,
  rol rol_usuario_enum NOT NULL DEFAULT 'Dueño',
  avatar_url TEXT,

  -- Metadatos
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  ultimo_acceso TIMESTAMP WITH TIME ZONE,

  -- Índices
  CONSTRAINT telefono_format CHECK (telefono ~ '^\+?[1-9]\d{1,14}$')
);

-- =====================================================
-- TABLA: usuarios_empresa
-- Relación muchos a muchos entre usuarios y empresas
-- Permite que un usuario pueda pertenecer a múltiples empresas
-- =====================================================
CREATE TABLE usuarios_empresa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
  empresa_id UUID REFERENCES empresas(id) ON DELETE CASCADE,
  rol rol_usuario_enum NOT NULL,
  activo BOOLEAN DEFAULT TRUE,

  -- Metadatos
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),

  -- Un usuario solo puede tener un rol por empresa
  UNIQUE(usuario_id, empresa_id)
);

-- =====================================================
-- TABLA: invitaciones
-- Gestiona invitaciones de usuarios a empresas
-- =====================================================
CREATE TABLE invitaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID REFERENCES empresas(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  rol rol_usuario_enum NOT NULL,
  token TEXT UNIQUE NOT NULL,
  invitado_por UUID REFERENCES perfiles(id),
  aceptada BOOLEAN DEFAULT FALSE,
  fecha_expiracion TIMESTAMP WITH TIME ZONE NOT NULL,

  -- Metadatos
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),

  -- No permitir múltiples invitaciones activas para el mismo email/empresa
  UNIQUE(email, empresa_id)
);

-- =====================================================
-- ÍNDICES
-- =====================================================
CREATE INDEX idx_perfiles_empresa ON perfiles(empresa_id);
CREATE INDEX idx_usuarios_empresa_usuario ON usuarios_empresa(usuario_id);
CREATE INDEX idx_usuarios_empresa_empresa ON usuarios_empresa(empresa_id);
CREATE INDEX idx_invitaciones_empresa ON invitaciones(empresa_id);
CREATE INDEX idx_invitaciones_token ON invitaciones(token);

-- =====================================================
-- FUNCIÓN: Actualizar updated_at automáticamente
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc', NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para updated_at
CREATE TRIGGER update_empresas_updated_at
  BEFORE UPDATE ON empresas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_perfiles_updated_at
  BEFORE UPDATE ON perfiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_usuarios_empresa_updated_at
  BEFORE UPDATE ON usuarios_empresa
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- FUNCIÓN: Crear perfil automáticamente al registrarse
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre_completo, telefono, rol)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre_completo', ''),
    COALESCE(NEW.raw_user_meta_data->>'telefono', ''),
    COALESCE((NEW.raw_user_meta_data->>'rol')::rol_usuario_enum, 'Dueño')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para crear perfil
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Habilitar RLS en todas las tablas
ALTER TABLE empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios_empresa ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitaciones ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- POLÍTICAS DE SEGURIDAD: empresas
-- =====================================================

-- Los usuarios solo pueden ver empresas a las que pertenecen
CREATE POLICY "Los usuarios pueden ver sus empresas"
  ON empresas FOR SELECT
  USING (
    id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND activo = TRUE
    )
    OR
    id IN (
      SELECT empresa_id FROM perfiles
      WHERE id = auth.uid()
    )
  );

-- Los dueños y admins pueden actualizar su empresa
CREATE POLICY "Los dueños y admins pueden actualizar su empresa"
  ON empresas FOR UPDATE
  USING (
    id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND rol IN ('Dueño', 'Admin')
      AND activo = TRUE
    )
  );

-- Solo usuarios autenticados pueden crear empresas
CREATE POLICY "Usuarios autenticados pueden crear empresas"
  ON empresas FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- POLÍTICAS DE SEGURIDAD: perfiles
-- =====================================================

-- Los usuarios pueden ver perfiles de su misma empresa
CREATE POLICY "Los usuarios pueden ver perfiles de su empresa"
  ON perfiles FOR SELECT
  USING (
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND activo = TRUE
    )
    OR
    empresa_id IN (
      SELECT empresa_id FROM perfiles
      WHERE id = auth.uid()
    )
    OR
    id = auth.uid()
  );

-- Los usuarios pueden actualizar su propio perfil
CREATE POLICY "Los usuarios pueden actualizar su perfil"
  ON perfiles FOR UPDATE
  USING (id = auth.uid());

-- Permitir inserción de perfil (se usa en el trigger)
CREATE POLICY "Permitir inserción de perfil"
  ON perfiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- =====================================================
-- POLÍTICAS DE SEGURIDAD: usuarios_empresa
-- =====================================================

-- Los usuarios pueden ver relaciones de su empresa
CREATE POLICY "Los usuarios pueden ver relaciones de su empresa"
  ON usuarios_empresa FOR SELECT
  USING (
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND activo = TRUE
    )
  );

-- Solo dueños y admins pueden agregar usuarios
CREATE POLICY "Dueños y admins pueden agregar usuarios"
  ON usuarios_empresa FOR INSERT
  WITH CHECK (
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND rol IN ('Dueño', 'Admin')
      AND activo = TRUE
    )
  );

-- Solo dueños y admins pueden actualizar roles
CREATE POLICY "Dueños y admins pueden actualizar roles"
  ON usuarios_empresa FOR UPDATE
  USING (
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND rol IN ('Dueño', 'Admin')
      AND activo = TRUE
    )
  );

-- =====================================================
-- POLÍTICAS DE SEGURIDAD: invitaciones
-- =====================================================

-- Los usuarios pueden ver invitaciones de su empresa
CREATE POLICY "Los usuarios pueden ver invitaciones de su empresa"
  ON invitaciones FOR SELECT
  USING (
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND activo = TRUE
    )
    OR email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

-- Solo dueños y admins pueden crear invitaciones
CREATE POLICY "Dueños y admins pueden crear invitaciones"
  ON invitaciones FOR INSERT
  WITH CHECK (
    empresa_id IN (
      SELECT empresa_id FROM usuarios_empresa
      WHERE usuario_id = auth.uid()
      AND rol IN ('Dueño', 'Admin')
      AND activo = TRUE
    )
  );

-- =====================================================
-- FUNCIONES AUXILIARES
-- =====================================================

-- Función para obtener el rol del usuario en una empresa
CREATE OR REPLACE FUNCTION get_user_role(user_id UUID, empresa_id UUID)
RETURNS rol_usuario_enum AS $$
DECLARE
  user_role rol_usuario_enum;
BEGIN
  SELECT rol INTO user_role
  FROM usuarios_empresa
  WHERE usuario_id = user_id
  AND usuarios_empresa.empresa_id = empresa_id
  AND activo = TRUE;

  RETURN user_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para verificar si un usuario es dueño o admin
CREATE OR REPLACE FUNCTION is_admin_or_owner(user_id UUID, empresa_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM usuarios_empresa
    WHERE usuario_id = user_id
    AND usuarios_empresa.empresa_id = empresa_id
    AND rol IN ('Dueño', 'Admin')
    AND activo = TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
