# Guía de Solución de Problemas - Módulo de Productos

## Problemas Comunes y Soluciones

### 1. Error: "products table does not exist"

**Síntomas:**
- Error 404 o 500 en /api/products
- Console error: "relation 'public.products' does not exist"

**Solución:**

```bash
# Opción 1: Con Supabase CLI
cd /Users/pabloholguin/desarrollo2/formulici
supabase db push

# Opción 2: Manualmente en Supabase Dashboard
# 1. Ve a SQL Editor
# 2. Copia el contenido de:
#    supabase/migrations/20250203000012_create_products_table.sql
# 3. Ejecuta el script
```

**Verificación:**
```sql
SELECT table_name
FROM information_schema.tables
WHERE table_name = 'products';
```

---

### 2. Error: "No autenticado" al buscar/crear productos

**Síntomas:**
- Status 401 en llamadas a /api/products
- No se cargan productos en el autocompletado
- Modal de crear producto falla

**Causas Posibles:**
1. Usuario no está logueado
2. Token de sesión expirado
3. Problemas con políticas RLS

**Solución:**

```bash
# 1. Verifica que estás logueado
# Revisa en las DevTools > Application > Local Storage
# Debe existir: supabase.auth.token

# 2. Si no hay token, haz logout/login
# O limpia la caché del navegador

# 3. Verifica políticas RLS
```

**Query SQL para verificar políticas:**
```sql
SELECT *
FROM pg_policies
WHERE tablename = 'products';

-- Debe haber 4 políticas:
-- 1. Users can view products from their organization
-- 2. Users can insert products in their organization
-- 3. Users can update products from their organization
-- 4. Users can delete products from their organization
```

---

### 3. Error: "Organización no encontrada"

**Síntomas:**
- Status 404: "Organización no encontrada"
- No se pueden crear ni buscar productos

**Causas:**
- El usuario no tiene relación con una empresa
- Tabla `usuarios_empresa` no tiene registro activo

**Solución:**

```sql
-- 1. Verifica la relación usuario-empresa
SELECT ue.*, e.nombre_empresa
FROM usuarios_empresa ue
JOIN empresas e ON e.id = ue.empresa_id
WHERE ue.usuario_id = 'TU_USER_ID'  -- Reemplaza con tu user ID
AND ue.activo = true;

-- 2. Si no hay resultados, crea la relación:
INSERT INTO usuarios_empresa (usuario_id, empresa_id, rol, activo)
VALUES (
  'TU_USER_ID',      -- Tu user ID de auth.users
  'TU_EMPRESA_ID',   -- ID de empresa existente
  'Admin',
  true
);
```

---

### 4. El autocompletado no muestra productos

**Síntomas:**
- El popover abre pero está vacío
- Dice "No se encontraron productos"
- Loading infinito

**Diagnóstico paso a paso:**

**Paso 1: Verificar que existen productos**
```sql
SELECT COUNT(*)
FROM products
WHERE org_id = 'TU_ORG_ID'
AND activo = true;
```

Si retorna 0, no hay productos. Crea algunos productos primero.

**Paso 2: Verificar llamada API**
```bash
# Abre DevTools > Network
# Busca llamada a: /api/products?search=...
# Verifica:
# - Status: Debe ser 200
# - Response: Debe contener array de productos
```

**Paso 3: Verificar console errors**
```bash
# Abre DevTools > Console
# Busca errores relacionados con:
# - ProductAutocomplete
# - /api/products
```

**Soluciones comunes:**

```tsx
// 1. Verifica que orgId se pasa correctamente
<ProductAutocomplete
  orgId={orgId}  // ← Debe ser un UUID válido
  onSelect={...}
/>

// 2. Verifica que el componente está montado
// En tender-items-table.tsx debe estar:
<ProductAutocomplete
  orgId={orgId}
  onSelect={(product) => handleProductSelect(index, product)}
  disabled={!editable}
/>
```

---

### 5. Error al crear nuevo producto desde el modal

**Síntomas:**
- Modal se cierra sin crear producto
- Error en toast: "Error al crear producto"
- Status 400 o 500

**Diagnóstico:**

**Paso 1: Verificar validaciones**
```typescript
// Los campos requeridos son:
{
  nombre: "string",      // Requerido, min 3 caracteres
  unidad: "string",      // Requerido, default "Unidad"
  org_id: "uuid",        // Auto-asignado

  // Opcionales:
  descripcion: "string",
  codigo_unspsc: "string",
  categoria: "string",
  precio_base: 0,
  impuesto_por_defecto: 0,
  activo: true
}
```

**Paso 2: Verificar errores en DevTools**
```bash
# Network tab:
# POST /api/products
# Status: 400 = Validación fallida
# Status: 500 = Error del servidor

# Console tab:
# Busca: [ProductCreateModal] Error
```

**Paso 3: Verificar políticas RLS**
```sql
-- Debe permitir INSERT para el usuario
SELECT * FROM products
WHERE org_id IN (
  SELECT empresa_id
  FROM usuarios_empresa
  WHERE usuario_id = auth.uid()
  AND activo = true
);
```

**Solución:**

```typescript
// En product-create-modal.tsx, verifica defaultValues:
const form = useForm<CreateProductInput>({
  resolver: zodResolver(createProductSchema),
  defaultValues: {
    org_id: orgId,           // ← Debe ser válido
    nombre: "",
    unidad: "Unidad",        // ← Default importante
    precio_base: 0,
    impuesto_por_defecto: 18,
    activo: true
  },
});
```

---

### 6. Los cálculos automáticos no funcionan

**Síntomas:**
- Totales no se actualizan al cambiar valores
- Subtotal, impuestos o total quedan en 0
- NaN aparece en los totales

**Diagnóstico:**

**Paso 1: Verificar valores numéricos**
```typescript
// En tender-items-table.tsx
const item = form.watch(`items.${index}`);

console.log('Cantidad:', item.cantidad, typeof item.cantidad);
console.log('Precio:', item.precio_unitario, typeof item.precio_unitario);
console.log('Impuestos:', item.impuestos, typeof item.impuestos);

// Todos deben ser numbers, no strings
```

**Paso 2: Verificar función de cálculo**
```typescript
function calculateItemTotal(item: TenderItemInput): number {
  const cantidad = Number(item.cantidad ?? 0);
  const precio = Number(item.precio_unitario ?? 0);
  const impuestos = Number(item.impuestos ?? 0);

  console.log('Valores convertidos:', { cantidad, precio, impuestos });

  const subtotal = cantidad * precio;
  const total = subtotal * (1 + impuestos / 100);

  console.log('Cálculos:', { subtotal, total });

  return Number.isFinite(total) ? total : 0;
}
```

**Soluciones:**

```tsx
// 1. Asegurar conversión a número en inputs
<Input
  type="number"
  value={field.value ?? 0}
  onChange={(e) => {
    const value = e.target.valueAsNumber;
    field.onChange(Number.isNaN(value) ? 0 : value);
  }}
/>

// 2. Usar useMemo para cálculos eficientes
const totales = useMemo(() => {
  const items = form.watch("items") || [];
  // ... cálculos
}, [form.watch("items")]);
```

---

### 7. Error: "Module not found" en imports

**Síntomas:**
- Error de compilación
- Pantalla blanca
- Cannot find module '@/...'

**Solución:**

```bash
# 1. Verifica que el archivo existe
ls -la src/app/(main)/tenders/_components/

# 2. Verifica los imports en tender-form.tsx
import { TenderItemsTable } from "./tender-items-table";

# 3. Si el error persiste, reinicia el servidor
# Ctrl+C para detener
npm run dev

# 4. Si aún falla, limpia caché
rm -rf .next
npm run dev
```

---

### 8. Estilos rotos o componentes mal renderizados

**Síntomas:**
- Diseño sin estilos
- Componentes sin colores
- Layout roto

**Solución:**

```bash
# 1. Verifica que Tailwind está corriendo
# El servidor debe mostrar: "compiled successfully"

# 2. Verifica tailwind.config.js
# content debe incluir:
content: [
  "./src/**/*.{js,ts,jsx,tsx,mdx}",
]

# 3. Si usas Shadcn/ui, verifica components.json existe

# 4. Reinicia el servidor
npm run dev
```

---

### 9. Productos no se auto-llenan al seleccionar

**Síntomas:**
- Seleccionas producto pero campos quedan vacíos
- Solo el nombre se llena

**Diagnóstico:**

```typescript
// En tender-items-table.tsx, función handleProductSelect
const handleProductSelect = (index: number, product: Product | null) => {
  if (!product) return;

  console.log('Producto seleccionado:', product);
  console.log('Index del item:', index);

  // Verifica cada setValue
  console.log('Setting descripcion:', product.nombre);
  form.setValue(`items.${index}.descripcion`, product.nombre);

  console.log('Setting precio:', product.precio_base);
  form.setValue(`items.${index}.precio_unitario`, Number(product.precio_base));

  // etc...
};
```

**Soluciones:**

```typescript
// 1. Asegurar conversión correcta de tipos
form.setValue(`items.${index}.precio_unitario`, Number(product.precio_base));
form.setValue(`items.${index}.impuestos`, Number(product.impuesto_por_defecto));

// 2. Manejar valores null/undefined
form.setValue(`items.${index}.codigo_unspsc`, product.codigo_unspsc || "");
form.setValue(`items.${index}.unidad`, product.unidad || "Unidad");
```

---

### 10. Error al guardar licitación completa

**Síntomas:**
- Formulario se envía pero falla
- Error: "No se pudo crear la licitación"
- Items no se guardan

**Diagnóstico:**

```typescript
// Verifica el payload que se envía
const onSubmit = async (data: CreateTenderInput) => {
  console.log('Datos a enviar:', JSON.stringify(data, null, 2));

  // Verifica items especialmente
  console.log('Items count:', data.items.length);
  data.items.forEach((item, i) => {
    console.log(`Item ${i}:`, item);
  });

  // ...
};
```

**Soluciones:**

```typescript
// 1. Verifica que items cumplen validación
// Cada item debe tener:
// - descripcion (min 3 caracteres)
// - unidad (min 1 carácter)
// - cantidad (> 0)
// - precio_unitario (>= 0)
// - impuestos (0-100)

// 2. Verifica que institucion_id existe
if (!data.institucion_id) {
  toast.error("Selecciona la institución convocante");
  return;
}

// 3. Revisa Network tab para ver el error exacto
// POST /api/tenders
// Response body tendrá detalles del error
```

---

## Comandos Útiles para Debugging

### Logs del Servidor
```bash
# Ver logs en tiempo real
npm run dev

# Ver con más detalle
npm run dev | tee server.log
```

### Logs de Base de Datos
```sql
-- Ver últimas queries
SELECT query, calls, total_time
FROM pg_stat_statements
ORDER BY total_time DESC
LIMIT 10;

-- Ver productos de tu organización
SELECT * FROM products
WHERE org_id = 'TU_ORG_ID'
ORDER BY created_at DESC;

-- Ver políticas RLS activas
SELECT * FROM pg_policies
WHERE tablename = 'products';
```

### DevTools del Navegador
```javascript
// En la consola del navegador

// Ver estado del form
// (si usas React DevTools)

// Ver productos cargados
localStorage.getItem('supabase.auth.token')

// Limpiar caché
localStorage.clear()
sessionStorage.clear()
```

---

## Checklist de Diagnóstico Rápido

Cuando algo no funciona, verifica en orden:

1. [ ] Servidor está corriendo sin errores
2. [ ] Estás logueado correctamente
3. [ ] Tienes una organización asociada
4. [ ] La tabla products existe
5. [ ] Las políticas RLS están activas
6. [ ] Hay productos en la base de datos (o puedes crear uno nuevo)
7. [ ] No hay errores en Console (F12)
8. [ ] No hay errores en Network tab (F12)
9. [ ] Los imports son correctos
10. [ ] El orgId se pasa correctamente a los componentes

---

## Recursos Adicionales

- **Documentación completa:** `MEJORAS_TENDERS.md`
- **Guía de implementación:** `IMPLEMENTACION_PASO_A_PASO.md`
- **Resumen ejecutivo:** `RESUMEN_IMPLEMENTACION.md`
- **Script de verificación:** `verify-implementation.sh`

---

## Obtener Ayuda

Si ninguna solución funciona:

1. **Revisa los logs del servidor** para errores específicos
2. **Copia el error exacto** de Console o Network
3. **Verifica las políticas RLS** en Supabase Dashboard
4. **Comprueba los datos de prueba** con queries SQL
5. **Ejecuta el script de verificación:** `bash verify-implementation.sh`

---

**Última actualización:** 2025-02-03
**Versión:** 1.0.0
