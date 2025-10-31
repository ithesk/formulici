-- Crear tabla de productos
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  codigo_unspsc VARCHAR(32),
  categoria VARCHAR(100),
  unidad VARCHAR(100) NOT NULL DEFAULT 'Unidad',
  precio_base DECIMAL(15, 2) NOT NULL DEFAULT 0,
  impuesto_por_defecto DECIMAL(5, 2) NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para mejorar el rendimiento
CREATE INDEX idx_products_org_id ON public.products(org_id);
CREATE INDEX idx_products_nombre ON public.products(nombre);
CREATE INDEX idx_products_codigo_unspsc ON public.products(codigo_unspsc);
CREATE INDEX idx_products_categoria ON public.products(categoria);
CREATE INDEX idx_products_activo ON public.products(activo);

-- Índice compuesto para búsquedas frecuentes
CREATE INDEX idx_products_org_activo ON public.products(org_id, activo);

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.update_products_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar updated_at
CREATE TRIGGER trigger_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.update_products_updated_at();

-- Políticas RLS (Row Level Security)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Política: Los usuarios pueden ver productos de su organización
CREATE POLICY "Users can view products from their organization"
  ON public.products
  FOR SELECT
  USING (
    org_id IN (
      SELECT ue.empresa_id
      FROM public.usuarios_empresa ue
      WHERE ue.usuario_id = auth.uid()
      AND ue.activo = true
    )
  );

-- Política: Los usuarios pueden insertar productos en su organización
CREATE POLICY "Users can insert products in their organization"
  ON public.products
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT ue.empresa_id
      FROM public.usuarios_empresa ue
      WHERE ue.usuario_id = auth.uid()
      AND ue.activo = true
    )
  );

-- Política: Los usuarios pueden actualizar productos de su organización
CREATE POLICY "Users can update products from their organization"
  ON public.products
  FOR UPDATE
  USING (
    org_id IN (
      SELECT ue.empresa_id
      FROM public.usuarios_empresa ue
      WHERE ue.usuario_id = auth.uid()
      AND ue.activo = true
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT ue.empresa_id
      FROM public.usuarios_empresa ue
      WHERE ue.usuario_id = auth.uid()
      AND ue.activo = true
    )
  );

-- Política: Los usuarios pueden eliminar productos de su organización
CREATE POLICY "Users can delete products from their organization"
  ON public.products
  FOR DELETE
  USING (
    org_id IN (
      SELECT ue.empresa_id
      FROM public.usuarios_empresa ue
      WHERE ue.usuario_id = auth.uid()
      AND ue.activo = true
    )
  );

-- Comentarios para documentación
COMMENT ON TABLE public.products IS 'Catálogo de productos y servicios por organización';
COMMENT ON COLUMN public.products.org_id IS 'ID de la organización propietaria del producto';
COMMENT ON COLUMN public.products.nombre IS 'Nombre del producto o servicio';
COMMENT ON COLUMN public.products.descripcion IS 'Descripción detallada del producto';
COMMENT ON COLUMN public.products.codigo_unspsc IS 'Código UNSPSC para clasificación estándar';
COMMENT ON COLUMN public.products.categoria IS 'Categoría o grupo del producto';
COMMENT ON COLUMN public.products.unidad IS 'Unidad de medida (Unidad, Pieza, Metro, etc.)';
COMMENT ON COLUMN public.products.precio_base IS 'Precio base de referencia';
COMMENT ON COLUMN public.products.impuesto_por_defecto IS 'Porcentaje de impuesto por defecto (ITBIS u otro)';
COMMENT ON COLUMN public.products.activo IS 'Indica si el producto está activo o archivado';
