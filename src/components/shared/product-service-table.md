# ProductServiceTable

Componente reutilizable para gestionar tablas de productos/servicios en formularios de licitaciones, cotizaciones y otros documentos.

## Características

- Búsqueda de productos existentes con autocompletado
- Creación de nuevos productos desde la tabla
- Cálculo automático de totales por línea
- Duplicación y eliminación de líneas
- Validación de formularios integrada
- Configuración flexible (código UNSPSC opcional, número mínimo de líneas)
- **Actualización automática de totales** al cambiar valores

## Uso

```tsx
import { ProductServiceTable } from "@/components/shared/product-service-table";
import { FormProvider, useForm } from "react-hook-form";

function MyForm() {
  const methods = useForm({
    defaultValues: {
      items: [
        {
          descripcion: "",
          codigo_unspsc: "",
          unidad: "UND",
          cantidad: 1,
          precio_unitario: 0,
          impuestos: 18,
          notas: "",
        },
      ],
    },
  });

  return (
    <FormProvider {...methods}>
      <form>
        <ProductServiceTable
          fieldName="items"
          showUnspscCode={true}
          minLines={1}
        />
      </form>
    </FormProvider>
  );
}
```

## Props

| Prop | Tipo | Default | Descripción |
|------|------|---------|-------------|
| `fieldName` | `string` | `"items"` | Nombre del campo en el formulario (ej: "items", "lines") |
| `showUnspscCode` | `boolean` | `true` | Mostrar la columna de código UNSPSC |
| `minLines` | `number` | `1` | Número mínimo de líneas requeridas |
| `className` | `string` | `""` | Clase CSS adicional para el contenedor |

## Estructura de datos

Cada item en el array debe tener la siguiente estructura:

```typescript
interface LineItem {
  descripcion: string;        // Nombre del producto/servicio
  codigo_unspsc?: string;     // Código UNSPSC (opcional)
  unidad: string;             // Unidad de medida (UND, KG, etc.)
  cantidad: number;           // Cantidad
  precio_unitario: number;    // Precio unitario sin impuestos
  impuestos: number;          // Tasa de impuestos (%)
  notas?: string;             // Notas adicionales (opcional)
}
```

## Integración con TotalsBox

El componente está diseñado para funcionar con `TotalsBox` que calcula automáticamente:
- Subtotal
- ITBIS total
- Total general

```tsx
import { TotalsBox } from "@/components/tenders/totals-box";

<ProductServiceTable fieldName="items" />
<TotalsBox items={watch("items")} currency="DOP" />
```

## Corrección de actualización de totales

El componente incluye correcciones para asegurar que los totales se actualicen correctamente en tiempo real:

1. **En ProductServiceTable**:
   - Los inputs de cantidad, precio unitario e impuestos fuerzan una actualización del formulario usando `setTimeout(() => setValue(fieldName, [...items]))` después de cada cambio.
   - Las operaciones de agregar, duplicar y eliminar líneas también fuerzan la actualización.
   - Esto asegura que los totales se recalculen inmediatamente al modificar cualquier valor.

2. **En TotalsBox y TenderProposalSection**:
   - Se usa un `itemsKey` basado en `JSON.stringify` para detectar cambios en los valores de los items, no solo en la referencia del array.
   - Se incluye `items.length` como dependencia adicional del `useMemo` para detectar cuando se agregan o eliminan items.

### Ejemplo de corrección aplicada:

```tsx
// En handlers de agregar/duplicar/eliminar
const handleAddLine = () => {
  append({ /* new item */ });
  // Force re-render to update totals
  setTimeout(() => {
    const currentItems = watch(fieldName);
    setValue(fieldName, [...currentItems], { shouldValidate: false });
  }, 0);
};

// En inputs de cantidad/precio/impuestos
onChange={(e) => {
  const newValue = parseFloat(e.target.value) || 0;
  field.onChange(newValue);
  // Force update to trigger totals recalculation
  setTimeout(() => setValue(fieldName, [...items]), 0);
}}

// En componentes de totales
const itemsKey = JSON.stringify(
  items.map((item) => ({
    cantidad: item.cantidad || 0,
    precio_unitario: item.precio_unitario || 0,
    impuestos: item.impuestos || 0,
  }))
);

const totales = useMemo(() => {
  return calculateQuoteTotals(/* ... */);
}, [itemsKey, items.length]); // Detecta cambios en valores Y longitud
```

## Funcionalidades adicionales

- **Búsqueda de productos**: Busca productos existentes escribiendo en el campo de descripción
- **Crear producto nuevo**: Opción para crear un producto nuevo directamente desde el autocomplete
- **Duplicar línea**: Botón para duplicar una línea existente
- **Eliminar línea**: Botón para eliminar líneas (respetando el mínimo configurado)
- **Cálculo automático**: El total de cada línea se calcula automáticamente

## Ejemplo completo

Ver el uso en:
- [tender-form.tsx](../tenders/tender-form.tsx) - Formulario de licitaciones
