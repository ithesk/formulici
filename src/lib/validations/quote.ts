import { z } from "zod";

/**
 * Validation schemas for quotes and quotations
 */

// Product schema for autocomplete
export const productSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, "El nombre del producto es requerido"),
  description: z.string().optional(),
  basePrice: z.number().min(0, "El precio debe ser mayor o igual a 0"),
  taxRate: z.number().min(0).max(100).default(18),
  unit: z.string().optional(),
});

export type Product = z.infer<typeof productSchema>;

// Create product schema (for inline creation)
export const createProductSchema = z.object({
  name: z.string().min(1, "El nombre del producto es requerido"),
  description: z.string().optional(),
  basePrice: z.number().min(0, "El precio debe ser mayor o igual a 0"),
  taxRate: z.number().min(0).max(100).default(18),
  unit: z.string().optional().default("UND"),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

// Quote line item schema
export const quoteLineSchema = z.object({
  id: z.string().optional(), // temporary ID for form management
  productId: z.string().uuid("Debe seleccionar un producto válido"),
  productName: z.string().min(1, "El nombre del producto es requerido"),
  description: z.string().optional(),
  quantity: z.number().min(0.01, "La cantidad debe ser mayor a 0"),
  unitPrice: z.number().min(0, "El precio debe ser mayor o igual a 0"),
  discount: z.number().min(0).max(100).default(0),
  taxRate: z.number().min(0).max(100).default(18),
  unit: z.string().optional(),
});

export type QuoteLine = z.infer<typeof quoteLineSchema>;

// Quote header schema
export const quoteHeaderSchema = z.object({
  clientId: z.string().uuid("Debe seleccionar un cliente válido"),
  clientName: z.string().min(1, "El nombre del cliente es requerido"),
  date: z.date().default(() => new Date()),
  currency: z.string().default("DOP"),
  tenderId: z.string().uuid().optional(),
  tenderName: z.string().optional(),
  notes: z.string().optional(),
  validUntil: z.date().optional(),
});

export type QuoteHeader = z.infer<typeof quoteHeaderSchema>;

// Complete quote schema
export const quoteSchema = z.object({
  header: quoteHeaderSchema,
  lines: z
    .array(quoteLineSchema)
    .min(1, "Debe agregar al menos una línea de producto")
    .refine(
      (lines) => lines.every((line) => line.quantity > 0),
      "Todas las líneas deben tener una cantidad mayor a 0"
    ),
});

export type Quote = z.infer<typeof quoteSchema>;

// Quote form schema (for React Hook Form)
export const quoteFormSchema = z.object({
  clientId: z.string().min(1, "Debe seleccionar un cliente"),
  clientName: z.string().min(1, "El nombre del cliente es requerido"),
  date: z.date().default(() => new Date()),
  currency: z.string().default("DOP"),
  tenderId: z.string().optional(),
  tenderName: z.string().optional(),
  notes: z.string().optional(),
  validUntil: z.date().optional(),
  lines: z
    .array(
      z.object({
        productId: z.string().min(1, "Debe seleccionar un producto"),
        productName: z.string().min(1, "El nombre del producto es requerido"),
        description: z.string().optional(),
        quantity: z
          .number({ invalid_type_error: "La cantidad debe ser un número" })
          .min(0.01, "La cantidad debe ser mayor a 0"),
        unitPrice: z
          .number({ invalid_type_error: "El precio debe ser un número" })
          .min(0, "El precio debe ser mayor o igual a 0"),
        discount: z
          .number({ invalid_type_error: "El descuento debe ser un número" })
          .min(0, "El descuento debe ser mayor o igual a 0")
          .max(100, "El descuento no puede ser mayor a 100%")
          .default(0),
        taxRate: z.number().min(0).max(100).default(18),
        unit: z.string().optional(),
      })
    )
    .min(1, "Debe agregar al menos una línea de producto"),
});

export type QuoteFormData = z.infer<typeof quoteFormSchema>;

// Client schema for autocomplete
export const clientSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  taxId: z.string().optional(),
});

export type Client = z.infer<typeof clientSchema>;

// Tender schema for autocomplete
export const tenderSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  reference: z.string().optional(),
  institution: z.string().optional(),
});

export type Tender = z.infer<typeof tenderSchema>;
