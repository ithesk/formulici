# Tender Economic Proposal Components - Implementation Summary

This document describes the implementation of the new tender components adapted from the quotes functionality.

## Overview

The tender economic proposal section has been reimplemented using a simplified approach based on the quotes components. The new implementation provides a cleaner, more maintainable alternative to the existing DataGrid-based approach.

---

## Files Read (From Quotes)

### Quote Components
1. **`/Users/pabloholguin/desarrollo2/formulici/src/components/quotes/quote-form.tsx`**
   - Main form component using React Hook Form
   - Form structure and layout patterns
   - Submit handling and API integration

2. **`/Users/pabloholguin/desarrollo2/formulici/src/components/quotes/quote-lines-table.tsx`**
   - Editable table with Field Arrays
   - Product autocomplete functionality
   - Inline product creation
   - Add/remove/duplicate line operations

3. **`/Users/pabloholguin/desarrollo2/formulici/src/components/quotes/totals-box.tsx`**
   - Automatic totals calculation
   - Subtotal, tax, and total display

4. **`/Users/pabloholguin/desarrollo2/formulici/src/components/quotes/create-product-dialog.tsx`**
   - Dialog for creating products inline
   - Product form validation

5. **`/Users/pabloholguin/desarrollo2/formulici/src/components/quotes/index.ts`**
   - Component exports

### Supporting Files
6. **`/Users/pabloholguin/desarrollo2/formulici/src/lib/validations/quote.ts`**
   - Zod schemas for quotes
   - Type definitions (Product, QuoteLine, QuoteFormData)

7. **`/Users/pabloholguin/desarrollo2/formulici/src/lib/utils/calculations.ts`**
   - Line item calculations
   - Quote totals calculations
   - Currency formatting

8. **`/Users/pabloholguin/desarrollo2/formulici/src/lib/utils.ts`**
   - Utility functions (debounce, formatCurrency)

### Existing Tender Files (For Context)
9. **`/Users/pabloholguin/desarrollo2/formulici/src/app/(main)/tenders/create/page.tsx`**
   - Current tender create page

10. **`/Users/pabloholguin/desarrollo2/formulici/src/app/(main)/tenders/_components/tender-form.tsx`**
    - Existing tender form (complex, with DataGrid)

11. **`/Users/pabloholguin/desarrollo2/formulici/src/app/(main)/tenders/_components/tender-items-table.tsx`**
    - Existing items table using MUI DataGrid

12. **`/Users/pabloholguin/desarrollo2/formulici/src/lib/validations/tender.ts`**
    - Tender validation schemas
    - Type definitions (TenderItemInput, CreateTenderInput)

---

## Files Created (New Tender Components)

### 1. `/Users/pabloholguin/desarrollo2/formulici/src/components/tenders/tender-lines-table.tsx`
**Purpose:** Editable table for tender economic proposal items

**Key Features:**
- Uses React Hook Form's `useFieldArray` for dynamic item management
- Product autocomplete with search functionality
- Inline product creation dialog integration
- Add, duplicate, and remove item operations
- Real-time total calculations per line
- Field validation with error display
- Columns: Product/Service, UNSPSC Code, Unit, Quantity, Unit Price, ITBIS %, Total, Actions

**Adaptations from Quotes:**
- Changed `lines` to `items` (tender terminology)
- Added `codigo_unspsc` field (UNSPSC code - specific to tenders)
- Removed `discount` field (not used in tenders)
- Changed field names to match tender schema:
  - `productName` → `descripcion`
  - `unitPrice` → `precio_unitario`
  - `taxRate` → `impuestos`
  - `unit` → `unidad`

### 2. `/Users/pabloholguin/desarrollo2/formulici/src/components/tenders/totals-box.tsx`
**Purpose:** Display calculated totals for the economic proposal

**Key Features:**
- Automatic calculation of subtotal, tax, and total
- Real-time updates as items change
- Currency formatting (DOP by default)

**Adaptations from Quotes:**
- Changed prop type from `QuoteLine[]` to `TenderItemInput[]`
- Removed discount display (tenders don't use discounts)
- Updated field mapping for tender data structure

### 3. `/Users/pabloholguin/desarrollo2/formulici/src/components/tenders/tender-form.tsx`
**Purpose:** Main form component for creating/editing tenders

**Key Features:**
- Complete form with process information and economic proposal
- Institution selection
- Process number and modality fields
- Publication and closing dates
- Responsible person assignment
- Internal observations/notes
- Integration with TenderLinesTable and TotalsBox
- Form validation using Zod
- API submission handling

**Adaptations from Quotes:**
- Renamed from "Cotización" to "Licitación" throughout
- Added tender-specific fields:
  - `num_proceso` (Process number)
  - `modalidad` (Modality - e.g., "Compras menores")
  - `institucion_id` (Institution ID)
  - `fecha_publicacion` (Publication date)
  - `fecha_cierre` (Closing date)
  - `responsable_id` (Responsible person)
- Removed quote-specific fields (client, tender reference)
- Changed section title to "Propuesta Económica" (Economic Proposal)
- Added modality dropdown with common options

### 4. `/Users/pabloholguin/desarrollo2/formulici/src/components/tenders/index.ts`
**Purpose:** Central export file for tender components

**Exports:**
- `TenderForm`
- `TenderLinesTable`
- `TotalsBox`
- `CreateProductDialog` (reused from quotes)

### 5. `/Users/pabloholguin/desarrollo2/formulici/src/app/(main)/tenders/create-simple/page.tsx`
**Purpose:** Alternative create page using the new simplified components

**Key Features:**
- Server-side data fetching for institutions and responsables
- Integration with the new TenderForm component
- Cleaner, more maintainable implementation

---

## Key Differences: Quotes vs Tenders

| Aspect | Quotes | Tenders |
|--------|--------|---------|
| **Main Entity** | Quote/Cotización | Tender/Licitación |
| **Line Items** | `lines` | `items` |
| **Description Field** | `productName` | `descripcion` |
| **Price Field** | `unitPrice` | `precio_unitario` |
| **Tax Field** | `taxRate` | `impuestos` |
| **Unit Field** | `unit` | `unidad` |
| **Additional Fields** | - | `codigo_unspsc` (UNSPSC code) |
| **Discount** | Yes (0-100%) | No |
| **Client** | Required | Not used |
| **Institution** | Optional reference | Required (convocante) |
| **Process Info** | - | `num_proceso`, `modalidad`, dates |
| **Responsible** | - | Optional assignment |

---

## Data Flow

### 1. Form Initialization
```typescript
// Default values set in TenderForm
defaultValues: {
  org_id: orgId,
  titulo: "",
  institucion_id: undefined,
  num_proceso: "",
  modalidad: "",
  fecha_publicacion: "",
  fecha_cierre: "",
  observaciones: "",
  responsable_id: defaultResponsableId,
  estado: "borrador",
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
}
```

### 2. Item Management
- **Add Item:** `append()` adds new item to `items` array
- **Remove Item:** `remove(index)` removes item (minimum 1 required)
- **Duplicate Item:** `append()` with copied values
- **Edit Item:** Direct field updates through `setValue()`

### 3. Product Search
```typescript
// Search triggered on typing (debounced 300ms)
fetch(`/api/products?search=${searchTerm}&limit=10&activo=true`)

// Product selection auto-fills:
- descripcion (product name)
- precio_unitario (base price)
- impuestos (tax rate)
- unidad (unit)
```

### 4. Calculations
```typescript
// Line total = (quantity × unitPrice) × (1 + taxRate/100)
const lineTotal = calculateLineTotal({
  quantity: item.cantidad,
  unitPrice: item.precio_unitario,
  discount: 0,
  taxRate: item.impuestos,
});

// Form totals
const totals = calculateQuoteTotals(items);
// Returns: { subtotal, totalDiscount, totalTax, total }
```

### 5. Form Submission
```typescript
POST /api/tenders
Body: CreateTenderInput

Response: {
  success: true,
  data: {
    id: "uuid",
    tender: { ...tenderData }
  }
}
```

---

## Integration Points

### 1. Product API
- **Endpoint:** `GET /api/products?search={term}&limit=10&activo=true`
- **Used by:** TenderLinesTable autocomplete
- **Returns:** Product list with id, nombre, descripcion, precio_base, impuesto_por_defecto, unidad

### 2. Tender API
- **Endpoint:** `POST /api/tenders`
- **Used by:** TenderForm onSubmit
- **Payload:** CreateTenderInput (validated by Zod)

### 3. Shared Components
- **CreateProductDialog:** Reused from quotes (no changes needed)
- **UI Components:** Button, Input, Select, Card, etc. from shadcn/ui
- **Autocomplete:** From MUI (Material-UI)

---

## Validation Schema

The components use the existing tender validation schema from `/lib/validations/tender.ts`:

```typescript
export const createTenderSchema = z.object({
  org_id: z.string().uuid(),
  titulo: z.string().min(3).max(200),
  institucion_id: z.string().uuid().optional(),
  num_proceso: z.string().min(3).max(120),
  modalidad: z.string().max(120).optional(),
  fecha_publicacion: optionalDateSchema,
  fecha_cierre: z.string().refine(validDate),
  observaciones: z.string().max(2000).optional(),
  responsable_id: z.string().uuid().optional(),
  estado: z.enum([...]),
  items: z.array(tenderItemSchema).min(1),
});

export const tenderItemSchema = z.object({
  id: z.string().uuid().optional(),
  codigo_unspsc: z.string().max(32).optional(),
  descripcion: z.string().min(3).max(500),
  unidad: z.string().min(1).max(100),
  cantidad: z.coerce.number().positive().max(1_000_000),
  precio_unitario: z.coerce.number().nonnegative().max(100_000_000),
  impuestos: z.coerce.number().min(0).max(100).default(0),
  notas: z.string().max(500).optional(),
});
```

---

## Usage Instructions

### Option 1: Use New Simplified Components

Navigate to `/tenders/create-simple` to use the new implementation:

```typescript
// The page automatically loads:
// - Organizations institutions
// - Available responsables
// - Default form values

// No additional setup required
```

### Option 2: Replace Existing Implementation

To use the new components in the main `/tenders/create` page:

1. Update `/src/app/(main)/tenders/create/page.tsx`:
```typescript
// Change import
import { TenderForm } from "@/components/tenders/tender-form";

// Add institutions fetch
const { data: institutions } = await supabase
  .from("org_institutions")
  .select("id, nombre")
  .eq("empresa_id", orgId)
  .order("nombre", { ascending: true });

// Update component props
<TenderForm
  orgId={orgId}
  institutions={institutions}
  responsables={responsables}
  defaultResponsableId={defaultResponsableId}
/>
```

### Option 3: Integrate into Existing Form

To add only the economic proposal section to an existing form:

```typescript
import { TenderLinesTable, TotalsBox } from "@/components/tenders";

// Inside your form
<FormProvider {...methods}>
  <form onSubmit={handleSubmit(onSubmit)}>
    {/* Your existing fields */}

    <Card>
      <CardHeader>
        <CardTitle>Propuesta Económica</CardTitle>
      </CardHeader>
      <CardContent>
        <TenderLinesTable />
      </CardContent>
    </Card>

    <TotalsBox items={watch("items")} />
  </form>
</FormProvider>
```

---

## Testing Checklist

### Basic Functionality
- [ ] Form loads with default values
- [ ] Can enter process information (title, institution, dates)
- [ ] Can add new item rows
- [ ] Can remove item rows (minimum 1 enforced)
- [ ] Can duplicate item rows
- [ ] Totals calculate correctly

### Product Search
- [ ] Autocomplete triggers on typing (2+ characters)
- [ ] Shows loading state while searching
- [ ] Displays search results
- [ ] Shows "Create new" option
- [ ] Selecting product auto-fills fields
- [ ] Manual typing works (freeSolo)

### Product Creation
- [ ] "Create new" opens dialog
- [ ] Can create product inline
- [ ] New product auto-fills current row
- [ ] Created product available in future searches

### Calculations
- [ ] Line totals update on quantity change
- [ ] Line totals update on price change
- [ ] Line totals update on tax rate change
- [ ] Subtotal sums all line subtotals
- [ ] Tax sums all line taxes
- [ ] Total = Subtotal + Tax
- [ ] Totals format as currency (DOP)

### Validation
- [ ] Required fields show errors
- [ ] Numeric fields validate (min/max)
- [ ] Date fields validate format
- [ ] Form submission blocked if invalid
- [ ] Error messages display clearly

### Form Submission
- [ ] Submit button shows loading state
- [ ] Success shows toast notification
- [ ] Redirects to tender detail/list
- [ ] Errors show toast notification
- [ ] Form data persists on error

---

## Comparison: Old vs New Implementation

### Old Implementation (DataGrid)
**File:** `/app/(main)/tenders/_components/tender-items-table.tsx`

**Pros:**
- Professional grid appearance
- Built-in sorting/filtering
- Advanced editing features

**Cons:**
- Complex state management (rowModesModel)
- Heavy dependency (MUI DataGrid)
- Difficult to customize
- More code (540+ lines)
- Steeper learning curve
- Harder to debug

### New Implementation (Table)
**File:** `/components/tenders/tender-lines-table.tsx`

**Pros:**
- Simple, clean code (380 lines)
- Standard React Hook Form patterns
- Easy to understand and modify
- Lightweight (uses shadcn/ui)
- Consistent with quotes implementation
- Better product search UX

**Cons:**
- No built-in sorting/filtering
- Manual cell editing setup
- Less "enterprise" appearance

---

## Dependencies

### Required Packages
- `react-hook-form` - Form management
- `@hookform/resolvers` - Zod resolver
- `zod` - Schema validation
- `@mui/material` - Autocomplete component
- `sonner` - Toast notifications
- `lucide-react` - Icons

### UI Components (shadcn/ui)
- Button
- Input
- Label
- Textarea
- Card
- Table
- Select
- Dialog

### Utilities
- `/lib/utils/calculations.ts` - Calculation functions
- `/lib/utils.ts` - Debounce, format functions
- `/lib/validations/tender.ts` - Validation schemas

---

## Future Enhancements

### Short-term
1. Add PDF generation functionality
2. Add email sending functionality
3. Add item notes/description field display
4. Add bulk import from CSV/Excel
5. Add item templates/catalog

### Medium-term
1. Add sorting and filtering to table
2. Add item search within table
3. Add column customization
4. Add keyboard shortcuts
5. Add undo/redo functionality

### Long-term
1. Add collaborative editing
2. Add version history
3. Add item comparison
4. Add pricing analysis
5. Add integration with procurement systems

---

## Troubleshooting

### Issue: Products not loading
- Check API endpoint `/api/products` is working
- Verify `activo=true` filter is correct
- Check network tab for errors
- Verify Supabase connection

### Issue: Totals not calculating
- Check all numeric fields are numbers (not strings)
- Verify calculation functions imported correctly
- Check browser console for errors
- Verify `items` array structure

### Issue: Form not submitting
- Check validation errors in form state
- Verify all required fields filled
- Check API endpoint `/api/tenders` exists
- Check network tab for API errors

### Issue: Autocomplete not working
- Verify MUI packages installed
- Check Autocomplete import path
- Verify productOptions state updating
- Check debounce function working

---

## Migration Guide

### From DataGrid to New Components

1. **Backup current implementation**
```bash
cp -r src/app/\(main\)/tenders/_components src/app/\(main\)/tenders/_components.backup
```

2. **Update imports in create page**
```typescript
// Before
import { TenderForm } from "../_components/tender-form";

// After
import { TenderForm } from "@/components/tenders/tender-form";
```

3. **Add institutions fetch** (if not already present)
```typescript
const { data: institutions } = await supabase
  .from("org_institutions")
  .select("id, nombre")
  .eq("empresa_id", orgId);
```

4. **Update component props**
```typescript
<TenderForm
  orgId={orgId}
  institutions={institutions}
  responsables={responsables}
  defaultResponsableId={defaultResponsableId}
/>
```

5. **Test thoroughly** using the checklist above

6. **Remove old components** once confirmed working

---

## Support and Questions

For questions or issues:
1. Check this documentation first
2. Review the quotes implementation (reference)
3. Check component comments and inline documentation
4. Review React Hook Form documentation
5. Check Zod validation documentation

---

## Summary

The new tender components provide a simplified, maintainable alternative to the DataGrid implementation while maintaining all core functionality. The components follow the same patterns as quotes, making the codebase more consistent and easier to maintain.

**Key Benefits:**
- Simpler code (~30% less code)
- Easier to understand and modify
- Consistent with quotes implementation
- Better product search UX
- Cleaner form validation
- Less dependencies

**Files Created:**
- `/src/components/tenders/tender-form.tsx` (300 lines)
- `/src/components/tenders/tender-lines-table.tsx` (380 lines)
- `/src/components/tenders/totals-box.tsx` (45 lines)
- `/src/components/tenders/index.ts` (12 lines)
- `/src/app/(main)/tenders/create-simple/page.tsx` (60 lines)

**Total:** ~800 lines of clean, maintainable code

---

*Document generated: 2025-10-30*
*Implementation based on quotes components adapted for tenders*
