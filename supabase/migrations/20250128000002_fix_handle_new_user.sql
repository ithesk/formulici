-- =====================================================
-- FIX: Actualizar trigger handle_new_user para nuevo flujo
-- =====================================================

-- Actualizar la función para que el rol sea opcional inicialmente
-- Los usuarios sin empresa no tienen un rol asignado aún
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Crear perfil sin empresa y sin rol inicialmente
  -- El rol se asignará cuando el usuario cree o se una a una empresa
  INSERT INTO public.perfiles (id, nombre_completo, telefono, rol)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre_completo', ''),
    COALESCE(NEW.raw_user_meta_data->>'telefono', ''),
    'Usuario'  -- Rol por defecto temporal hasta que se una/cree empresa
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Nota: El rol 'Usuario' es temporal. Cuando el usuario:
-- - Crea una empresa → se cambia a 'Dueño'
-- - Se une por invitación → se asigna el rol de la invitación
-- - Se une por solicitud → se asigna el rol que apruebe el admin
