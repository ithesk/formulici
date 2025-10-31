-- Script de ejemplo para insertar productos de prueba
-- Este script es OPCIONAL y solo para desarrollo/testing
-- Reemplaza 'YOUR_ORG_ID' con un ID de organización válido

-- NOTA: Descomentar y ejecutar manualmente solo si quieres datos de prueba

/*
-- Productos de ejemplo para testing
INSERT INTO public.products (org_id, nombre, descripcion, codigo_unspsc, categoria, unidad, precio_base, impuesto_por_defecto, activo) VALUES
  -- Equipos informáticos
  ('YOUR_ORG_ID', 'Laptop HP ProBook 450 G10', 'Laptop profesional con procesador Intel Core i7-1355U, 16GB RAM DDR4, 512GB SSD NVMe, pantalla 15.6" Full HD, Windows 11 Pro', '43211503', 'Equipos informáticos', 'Unidad', 45000.00, 18.00, true),

  ('YOUR_ORG_ID', 'Monitor Dell 27" 4K', 'Monitor Dell UltraSharp U2723DE, 27 pulgadas, resolución 4K (3840x2160), panel IPS, DisplayPort, HDMI, USB-C', '43211507', 'Equipos informáticos', 'Unidad', 18500.00, 18.00, true),

  ('YOUR_ORG_ID', 'Teclado mecánico Logitech', 'Teclado mecánico inalámbrico Logitech MX Keys, retroiluminación inteligente, conexión Bluetooth y USB', '43211708', 'Periféricos', 'Unidad', 4200.00, 18.00, true),

  ('YOUR_ORG_ID', 'Mouse inalámbrico Logitech', 'Mouse inalámbrico ergonómico Logitech MX Master 3S, sensor de 8000 DPI, 7 botones programables', '43211710', 'Periféricos', 'Unidad', 3500.00, 18.00, true),

  -- Material de oficina
  ('YOUR_ORG_ID', 'Resma papel tamaño carta', 'Resma de papel bond blanco 20lb, 500 hojas, tamaño carta 8.5x11 pulgadas', '14111701', 'Material de oficina', 'Unidad', 280.00, 18.00, true),

  ('YOUR_ORG_ID', 'Bolígrafos Bic caja x50', 'Caja de 50 bolígrafos Bic Cristal, tinta azul, punta media 1.0mm', '44121501', 'Material de oficina', 'Caja', 450.00, 18.00, true),

  ('YOUR_ORG_ID', 'Carpetas manila tamaño oficio', 'Carpetas manila tamaño oficio, cartón resistente, color natural', '14111807', 'Material de oficina', 'Paquete', 320.00, 18.00, true),

  -- Mobiliario
  ('YOUR_ORG_ID', 'Silla ejecutiva ergonómica', 'Silla ejecutiva con soporte lumbar ajustable, reposabrazos 3D, base de aluminio, reclinación sincronizada', '56101501', 'Mobiliario', 'Unidad', 12500.00, 18.00, true),

  ('YOUR_ORG_ID', 'Escritorio ejecutivo L-Shape', 'Escritorio en forma de L, superficie de 180x160cm, estructura metálica, acabado en melamina color nogal', '56101506', 'Mobiliario', 'Unidad', 25000.00, 18.00, true),

  ('YOUR_ORG_ID', 'Archivador vertical 4 gavetas', 'Archivador vertical de 4 gavetas, estructura metálica, sistema de rieles telescópicos, cerradura de seguridad', '56101518', 'Mobiliario', 'Unidad', 15800.00, 18.00, true),

  -- Servicios
  ('YOUR_ORG_ID', 'Servicio de limpieza profunda oficina', 'Servicio de limpieza profunda de oficinas incluyendo desinfección, limpieza de ventanas, pisos y mobiliario', '76111505', 'Servicios', 'Servicio', 8500.00, 18.00, true),

  ('YOUR_ORG_ID', 'Mantenimiento preventivo equipos informáticos', 'Servicio de mantenimiento preventivo de equipos de cómputo, incluye limpieza física, actualización de software, diagnóstico', '81111508', 'Servicios TI', 'Hora', 1500.00, 18.00, true),

  ('YOUR_ORG_ID', 'Desarrollo de software a medida', 'Servicio de desarrollo de aplicaciones personalizadas, incluye análisis, diseño, implementación y soporte', '81111509', 'Servicios TI', 'Hora', 3500.00, 18.00, true),

  -- Equipos electrónicos
  ('YOUR_ORG_ID', 'Impresora multifuncional HP LaserJet', 'Impresora multifuncional láser HP LaserJet Pro MFP M428fdw, imprime/copia/escanea, dúplex automático, WiFi', '43211609', 'Equipos de oficina', 'Unidad', 22000.00, 18.00, true),

  ('YOUR_ORG_ID', 'Proyector Epson PowerLite', 'Proyector Epson PowerLite 2250U, 5000 lúmenes, resolución WUXGA (1920x1200), HDMI, VGA, WiFi', '45121516', 'Equipos audiovisuales', 'Unidad', 38500.00, 18.00, true),

  -- Material de construcción (para licitaciones de obras)
  ('YOUR_ORG_ID', 'Cemento gris 42.5kg', 'Saco de cemento Portland tipo I, uso general, 42.5 kilogramos', '30111602', 'Material de construcción', 'Saco', 385.00, 18.00, true),

  ('YOUR_ORG_ID', 'Varilla corrugada 1/2"', 'Varilla de acero corrugado grado 60, diámetro 1/2 pulgada (12.7mm), longitud 6 metros', '30111803', 'Material de construcción', 'Unidad', 285.00, 18.00, true),

  ('YOUR_ORG_ID', 'Pintura látex blanco interior', 'Pintura látex acrílica para interiores, color blanco, acabado mate, rendimiento 35-40 m²/galón', '31211509', 'Material de construcción', 'Galón', 950.00, 18.00, true),

  -- Vehículos y transporte
  ('YOUR_ORG_ID', 'Camioneta pick-up 4x4', 'Camioneta pick-up doble cabina 4x4, motor diesel 2.5L, capacidad de carga 1000kg', '25101600', 'Vehículos', 'Unidad', 1850000.00, 18.00, true),

  ('YOUR_ORG_ID', 'Servicio de transporte personal', 'Servicio de transporte de personal, incluye vehículo, conductor y combustible', '78101500', 'Servicios de transporte', 'Día', 4500.00, 18.00, true);

-- Verificar los productos insertados
-- SELECT id, nombre, categoria, precio_base FROM public.products WHERE org_id = 'YOUR_ORG_ID' ORDER BY categoria, nombre;
*/

-- Comentario: Este archivo contiene datos de ejemplo para desarrollo
COMMENT ON TABLE public.products IS 'Tabla de productos - Ver 20250203000013_seed_sample_products.sql para datos de ejemplo';
