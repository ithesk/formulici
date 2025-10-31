-- =====================================================
-- FIX: RLS Infinite Recursion During Company Creation
-- =====================================================
-- The issue: When creating a company, the usuarios_empresa INSERT policy
-- checks perfiles table, but perfiles hasn't been updated yet with empresa_id.
-- This creates a catch-22 situation.
--
-- Solution: Use a SECURITY DEFINER function to bypass RLS for the initial
-- company setup workflow, ensuring atomic creation of all relationships.
-- =====================================================

-- Drop existing problematic INSERT policy for usuarios_empresa
DROP POLICY IF EXISTS "usuarios_empresa_insert_policy" ON usuarios_empresa;
DROP POLICY IF EXISTS "Permitir insertar relación empresa-usuario" ON usuarios_empresa;

-- Create a new INSERT policy that allows:
-- 1. User inserting their own relationship (for initial company creation)
-- 2. Admins/owners adding others (simplified to avoid recursion)
CREATE POLICY "usuarios_empresa_insert_policy"
  ON usuarios_empresa FOR INSERT
  WITH CHECK (
    -- Allow user to insert their own relationship
    usuario_id = auth.uid()
  );

-- =====================================================
-- SECURITY DEFINER Function: Setup New Company
-- =====================================================
-- This function handles the complete company setup workflow
-- in a single atomic transaction, bypassing RLS policies.
-- It creates the company, updates the user's profile, and
-- establishes the usuario_empresa relationship.
-- =====================================================

CREATE OR REPLACE FUNCTION public.setup_new_company(
  p_user_id UUID,
  p_nombre_empresa TEXT,
  p_rnc TEXT,
  p_tipo_empresa tipo_empresa_enum,
  p_representante_legal TEXT,
  p_cedula_representante TEXT,
  p_direccion_empresa TEXT,
  p_correo_empresa TEXT,
  p_telefono_empresa TEXT,
  p_pagina_web TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  v_empresa_id UUID;
  v_result JSON;
BEGIN
  -- Validate that the user exists and doesn't already have a company
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'User does not exist';
  END IF;

  IF EXISTS (SELECT 1 FROM perfiles WHERE id = p_user_id AND empresa_id IS NOT NULL) THEN
    RAISE EXCEPTION 'User already has a company';
  END IF;

  -- 1. Create the empresa
  INSERT INTO empresas (
    nombre_empresa,
    rnc,
    tipo_empresa,
    representante_legal,
    cedula_representante,
    direccion_empresa,
    correo_empresa,
    telefono_empresa,
    pagina_web
  ) VALUES (
    p_nombre_empresa,
    p_rnc,
    p_tipo_empresa,
    p_representante_legal,
    p_cedula_representante,
    p_direccion_empresa,
    p_correo_empresa,
    p_telefono_empresa,
    p_pagina_web
  )
  RETURNING id INTO v_empresa_id;

  -- 2. Update the user's perfil with empresa_id and set role to Dueño
  UPDATE perfiles
  SET
    empresa_id = v_empresa_id,
    rol = 'Dueño'
  WHERE id = p_user_id;

  -- 3. Create the usuario_empresa relationship
  INSERT INTO usuarios_empresa (
    usuario_id,
    empresa_id,
    rol,
    activo
  ) VALUES (
    p_user_id,
    v_empresa_id,
    'Dueño',
    TRUE
  );

  -- Return the created empresa data
  SELECT json_build_object(
    'id', id,
    'nombre_empresa', nombre_empresa,
    'rnc', rnc,
    'tipo_empresa', tipo_empresa,
    'representante_legal', representante_legal,
    'cedula_representante', cedula_representante,
    'direccion_empresa', direccion_empresa,
    'correo_empresa', correo_empresa,
    'telefono_empresa', telefono_empresa,
    'pagina_web', pagina_web,
    'created_at', created_at,
    'updated_at', updated_at
  ) INTO v_result
  FROM empresas
  WHERE id = v_empresa_id;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.setup_new_company TO authenticated;

-- =====================================================
-- Add helpful comment
-- =====================================================
COMMENT ON FUNCTION public.setup_new_company IS
'Atomically creates a new company and establishes all required relationships for the creating user. Bypasses RLS to avoid recursion issues during initial setup.';
