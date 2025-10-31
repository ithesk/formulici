# Guía de Implementación Paso a Paso - Módulo de Productos en Licitaciones

## Paso 1: Aplicar Migraciones de Base de Datos

### Opción A: Usando Supabase CLI (Recomendado)

```bash
# 1. Asegúrate de estar en el directorio del proyecto
cd /Users/pabloholguin/desarrollo2/formulici

# 2. Si tienes Supabase CLI instalado, aplica las migraciones
supabase db push

# 3. O reinicia la base de datos local (esto aplicará todas las migraciones)
supabase db reset
```

### Opción B: Desde Supabase Dashboard

1. Ve a tu proyecto en https://supabase.com/dashboard
2. Navega a **SQL Editor**
3. Copia y pega el contenido de:
   ```
   /supabase/migrations/20250203000012_create_products_table.sql
   ```
4. Haz clic en **Run** para ejecutar la migración
5. Verifica que la tabla `products` se creó correctamente en la sección **Table Editor**

### Verificar la Migración

Ejecuta este query para verificar:

```sql
-- Verificar que la tabla existe
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name = 'products';

-- Verificar las políticas RLS
SELECT *
FROM pg_policies
WHERE tablename = 'products';

-- Verificar los índices
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'products';
```

## Paso 2: (Opcional) Cargar Datos de Prueba

Si quieres probar con datos de ejemplo:

1. Obtén el ID de tu organización:
   ```sql
   SELECT id, nombre_empresa FROM empresas LIMIT 1;
   ```

2. Edita el archivo `20250203000013_seed_sample_products.sql`:
   - Reemplaza `'YOUR_ORG_ID'` con tu ID de organización
   - Descomenta el script (quita los `/*` y `*/`)

3. Ejecuta el script en SQL Editor

## Paso 3: Verificar Archivos Creados

Asegúrate de que estos archivos existen en tu proyecto:

```bash
# Backend
✅ src/app/api/products/route.ts

# Validaciones
✅ src/lib/validations/product.ts

# Tipos
✅ src/types/database.ts (actualizado)

# Componentes
✅ src/app/(main)/tenders/_components/product-create-modal.tsx
✅ src/app/(main)/tenders/_components/product-autocomplete.tsx
✅ src/app/(main)/tenders/_components/tender-items-table.tsx
✅ src/app/(main)/tenders/_components/tender-form.tsx (actualizado)

# Migraciones
✅ supabase/migrations/20250203000012_create_products_table.sql
✅ supabase/migrations/20250203000013_seed_sample_products.sql

# Documentación
✅ MEJORAS_TENDERS.md
✅ IMPLEMENTACION_PASO_A_PASO.md (este archivo)
```

## Paso 4: Instalar Dependencias (si es necesario)

Las dependencias necesarias ya deberían estar instaladas, pero verifica:

```bash
npm install
# o
yarn install
# o
pnpm install
```

## Paso 5: Iniciar el Servidor de Desarrollo

```bash
npm run dev
# o
yarn dev
# o
pnpm dev
```

El servidor debería iniciar en http://localhost:3000

## Paso 6: Probar la Funcionalidad

### 6.1 Acceder al Módulo

1. Inicia sesión en la aplicación
2. Navega a: http://localhost:3000/tenders/create
3. Deberías ver el nuevo diseño de la tabla de ítems

### 6.2 Crear un Producto Nuevo

1. En la sección "Propuesta Económica", haz clic en **"Añadir ítem"**
2. En el campo "Producto/Servicio", haz clic para abrir el autocompletado
3. Haz clic en **"+ Crear nuevo producto"**
4. Completa el formulario del modal:
   - Nombre: "Laptop HP ProBook 450"
   - Descripción: "Laptop profesional con Intel i7..."
   - Código UNSPSC: "43211503"
   - Categoría: "Equipos informáticos"
   - Unidad: "Unidad"
   - Precio base: 45000
   - Impuesto por defecto: 18
5. Haz clic en **"Crear producto"**
6. El producto se creará y se auto-llenarán los campos del ítem

### 6.3 Buscar y Seleccionar Producto Existente

1. Agrega un nuevo ítem
2. Haz clic en el campo "Producto/Servicio"
3. Escribe para buscar (ej: "laptop")
4. Selecciona un producto de la lista
5. Verifica que se auto-completen:
   - Descripción
   - Código UNSPSC
   - Unidad
   - Precio unitario
   - Impuesto

### 6.4 Verificar Cálculos Automáticos

1. Modifica la **Cantidad** (ej: 5)
2. Observa cómo se actualiza automáticamente:
   - Subtotal del ítem
   - Impuestos del ítem
   - Total del ítem
   - Subtotal general
   - Impuestos totales
   - Total general

### 6.5 Probar Duplicar y Eliminar

1. Haz clic en el botón de **Copiar** (icono de dos páginas) en un ítem
2. Verifica que se crea una copia exacta
3. Haz clic en el botón de **Eliminar** (icono de basura)
4. Verifica que no puedes eliminar si solo hay 1 ítem

### 6.6 Guardar Licitación Completa

1. Completa todos los campos requeridos:
   - Título
   - Institución convocante
   - Número de proceso
   - Fecha de cierre
   - Al menos 1 ítem
2. Haz clic en **"Guardar licitación"**
3. Verifica que se guarda correctamente
4. Navega a la lista de licitaciones para confirmar

## Paso 7: Verificar API Endpoints

### Probar GET /api/products

```bash
# En tu navegador o con curl
curl http://localhost:3000/api/products?search=laptop
```

Respuesta esperada:
```json
{
  "data": [
    {
      "id": "uuid...",
      "nombre": "Laptop HP ProBook 450",
      "codigo_unspsc": "43211503",
      ...
    }
  ],
  "count": 1,
  "limit": 20,
  "offset": 0
}
```

### Probar POST /api/products

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Monitor Dell 27 pulgadas",
    "unidad": "Unidad",
    "precio_base": 18500,
    "impuesto_por_defecto": 18
  }'
```

## Paso 8: Solución de Problemas Comunes

### Error: "products table does not exist"

**Solución:**
```sql
-- Verifica si la tabla existe
SELECT * FROM information_schema.tables
WHERE table_name = 'products';

-- Si no existe, ejecuta la migración manualmente
-- Copia el contenido de 20250203000012_create_products_table.sql
```

### Error: "No autenticado" al crear producto

**Solución:**
- Asegúrate de estar logueado
- Verifica que tienes una organización asociada
- Revisa las políticas RLS en Supabase

### Error: No aparecen productos en el autocompletado

**Solución:**
- Verifica que tienes productos en tu organización
- Revisa la consola del navegador para errores de API
- Verifica que los productos estén marcados como activos

### Los totales no se calculan

**Solución:**
- Abre la consola del navegador (F12)
- Busca errores de JavaScript
- Verifica que los valores numéricos sean válidos
- Asegúrate de que `cantidad`, `precio_unitario` e `impuestos` sean números

### El modal no se abre

**Solución:**
- Verifica que los componentes UI existen en `/src/components/ui/`
- Revisa errores en la consola
- Asegúrate de que el orgId se está pasando correctamente

## Paso 9: Checklist de Testing Completo

Usa este checklist para verificar que todo funciona:

### Funcionalidad Básica
- [ ] La página /tenders/create carga sin errores
- [ ] Se muestra la nueva tabla de ítems
- [ ] El botón "Añadir ítem" funciona

### Autocompletado de Productos
- [ ] Al hacer clic se abre el popover
- [ ] Se pueden buscar productos existentes
- [ ] Los resultados muestran información relevante
- [ ] Se puede seleccionar un producto

### Creación de Productos
- [ ] El botón "+ Crear nuevo producto" abre el modal
- [ ] Todos los campos del modal funcionan
- [ ] Las validaciones funcionan correctamente
- [ ] Se puede guardar un producto nuevo
- [ ] El producto nuevo aparece en el autocompletado

### Auto-llenado
- [ ] Al seleccionar un producto se llenan los campos
- [ ] Descripción se llena correctamente
- [ ] Código UNSPSC se llena correctamente
- [ ] Unidad se llena correctamente
- [ ] Precio unitario se llena correctamente
- [ ] Impuesto se llena correctamente

### Edición Inline
- [ ] Se puede editar la cantidad
- [ ] Se puede editar el precio unitario
- [ ] Se puede editar el porcentaje de impuesto
- [ ] Se puede editar la descripción
- [ ] Se puede editar las notas

### Cálculos
- [ ] El subtotal del ítem se calcula correctamente
- [ ] Los impuestos del ítem se calculan correctamente
- [ ] El total del ítem se calcula correctamente
- [ ] El subtotal general es correcto
- [ ] Los impuestos totales son correctos
- [ ] El total general es correcto
- [ ] Los cálculos se actualizan en tiempo real

### Gestión de Líneas
- [ ] Se pueden agregar nuevas líneas
- [ ] Se pueden duplicar líneas existentes
- [ ] Se pueden eliminar líneas
- [ ] No se puede eliminar la última línea
- [ ] Los totales se actualizan al agregar/eliminar

### Validaciones
- [ ] No se aceptan precios negativos
- [ ] No se aceptan cantidades negativas o cero
- [ ] Los campos requeridos muestran error si están vacíos
- [ ] Los mensajes de error son claros

### Persistencia
- [ ] Se puede guardar una licitación nueva
- [ ] Se puede editar una licitación existente
- [ ] Los productos se mantienen al recargar la página
- [ ] Los cálculos se mantienen correctos

### Seguridad
- [ ] Solo se ven productos de la organización del usuario
- [ ] No se pueden ver productos de otras organizaciones
- [ ] Las políticas RLS funcionan correctamente

### UI/UX
- [ ] El diseño es limpio y profesional
- [ ] Los botones son fáciles de identificar
- [ ] Los mensajes de éxito/error aparecen
- [ ] La interfaz es responsive en móvil
- [ ] No hay elementos que se sobrepongan

## Paso 10: Siguientes Pasos

Una vez que todo funcione correctamente:

1. **Haz commit de los cambios:**
   ```bash
   git add .
   git commit -m "Implementar módulo de productos con tabla editable tipo Odoo"
   ```

2. **Considera estas mejoras futuras:**
   - Agregar descuentos por ítem
   - Implementar importación de productos desde Excel
   - Agregar imágenes a los productos
   - Crear categorías jerárquicas
   - Implementar historial de precios

3. **Documenta casos de uso específicos** para tu equipo

4. **Capacita a los usuarios** sobre las nuevas funcionalidades

## Soporte y Recursos

- **Documentación completa:** Ver `MEJORAS_TENDERS.md`
- **Código fuente:** Revisar archivos en `/src/app/(main)/tenders/_components/`
- **Validaciones:** Ver `/src/lib/validations/product.ts`
- **Migraciones:** Ver `/supabase/migrations/`

## Contacto

Si encuentras problemas o necesitas ayuda adicional, revisa:
1. Los logs del servidor en la terminal
2. La consola del navegador (F12)
3. Los logs de Supabase en el dashboard
4. Este documento y `MEJORAS_TENDERS.md`

---

**Nota:** Esta implementación es compatible con el flujo existente y no rompe funcionalidad anterior.
