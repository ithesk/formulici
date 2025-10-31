# Estructura de Archivos - Módulo de Productos

## Árbol de Archivos Creados/Modificados

```
formulici/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── products/
│   │   │       └── route.ts ................................ API REST de productos
│   │   │
│   │   └── (main)/
│   │       └── tenders/
│   │           ├── create/
│   │           │   └── page.tsx ............................ Página de creación
│   │           │
│   │           └── _components/
│   │               ├── product-autocomplete.tsx ............ Autocompletado con búsqueda
│   │               ├── product-create-modal.tsx ............ Modal para crear productos
│   │               ├── tender-items-table.tsx .............. Tabla editable tipo Odoo
│   │               └── tender-form.tsx ..................... Formulario principal (MODIFICADO)
│   │
│   ├── lib/
│   │   └── validations/
│   │       └── product.ts .................................. Schemas de validación Zod
│   │
│   └── types/
│       └── database.ts ..................................... Interfaces TypeScript (MODIFICADO)
│
├── supabase/
│   └── migrations/
│       ├── 20250203000012_create_products_table.sql ........ Migración principal
│       └── 20250203000013_seed_sample_products.sql ......... Datos de prueba (opcional)
│
├── MEJORAS_TENDERS.md ...................................... Documentación técnica completa
├── IMPLEMENTACION_PASO_A_PASO.md ........................... Guía de implementación
├── RESUMEN_IMPLEMENTACION.md ............................... Resumen ejecutivo
├── TROUBLESHOOTING.md ...................................... Solución de problemas
├── ESTRUCTURA_ARCHIVOS.md .................................. Este archivo
└── verify-implementation.sh ................................ Script de verificación
```

## Descripción Detallada de Archivos

### 🔧 Backend

#### `/src/app/api/products/route.ts`
**Propósito:** API REST para gestión de productos

**Endpoints:**
- `GET /api/products` - Buscar productos con filtros
- `POST /api/products` - Crear nuevo producto

**Funcionalidades:**
- Búsqueda con query parameters
- Validación con Zod
- Autenticación requerida
- Filtrado por organización
- Paginación incluida

**Dependencias:**
- `@/lib/supabase/server` - Cliente de Supabase
- `@/lib/validations/product` - Schemas de validación
- `@/types/database` - Tipos TypeScript

---

### 📝 Validaciones y Tipos

#### `/src/lib/validations/product.ts`
**Propósito:** Schemas de validación con Zod

**Exports:**
```typescript
- createProductSchema      // Validación para crear
- updateProductSchema      // Validación para actualizar
- searchProductsSchema     // Validación para búsqueda

// Tipos inferidos:
- CreateProductInput
- UpdateProductInput
- SearchProductsInput
```

**Validaciones incluidas:**
- Longitud de strings
- Rangos numéricos
- Campos requeridos
- Transformaciones de datos

---

#### `/src/types/database.ts`
**Propósito:** Definiciones de tipos TypeScript

**Interface agregada:**
```typescript
interface Product {
  id: string;
  org_id: string;
  nombre: string;
  descripcion?: string | null;
  codigo_unspsc?: string | null;
  categoria?: string | null;
  unidad: string;
  precio_base: string;
  impuesto_por_defecto: string;
  activo: boolean;
  created_at: string;
  updated_at: string;
}
```

---

### 🎨 Componentes Frontend

#### `/src/app/(main)/tenders/_components/product-autocomplete.tsx`
**Propósito:** Componente de autocompletado inteligente

**Props:**
```typescript
interface ProductAutocompleteProps {
  value?: string;
  onSelect: (product: Product | null) => void;
  orgId: string;
  disabled?: boolean;
  placeholder?: string;
}
```

**Características:**
- Búsqueda con debounce (300ms)
- Popover con lista de productos
- Opción "Crear nuevo producto"
- Estados de carga
- Integración con ProductCreateModal

**Componentes usados:**
- Popover (shadcn/ui)
- Command (shadcn/ui)
- Button (shadcn/ui)

---

#### `/src/app/(main)/tenders/_components/product-create-modal.tsx`
**Propósito:** Modal para crear productos sin salir de la pantalla

**Props:**
```typescript
interface ProductCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProductCreated: (product: Product) => void;
  orgId: string;
  defaultValues?: {
    nombre?: string;
    codigo_unspsc?: string;
  };
}
```

**Campos del formulario:**
- Nombre del producto (requerido)
- Descripción (opcional)
- Código UNSPSC (opcional)
- Categoría (opcional)
- Unidad de medida (requerido, default: "Unidad")
- Precio base (opcional, default: 0)
- Impuesto por defecto (opcional, default: 18%)
- Activo (checkbox, default: true)

**Componentes usados:**
- Dialog (shadcn/ui)
- Form + react-hook-form
- Input, Textarea (shadcn/ui)

---

#### `/src/app/(main)/tenders/_components/tender-items-table.tsx`
**Propósito:** Tabla editable tipo Odoo para gestión de ítems

**Props:**
```typescript
interface TenderItemsTableProps {
  form: UseFormReturn<CreateTenderInput>;
  editable: boolean;
  orgId: string;
}
```

**Características principales:**
- Integración con ProductAutocomplete
- Auto-llenado al seleccionar producto
- Edición inline de todos los campos
- Cálculos automáticos en tiempo real:
  - Subtotal por ítem
  - Impuestos por ítem
  - Total por ítem
  - Subtotal general
  - Impuestos totales
  - Total general
- Botones para agregar, duplicar, eliminar
- Validación mínima de 1 ítem

**Fórmulas de cálculo:**
```typescript
Subtotal = Cantidad × Precio Unitario
Impuestos = Subtotal × (% Impuesto / 100)
Total = Subtotal + Impuestos
```

**Componentes usados:**
- Card (shadcn/ui)
- Input, Textarea (shadcn/ui)
- Button (shadcn/ui)
- FormField (shadcn/ui)
- ProductAutocomplete (custom)

---

#### `/src/app/(main)/tenders/_components/tender-form.tsx` *(MODIFICADO)*
**Propósito:** Formulario principal de licitación

**Cambios realizados:**
1. ✅ Importado `TenderItemsTable`
2. ✅ Removido código duplicado de ítems
3. ✅ Reemplazada sección completa con `<TenderItemsTable />`
4. ✅ Removidas variables no usadas (`fields`, `append`, `remove`, `totalGeneral`)
5. ✅ Mantenida compatibilidad con flujo existente

**Antes:**
```tsx
// 180+ líneas de código repetitivo para cada ítem
{fields.map((field, index) => (
  <div>
    {/* Muchos FormFields... */}
  </div>
))}
```

**Después:**
```tsx
<TenderItemsTable form={form} editable={editable} orgId={orgId} />
```

---

### 🗄️ Base de Datos

#### `/supabase/migrations/20250203000012_create_products_table.sql`
**Propósito:** Migración principal para crear tabla de productos

**Contenido:**
1. **Tabla products** con todos los campos
2. **6 índices** para optimización:
   - `idx_products_org_id`
   - `idx_products_nombre`
   - `idx_products_codigo_unspsc`
   - `idx_products_categoria`
   - `idx_products_activo`
   - `idx_products_org_activo` (compuesto)

3. **Trigger automático** para `updated_at`

4. **4 políticas RLS** para seguridad:
   - SELECT: Ver productos de su organización
   - INSERT: Crear productos en su organización
   - UPDATE: Actualizar productos de su organización
   - DELETE: Eliminar productos de su organización

5. **Comentarios SQL** para documentación

---

#### `/supabase/migrations/20250203000013_seed_sample_products.sql`
**Propósito:** Datos de prueba opcionales (COMENTADOS)

**Contiene 20 productos de ejemplo:**
- Equipos informáticos (5)
- Material de oficina (3)
- Mobiliario (3)
- Servicios (3)
- Equipos electrónicos (2)
- Material de construcción (3)
- Vehículos y transporte (2)

**Uso:**
1. Reemplazar `'YOUR_ORG_ID'` con ID real
2. Descomentar el script
3. Ejecutar en SQL Editor

---

### 📚 Documentación

#### `/MEJORAS_TENDERS.md`
**Propósito:** Documentación técnica completa

**Secciones:**
- Resumen de cambios
- Archivos creados
- Características implementadas
- Estructura de BD
- API endpoints
- Pasos de implementación
- Testing checklist
- Mejoras futuras
- Problemas conocidos
- Changelog

**Audiencia:** Desarrolladores

---

#### `/IMPLEMENTACION_PASO_A_PASO.md`
**Propósito:** Guía práctica de implementación

**Contenido:**
- 10 pasos detallados
- Comandos exactos a ejecutar
- Opciones para diferentes escenarios
- Verificaciones en cada paso
- Checklist completo de testing
- Troubleshooting básico

**Audiencia:** Desarrolladores implementando

---

#### `/RESUMEN_IMPLEMENTACION.md`
**Propósito:** Resumen ejecutivo

**Contenido:**
- Vista general de alto nivel
- Archivos creados/modificados
- Características implementadas
- Stack tecnológico
- Testing checklist rápido
- Beneficios de negocio
- Métricas de éxito
- Próximos pasos

**Audiencia:** Managers, Product Owners

---

#### `/TROUBLESHOOTING.md`
**Propósito:** Solución de problemas comunes

**Contenido:**
- 10 problemas más frecuentes
- Diagnóstico paso a paso
- Soluciones con código
- Comandos útiles para debugging
- Checklist de diagnóstico rápido

**Audiencia:** Desarrolladores en producción

---

#### `/ESTRUCTURA_ARCHIVOS.md`
**Propósito:** Este archivo - Mapa de navegación

**Audiencia:** Todos

---

### 🔧 Scripts

#### `/verify-implementation.sh`
**Propósito:** Script de verificación automática

**Verifica:**
- ✅ Estructura de directorios
- ✅ Archivos backend
- ✅ Tipos TypeScript
- ✅ Componentes frontend
- ✅ Migraciones SQL
- ✅ Documentación
- ✅ Componentes UI necesarios
- ✅ Integración en tender-form
- ✅ Dependencias en package.json

**Uso:**
```bash
bash verify-implementation.sh
```

**Output:**
- Contador de verificaciones pasadas/fallidas
- Porcentaje de completitud
- Próximos pasos si todo está OK
- Diagnóstico si algo falla

---

## Flujo de Datos

```
┌─────────────────────────────────────────────────────────────┐
│                    Usuario en Browser                        │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│              /tenders/create (page.tsx)                      │
│  - Carga datos iniciales                                     │
│  - Obtiene orgId y responsables                              │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│              TenderForm (tender-form.tsx)                    │
│  - Gestiona estado del formulario                            │
│  - Valida con Zod                                            │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│          TenderItemsTable (tender-items-table.tsx)           │
│  - Renderiza tabla de ítems                                  │
│  - Calcula totales automáticamente                           │
└───────────────────────┬─────────────────────────────────────┘
                        │
         ┌──────────────┴──────────────┐
         │                              │
         ▼                              ▼
┌────────────────────┐      ┌─────────────────────────┐
│ ProductAutocomplete│      │  ProductCreateModal     │
│ - Busca productos  │◄─────┤  - Crea producto nuevo  │
│ - Llama API        │      │  - Valida campos        │
└────────┬───────────┘      └─────────┬───────────────┘
         │                              │
         └──────────────┬───────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│              GET/POST /api/products                          │
│  - Valida request con Zod                                    │
│  - Verifica autenticación                                    │
│  - Aplica políticas RLS                                      │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                  Supabase Database                           │
│  - Tabla: products                                           │
│  - Políticas RLS activas                                     │
│  - Índices para performance                                  │
└─────────────────────────────────────────────────────────────┘
```

---

## Dependencias Entre Archivos

```
tender-form.tsx
    │
    ├─► tender-items-table.tsx
    │       │
    │       ├─► product-autocomplete.tsx
    │       │       │
    │       │       ├─► product-create-modal.tsx
    │       │       │       │
    │       │       │       └─► POST /api/products
    │       │       │               │
    │       │       │               └─► validations/product.ts
    │       │       │
    │       │       └─► GET /api/products
    │       │               │
    │       │               └─► validations/product.ts
    │       │
    │       └─► validations/tender.ts (items)
    │
    └─► validations/tender.ts (completo)

database.ts (tipos usados por todos)
```

---

## Orden de Lectura Recomendado

**Para implementar por primera vez:**
1. `RESUMEN_IMPLEMENTACION.md` - Vista general
2. `IMPLEMENTACION_PASO_A_PASO.md` - Guía práctica
3. Ejecutar `verify-implementation.sh`
4. `MEJORAS_TENDERS.md` - Detalles técnicos

**Para entender el código:**
1. `database.ts` - Tipos
2. `validations/product.ts` - Validaciones
3. `api/products/route.ts` - Backend
4. `product-create-modal.tsx` - Modal
5. `product-autocomplete.tsx` - Autocompletado
6. `tender-items-table.tsx` - Tabla
7. `tender-form.tsx` - Integración

**Para resolver problemas:**
1. `TROUBLESHOOTING.md` - Problemas comunes
2. Ejecutar `verify-implementation.sh`
3. `IMPLEMENTACION_PASO_A_PASO.md` - Checklist

---

## Tamaños de Archivos

```
Backend:
  route.ts ............................ 4.6 KB
  product.ts .......................... 2.4 KB

Frontend:
  product-autocomplete.tsx ............ 6.7 KB
  product-create-modal.tsx ............ 9.3 KB
  tender-items-table.tsx .............. 15.0 KB
  tender-form.tsx (modificado) ........ ~13.0 KB

Base de Datos:
  create_products_table.sql ........... 4.0 KB
  seed_sample_products.sql ............ 5.2 KB

Documentación:
  MEJORAS_TENDERS.md .................. 9.8 KB
  IMPLEMENTACION_PASO_A_PASO.md ....... 10.0 KB
  RESUMEN_IMPLEMENTACION.md ........... 8.8 KB
  TROUBLESHOOTING.md .................. ~12.0 KB
  ESTRUCTURA_ARCHIVOS.md .............. Este archivo

Total líneas de código: ~1,500
Total documentación: ~4,000 palabras
```

---

## Comandos Rápidos

```bash
# Verificar implementación
bash verify-implementation.sh

# Aplicar migraciones
supabase db push

# Iniciar desarrollo
npm run dev

# Ver logs del servidor
npm run dev | tee server.log

# Limpiar caché
rm -rf .next && npm run dev
```

---

**Última actualización:** 2025-02-03
**Versión:** 1.0.0
**Estado:** ✅ Implementación completa
