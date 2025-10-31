# Interfaz de Cotización tipo Odoo - Implementación Completa

## Descripción

Implementación completa de una interfaz de cotización/propuesta económica tipo Odoo usando:
- Next.js 14 (App Router, TypeScript)
- React Hook Form + useFieldArray
- MUI Components (Autocomplete, TextField)
- Shadcn UI (Table, Dialog, Button, Input, etc.)
- Zod para validaciones
- Tailwind CSS para estilos

## Características Implementadas

### ✅ Encabezado de Cotización
- Campo de cliente (autocompletable - preparado para integración futura)
- Campo de fecha con selector
- Campo de moneda (por defecto DOP)
- Campo de licitación/tender (opcional)
- Campo de notas

### ✅ Tabla Editable de Productos
- **Autocomplete de productos** contra `/api/products?search=...`
- **Creación inline de productos** con Dialog modal
- **Cálculos automáticos** por línea (cantidad × precio - descuento + ITBIS)
- **Field Arrays** con React Hook Form para agregar/eliminar líneas
- **Duplicar líneas** de productos
- **Validaciones en tiempo real** con Zod

### ✅ Creación Inline de Productos
- Dialog modal con formulario de creación
- Campos: nombre, descripción, precio base, ITBIS (%)
- Al crear, el producto se inserta automáticamente en la línea activa
- POST a `/api/products`

### ✅ Cálculos Automáticos
- **Subtotal**: suma de (cantidad × precio) de todas las líneas
- **Descuentos**: aplicados por línea (%)
- **ITBIS (18%)**: calculado sobre el monto después del descuento
- **Total general**: actualizado en tiempo real
- Formato de moneda en DOP

### ✅ Validaciones (Zod)
- Cliente requerido
- Mínimo 1 línea de producto
- Cantidad > 0, Precio ≥ 0
- Descuento entre 0-100%
- Mensajes de error visibles en inputs

### ✅ Acciones
- **Guardar Borrador**: guarda la cotización como draft
- **Generar PDF**: placeholder (próximamente)
- **Enviar**: placeholder (próximamente)

## Estructura de Archivos

```
formulici/
├── src/
│   ├── app/
│   │   ├── (main)/
│   │   │   └── quotes/
│   │   │       ├── page.tsx              # Lista de cotizaciones
│   │   │       └── new/
│   │   │           └── page.tsx          # Nueva cotización
│   │   └── api/
│   │       ├── products/
│   │       │   └── route.ts              # GET/POST productos (ya existía)
│   │       └── quotes/
│   │           └── route.ts              # POST/GET cotizaciones
│   ├── components/
│   │   └── quotes/
│   │       ├── create-product-dialog.tsx # Dialog de creación de productos
│   │       ├── quote-form.tsx            # Formulario principal
│   │       ├── quote-lines-table.tsx     # Tabla editable con Field Arrays
│   │       └── totals-box.tsx            # Caja de totales
│   └── lib/
│       ├── utils/
│       │   ├── calculations.ts           # Lógica de cálculos
│       │   └── utils.ts                  # Utilidades (con debounce agregado)
│       └── validations/
│           └── quote.ts                  # Schemas de Zod
└── migrations/
    └── quotes_tables.sql                 # Migración de BD
```

## Base de Datos

### Tabla: `quotes`
```sql
- id: UUID (PK)
- org_id: UUID (FK a empresas)
- client_id: TEXT
- client_name: TEXT (requerido)
- tender_id: UUID (FK a licitaciones, opcional)
- tender_name: TEXT
- date: TIMESTAMPTZ
- valid_until: TIMESTAMPTZ
- currency: TEXT (default 'DOP')
- subtotal: TEXT
- total_discount: TEXT
- total_tax: TEXT
- total: TEXT
- notes: TEXT
- status: TEXT (draft, sent, approved, rejected, expired)
- created_at, updated_at, created_by
```

### Tabla: `quote_lines`
```sql
- id: UUID (PK)
- quote_id: UUID (FK a quotes)
- line_number: INTEGER
- product_id: UUID (FK a products, nullable)
- product_name: TEXT (requerido)
- description: TEXT
- quantity: TEXT
- unit: TEXT (default 'UND')
- unit_price: TEXT
- discount: TEXT (%)
- tax_rate: TEXT (%)
- created_at, updated_at
```

## Instalación y Configuración

### 1. Ejecutar Migración de Base de Datos

```bash
# Opción 1: Usando Supabase CLI
npx supabase db push --file migrations/quotes_tables.sql

# Opción 2: Copiar y ejecutar SQL directamente en Supabase Dashboard
# Ir a: SQL Editor → Pegar contenido de quotes_tables.sql → Run
```

### 2. Verificar Dependencias

Todas las dependencias necesarias ya están instaladas:
- ✅ React Hook Form
- ✅ @hookform/resolvers
- ✅ Zod
- ✅ MUI Material (@mui/material)
- ✅ Emotion React/Styled
- ✅ Shadcn UI components
- ✅ Sonner (toasts)

### 3. Acceder a la Aplicación

```bash
npm run dev
```

Navegar a: `http://localhost:3000/quotes`

## Uso

### Crear una Nueva Cotización

1. Ir a `/quotes` y hacer clic en "Nueva Cotización"
2. Completar información del cliente y fecha
3. En la tabla de productos:
   - Buscar un producto existente en el autocomplete
   - O hacer clic en "+ Crear nuevo producto" para crearlo inline
4. Ajustar cantidad, precio y descuento según necesidad
5. Los totales se calculan automáticamente
6. Hacer clic en "Guardar Borrador" para crear la cotización

### Editar Líneas de Productos

- **Agregar línea**: Hacer clic en "+ Añadir Producto"
- **Duplicar línea**: Hacer clic en el ícono de copia
- **Eliminar línea**: Hacer clic en el ícono de basura
- **Cambiar producto**: Usar el autocomplete para buscar otro producto

### Crear Producto Inline

1. Empezar a escribir en el autocomplete de producto
2. Hacer clic en "+ Crear nuevo producto [nombre]"
3. Completar el formulario en el dialog:
   - Nombre (requerido)
   - Descripción (opcional)
   - Precio Base (requerido)
   - ITBIS % (default 18)
   - Unidad (default UND)
4. El producto se crea y se selecciona automáticamente en la línea

## Cálculos

### Por Línea
```typescript
baseAmount = cantidad × precio_unitario
discountAmount = (descuento% / 100) × baseAmount
taxableAmount = baseAmount - discountAmount
taxAmount = (taxRate% / 100) × taxableAmount
lineTotal = taxableAmount + taxAmount
```

### Totales Generales
```typescript
subtotal = Σ(baseAmount de todas las líneas)
totalDiscount = Σ(discountAmount de todas las líneas)
totalTax = Σ(taxAmount de todas las líneas)
total = subtotal - totalDiscount + totalTax
```

## API Endpoints

### GET `/api/products`
Buscar productos con autocompletado.

**Query params:**
- `search`: Término de búsqueda (min 2 caracteres)
- `limit`: Límite de resultados (default 20)
- `activo`: Filtrar por productos activos (true/false)

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "nombre": "Producto A",
      "descripcion": "Descripción...",
      "precio_base": "100.00",
      "impuesto_por_defecto": "18.00",
      "unidad": "UND"
    }
  ],
  "count": 10
}
```

### POST `/api/products`
Crear nuevo producto.

**Body:**
```json
{
  "nombre": "Nuevo Producto",
  "descripcion": "Descripción opcional",
  "precio_base": 100,
  "impuesto_por_defecto": 18,
  "unidad": "UND",
  "activo": true
}
```

### POST `/api/quotes`
Crear nueva cotización.

**Body:**
```json
{
  "clientName": "Cliente ABC",
  "date": "2025-10-30T00:00:00Z",
  "currency": "DOP",
  "lines": [
    {
      "productId": "uuid",
      "productName": "Producto A",
      "quantity": 10,
      "unitPrice": 100,
      "discount": 5,
      "taxRate": 18
    }
  ]
}
```

### GET `/api/quotes`
Listar cotizaciones.

**Query params:**
- `limit`: Límite de resultados (default 20)
- `offset`: Offset para paginación (default 0)

## Estilos

### Tailwind CSS
- Fondo: `bg-gray-50` (página), `bg-white` (tarjetas)
- Bordes: `rounded-xl`, `shadow-sm`
- Botones primarios: `bg-blue-600 hover:bg-blue-700 text-white`
- Inputs con foco: `focus:ring-2 focus:ring-blue-500`
- Tabla: `bg-gray-50` en `thead`, `border` en filas

### Tipografía
- Font: Inter/Roboto (configurado en Tailwind)
- Títulos: `font-bold text-gray-900`
- Textos: `text-gray-600`
- Totales: `font-bold text-blue-600`

## Próximas Funcionalidades

### Pendientes
- [ ] Implementar generación de PDF con jsPDF
- [ ] Implementar envío por email
- [ ] Agregar autocomplete real para clientes
- [ ] Agregar historial de versiones
- [ ] Implementar firma digital
- [ ] Agregar plantillas de cotización
- [ ] Dashboard con estadísticas

## Troubleshooting

### Error: "No se encontraron productos"
- Verificar que existan productos activos en la base de datos
- Verificar que el endpoint `/api/products` esté funcionando
- Verificar permisos RLS en Supabase

### Error: "Error al crear cotización"
- Verificar que las tablas `quotes` y `quote_lines` existan
- Verificar que se haya ejecutado la migración SQL
- Verificar políticas RLS en Supabase
- Verificar que el usuario tenga una empresa asignada (`org_id`)

### Los totales no se actualizan
- Verificar que React Hook Form esté registrando los campos correctamente
- Verificar que `watch()` esté observando el campo `lines`
- Abrir DevTools y verificar errores en consola

### El autocomplete no busca productos
- Verificar que la función `debounce` esté funcionando
- Verificar Network tab para ver si las peticiones se están haciendo
- Verificar que el término de búsqueda tenga al menos 2 caracteres

## Notas Técnicas

### Por qué TEXT para números en BD
Los montos se almacenan como TEXT en la base de datos para preservar precisión decimal y evitar problemas de redondeo con floating point. Se convierten a número en la aplicación cuando se necesitan para cálculos.

### Field Arrays Performance
Se usa `useFieldArray` de React Hook Form en lugar de state normal para mejor performance y manejo automático de validaciones en arrays dinámicos.

### Debounce en Autocomplete
El autocomplete usa debounce (300ms) para evitar hacer requests excesivos mientras el usuario escribe.

### MUI + Shadcn UI
Se combina MUI (Autocomplete, TextField) con Shadcn UI (Button, Dialog, Table) para aprovechar las fortalezas de cada librería:
- MUI: Autocomplete robusto con loading states
- Shadcn: Componentes ligeros y customizables

## Soporte

Para reportar bugs o solicitar nuevas funcionalidades, crear un issue en el repositorio del proyecto.

---

**Implementado por:** Claude Code
**Fecha:** 30 de octubre de 2025
**Versión:** 1.0.0
