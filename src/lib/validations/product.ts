import { z } from "zod";

// Schema para crear un nuevo producto
export const createProductSchema = z.object({
  org_id: z.string().uuid({ message: "ID de organización inválido." }),
  nombre: z
    .string()
    .trim()
    .min(3, { message: "El nombre del producto debe tener al menos 3 caracteres." })
    .max(200, { message: "El nombre del producto no puede exceder 200 caracteres." }),
  descripcion: z
    .string()
    .trim()
    .max(1000, { message: "La descripción no puede exceder 1000 caracteres." })
    .optional()
    .or(z.literal("")),
  codigo_unspsc: z
    .string()
    .trim()
    .max(32, { message: "El código UNSPSC no puede exceder 32 caracteres." })
    .optional()
    .or(z.literal("")),
  categoria: z
    .string()
    .trim()
    .max(100, { message: "La categoría no puede exceder 100 caracteres." })
    .optional()
    .or(z.literal("")),
  unidad: z
    .string()
    .trim()
    .min(1, { message: "La unidad es requerida." })
    .max(100, { message: "La unidad no puede exceder 100 caracteres." })
    .default("Unidad"),
  precio_base: z.coerce
    .number({ invalid_type_error: "El precio debe ser un número." })
    .nonnegative({ message: "El precio no puede ser negativo." })
    .max(100_000_000, { message: "El precio es demasiado alto." })
    .default(0),
  impuesto_por_defecto: z.coerce
    .number({ invalid_type_error: "El impuesto debe ser un número." })
    .min(0, { message: "El impuesto no puede ser negativo." })
    .max(100, { message: "El impuesto no puede exceder 100%." })
    .default(0),
  activo: z.boolean().default(true),
});

// Schema para actualizar un producto
export const updateProductSchema = createProductSchema
  .omit({ org_id: true })
  .partial()
  .extend({
    id: z.string().uuid({ message: "ID de producto inválido." }),
  });

// Schema para búsqueda de productos
export const searchProductsSchema = z.object({
  search: z.string().trim().max(200).optional(),
  org_id: z.string().uuid({ message: "ID de organización inválido." }),
  limit: z.coerce.number().min(1).max(100).default(20),
  offset: z.coerce.number().min(0).default(0),
  activo: z.coerce.boolean().optional(),
});

// Tipos inferidos
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type SearchProductsInput = z.infer<typeof searchProductsSchema>;
