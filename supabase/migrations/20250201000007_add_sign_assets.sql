-- =====================================================
-- FASE 2.1 - IDENTIDAD VISUAL (Logo, Firma y Sello)
-- =====================================================

-- Crear enum para tipos de activo si no existe
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'sign_asset_tipo'
  ) THEN
    CREATE TYPE sign_asset_tipo AS ENUM ('logo', 'firma', 'sello');
  END IF;
END;
$$;

-- Agregar columna branding_completed a empresas
ALTER TABLE empresas
ADD COLUMN IF NOT EXISTS branding_completed BOOLEAN NOT NULL DEFAULT FALSE;

-- Crear tabla sign_assets si no existe
CREATE TABLE IF NOT EXISTS sign_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  tipo sign_asset_tipo NOT NULL,
  storage_path TEXT NOT NULL,
  archivo_url TEXT NOT NULL,
  ancho_mm NUMERIC DEFAULT 45,
  alto_mm NUMERIC DEFAULT 20,
  opacidad NUMERIC DEFAULT 1 CHECK (opacidad >= 0 AND opacidad <= 1),
  posicion_por_plantilla JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),

  CONSTRAINT sign_assets_unique_org_tipo UNIQUE (org_id, tipo)
);

-- Trigger para updated_at
CREATE TRIGGER update_sign_assets_updated_at
  BEFORE UPDATE ON sign_assets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Habilitar RLS
ALTER TABLE sign_assets ENABLE ROW LEVEL SECURITY;

-- Policy: usuarios pueden ver assets de su empresa
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'sign_assets'
      AND policyname = 'Usuarios pueden ver sus sign assets'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "Usuarios pueden ver sus sign assets"
        ON sign_assets FOR SELECT
        USING (
          org_id IN (
            SELECT empresa_id FROM perfiles
            WHERE id = auth.uid()
          )
          OR
          org_id IN (
            SELECT empresa_id FROM usuarios_empresa
            WHERE usuario_id = auth.uid()
              AND activo = TRUE
          )
        )
    $policy$;
  END IF;
END;
$$;

-- Policy: usuarios pueden insertar assets para su empresa
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'sign_assets'
      AND policyname = 'Usuarios pueden crear sign assets de su empresa'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "Usuarios pueden crear sign assets de su empresa"
        ON sign_assets FOR INSERT
        WITH CHECK (
          org_id IN (
            SELECT empresa_id FROM perfiles
            WHERE id = auth.uid()
          )
          OR
          org_id IN (
            SELECT empresa_id FROM usuarios_empresa
            WHERE usuario_id = auth.uid()
              AND activo = TRUE
          )
        )
    $policy$;
  END IF;
END;
$$;

-- Policy: usuarios pueden actualizar assets de su empresa
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'sign_assets'
      AND policyname = 'Usuarios pueden actualizar sign assets de su empresa'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "Usuarios pueden actualizar sign assets de su empresa"
        ON sign_assets FOR UPDATE
        USING (
          org_id IN (
            SELECT empresa_id FROM perfiles
            WHERE id = auth.uid()
          )
          OR
          org_id IN (
            SELECT empresa_id FROM usuarios_empresa
            WHERE usuario_id = auth.uid()
              AND activo = TRUE
          )
        )
        WITH CHECK (
          org_id IN (
            SELECT empresa_id FROM perfiles
            WHERE id = auth.uid()
          )
          OR
          org_id IN (
            SELECT empresa_id FROM usuarios_empresa
            WHERE usuario_id = auth.uid()
              AND activo = TRUE
          )
        )
    $policy$;
  END IF;
END;
$$;

-- Policy: usuarios pueden eliminar assets de su empresa
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'sign_assets'
      AND policyname = 'Usuarios pueden eliminar sign assets de su empresa'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "Usuarios pueden eliminar sign assets de su empresa"
        ON sign_assets FOR DELETE
        USING (
          org_id IN (
            SELECT empresa_id FROM perfiles
            WHERE id = auth.uid()
          )
          OR
          org_id IN (
            SELECT empresa_id FROM usuarios_empresa
            WHERE usuario_id = auth.uid()
              AND activo = TRUE
          )
        )
    $policy$;
  END IF;
END;
$$;

-- Índices útiles
CREATE INDEX IF NOT EXISTS idx_sign_assets_org ON sign_assets(org_id);
CREATE INDEX IF NOT EXISTS idx_sign_assets_tipo ON sign_assets(tipo);
