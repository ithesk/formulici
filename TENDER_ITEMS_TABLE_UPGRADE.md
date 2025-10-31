# Actualización Tender Items Table - MUI DataGrid

## Resumen de Cambios

Se ha reescrito completamente el componente `tender-items-table.tsx` para usar **MUI X DataGrid** en lugar de HTML básico, resolviendo el problema de controlled/uncontrolled inputs y mejorando la experiencia de edición inline tipo Odoo.

## Archivos Modificados

### 1. `/src/app/(main)/tenders/_components/tender-items-table.tsx`
**REESCRITO COMPLETAMENTE** con MUI X DataGrid

### 2. `/src/app/(main)/tenders/_components/product-autocomplete-cell.tsx`
**NUEVO ARCHIVO** - Componente de autocompletado para edición inline en celdas

### 3. `/package.json`
**ACTUALIZADO** - Dependencias MUI agregadas:
- `@mui/material`
- `@mui/x-data-grid`
- `@emotion/react`
- `@emotion/styled`

## Características Implementadas

### Edición Inline con MUI DataGrid
- Tabla totalmente editable con doble clic en celdas
- Modo de edición por fila (`editMode="row"`)
- Enter para guardar cambios, Escape para cancelar
- Validaciones en tiempo real

### Columnas Configuradas

| Campo | Tipo | Editable | Características |
|-------|------|----------|----------------|
| Producto/Servicio | text | Sí | Autocompletado con búsqueda |
| Código UNSPSC | text | Sí | Campo opcional |
| Unidad | text | Sí | Ej: Unidad, Pieza, Metro |
| Cantidad | number | Sí | Min: 0, validación automática |
| Precio Unitario | number | Sí | Min: 0, formato moneda |
| ITBIS (%) | number | Sí | Rango: 0-100% |
| Subtotal | number | No | Calculado automáticamente |
| Impuestos | number | No | Calculado automáticamente |
| Total | number | No | Calculado automáticamente |
| Acciones | actions | - | Duplicar y Eliminar |

### Autocompletado de Productos (ProductAutocompleteCell)

#### Características:
- Búsqueda en tiempo real con debounce (300ms)
- Lista de productos del catálogo de la organización
- Opción "Crear nuevo producto" integrada
- Auto-llenado de campos al seleccionar:
  - Descripción
  - Código UNSPSC
  - Unidad
  - Precio unitario
  - ITBIS por defecto

#### Flujo de Uso:
1. Usuario hace doble clic en la columna "Producto/Servicio"
2. Se abre el autocompletado
3. Usuario escribe para buscar
4. Opciones:
   - Seleccionar producto existente (auto-llena todos los campos)
   - Crear nuevo producto (abre modal, luego auto-llena)

### Cálculos Automáticos

Implementados en `processRowUpdate`:

```typescript
Subtotal = Cantidad × Precio Unitario
Impuestos = Subtotal × (ITBIS / 100)
Total = Subtotal + Impuestos
```

Los cálculos se actualizan automáticamente al cambiar cualquier campo.

### Acciones de Fila

#### Añadir Ítem
- Botón en toolbar superior
- Agrega fila vacía
- Pone la fila en modo edición automáticamente
- Focus en campo "Producto/Servicio"

#### Duplicar Ítem
- Icono de copiar en columna Acciones
- Duplica toda la fila con sus valores
- Útil para items similares

#### Eliminar Ítem
- Icono de papelera en columna Acciones
- Elimina la fila
- Deshabilitado si solo hay 1 item (mínimo requerido)

### Totales Generales

Panel de resumen debajo de la tabla:
- **Subtotal**: Suma de todos los subtotales
- **ITBIS e Impuestos**: Suma de todos los impuestos
- **Total General**: Subtotal + Impuestos

Formato en pesos dominicanos (DOP).

### Integración con React Hook Form

La DataGrid está completamente sincronizada con el formulario:

```typescript
// Watch changes from form
const formItems = form.watch("items") || [];

// Update form on row changes
form.setValue("items", updatedItems, { shouldValidate: true });
```

Esto mantiene la validación de Zod activa y los datos sincronizados.

## Solución a Problemas

### Problema 1: Error Controlled/Uncontrolled ✅ RESUELTO

**Antes:**
```tsx
<Input {...field} />  // field.value podía ser undefined
```

**Ahora:**
```tsx
// MUI DataGrid maneja los valores correctamente
descripcion: item.descripcion || "",
codigo_unspsc: item.codigo_unspsc || "",
cantidad: item.cantidad ?? 1,
precio_unitario: item.precio_unitario ?? 0,
```

Todos los campos tienen valores por defecto, eliminando el problema de undefined.

### Problema 2: NO usaba MUI DataGrid ✅ RESUELTO

**Antes:**
- Tabla HTML con divs y FormFields
- Edición en formularios separados por item
- Sin edición inline

**Ahora:**
- MUI X DataGrid professional
- Edición inline tipo Odoo
- Columnas configurables
- Toolbar integrado

## Guía de Uso

### Para el Usuario Final

1. **Ver items**: La tabla muestra todos los items de la licitación
2. **Editar item**: Doble clic en cualquier celda
3. **Buscar producto**: Doble clic en "Producto/Servicio", empieza a escribir
4. **Agregar item**: Click en "Añadir ítem" en la parte superior
5. **Duplicar item**: Click en icono de copiar (útil para items similares)
6. **Eliminar item**: Click en icono de papelera
7. **Guardar cambios**: Presiona Enter o click fuera de la fila

### Para Desarrolladores

#### Agregar nueva columna:

```typescript
const columns: GridColDef<GridTenderItem>[] = [
  // ... columnas existentes
  {
    field: "nueva_columna",
    headerName: "Nueva Columna",
    width: 150,
    editable: editable,
    type: "number", // o "string", "boolean", etc.
    valueParser: (value) => {
      // Validación y parsing
      return parseFloat(value);
    },
    valueFormatter: (value) => {
      // Formateo para display
      return value.toFixed(2);
    }
  }
];
```

#### Modificar cálculos:

Editar las funciones en `/src/app/(main)/tenders/_components/tender-items-table.tsx`:

```typescript
function calculateItemSubtotal(item: Partial<GridTenderItem>): number {
  // Tu lógica aquí
}

function calculateItemTax(item: Partial<GridTenderItem>): number {
  // Tu lógica aquí
}

function calculateItemTotal(item: Partial<GridTenderItem>): number {
  // Tu lógica aquí
}
```

#### Personalizar autocompletado:

Editar `/src/app/(main)/tenders/_components/product-autocomplete-cell.tsx`

## Validaciones Implementadas

1. **Cantidad**: Debe ser > 0
2. **Precio Unitario**: Debe ser >= 0
3. **ITBIS**: Debe estar entre 0-100%
4. **Descripción**: Mínimo 3 caracteres (validación Zod)
5. **Unidad**: Campo requerido
6. **Mínimo 1 item**: No se puede eliminar el último item

## Estilos y UX

- Focus outline azul al editar celdas
- Hover effects en botones de acciones
- Formateo automático de moneda en DOP
- Iconos de Lucide React para acciones
- Mensajes de ayuda para usuarios nuevos
- Responsive (tabla scrolleable en móviles)

## Testing Recomendado

### Casos de Prueba:

1. ✅ Crear nueva licitación con 1 item
2. ✅ Agregar múltiples items
3. ✅ Editar valores numéricos (cantidad, precio)
4. ✅ Buscar y seleccionar producto del catálogo
5. ✅ Crear nuevo producto desde la tabla
6. ✅ Duplicar item existente
7. ✅ Eliminar item (no el último)
8. ✅ Verificar cálculos automáticos
9. ✅ Cancelar edición con Escape
10. ✅ Guardar licitación completa

### Comandos:

```bash
# Desarrollo
npm run dev

# Build de producción
npm run build

# Linting
npm run lint
```

## Próximas Mejoras (Opcionales)

- [ ] Drag & drop para reordenar items
- [ ] Exportar tabla a Excel/CSV
- [ ] Filtros por columna
- [ ] Ordenamiento por columna
- [ ] Historial de cambios
- [ ] Comentarios por item
- [ ] Adjuntar archivos por item
- [ ] Vista de impresión optimizada

## Referencias

- [MUI X DataGrid Docs](https://mui.com/x/react-data-grid/)
- [MUI X DataGrid Editing](https://mui.com/x/react-data-grid/editing/)
- [React Hook Form](https://react-hook-form.com/)
- [Zod Validation](https://zod.dev/)

## Notas Técnicas

### Performance
- `useMemo` para columnas y rows para evitar re-renders
- `useCallback` para handlers y toolbar
- Debounce en búsqueda de productos (300ms)

### Tipos TypeScript
- `GridTenderItem` extiende `TenderItemInput` con campos calculados
- Tipos completos para todos los props y handlers
- Type-safe con Zod schemas

### Estado
- Estado del formulario: React Hook Form
- Estado de la grid: MUI DataGrid (rowModesModel)
- Sincronización bidireccional entre ambos

---

**Fecha de implementación**: 2025-10-30
**Versión**: 2.0.0
**Status**: ✅ Producción Ready
