import { z } from "zod";

import type { TenderEstado } from "@/types/database";

const estadoValues = [
  "borrador",
  "en_preparacion",
  "presentada",
  "subsanacion",
  "adjudicada",
  "perdida",
  "cancelada",
] as const;

const optionalDateSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || !Number.isNaN(Date.parse(value)), {
    message: "Ingresa una fecha válida (YYYY-MM-DD).",
  })
  .transform((value) => (value === "" ? null : value));

export const institutionNewSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, { message: "El nombre de la institución debe tener al menos 3 caracteres." })
    .max(200, { message: "El nombre de la institución no puede exceder 200 caracteres." }),
  rnc: z.string().trim().max(50, { message: "El RNC no puede exceder 50 caracteres." }).optional().or(z.literal("")),
  direccion: z
    .string()
    .trim()
    .max(500, { message: "La dirección no puede exceder 500 caracteres." })
    .optional()
    .or(z.literal("")),
  contacto_nombre: z
    .string()
    .trim()
    .max(200, { message: "El nombre de contacto no puede exceder 200 caracteres." })
    .optional()
    .or(z.literal("")),
  contacto_telefono: z
    .string()
    .trim()
    .max(50, { message: "El teléfono de contacto no puede exceder 50 caracteres." })
    .optional()
    .or(z.literal("")),
  contacto_email: z
    .string()
    .trim()
    .email({ message: "Ingresa un correo válido para el contacto." })
    .optional()
    .or(z.literal("")),
});

export const tenderItemSchema = z.object({
  id: z.string().uuid().optional(),
  codigo_unspsc: z
    .string()
    .trim()
    .max(32, { message: "El código UNSPSC no puede exceder 32 caracteres." })
    .optional()
    .or(z.literal("")),
  descripcion: z
    .string()
    .trim()
    .min(3, { message: "La descripción debe tener al menos 3 caracteres." })
    .max(500, { message: "La descripción no puede exceder 500 caracteres." }),
  unidad: z
    .string()
    .trim()
    .min(1, { message: "La unidad es requerida." })
    .max(100, { message: "La unidad no puede exceder 100 caracteres." }),
  cantidad: z.coerce
    .number({ invalid_type_error: "La cantidad debe ser un número." })
    .positive({ message: "La cantidad debe ser mayor a 0." })
    .max(1_000_000, { message: "La cantidad es demasiado alta." }),
  precio_unitario: z.coerce
    .number({ invalid_type_error: "El precio unitario debe ser un número." })
    .nonnegative({ message: "El precio unitario no puede ser negativo." })
    .max(100_000_000, { message: "El precio unitario es demasiado alto." }),
  impuestos: z.coerce
    .number({ invalid_type_error: "El impuesto debe ser un número." })
    .min(0, { message: "El impuesto no puede ser negativo." })
    .max(100, { message: "El impuesto no puede exceder 100%." })
    .default(0),
  notas: z
    .string()
    .trim()
    .max(500, { message: "Las notas no pueden exceder 500 caracteres." })
    .optional()
    .or(z.literal("")),
});

const baseTenderSchema = z.object({
  org_id: z.string().uuid({ message: "orgId inválido." }),
  titulo: z
    .string()
    .trim()
    .min(3, { message: "El título debe tener al menos 3 caracteres." })
    .max(200, { message: "El título no puede exceder 200 caracteres." }),
  institucion_id: z.string().uuid({ message: "Selecciona una institución válida." }).optional(),
  nueva_institucion: institutionNewSchema.optional(),
  num_proceso: z
    .string()
    .trim()
    .min(3, { message: "El número de proceso debe tener al menos 3 caracteres." })
    .max(120, { message: "El número de proceso no puede exceder 120 caracteres." }),
  modalidad: z
    .string()
    .trim()
    .max(120, { message: "La modalidad no puede exceder 120 caracteres." })
    .optional()
    .or(z.literal("")),
  fecha_publicacion: optionalDateSchema,
  fecha_cierre: z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "Ingresa una fecha de cierre válida (YYYY-MM-DD).",
    }),
  observaciones: z
    .string()
    .trim()
    .max(2000, { message: "Las observaciones no pueden exceder 2000 caracteres." })
    .optional()
    .or(z.literal("")),
  responsable_id: z.string().uuid({ message: "Responsable inválido." }).optional(),
  estado: z.enum(estadoValues).optional(),
  items: z.array(tenderItemSchema).min(1, { message: "Registra al menos un ítem." }),
});

export const createTenderSchema = baseTenderSchema.superRefine((data, ctx) => {
  if (!data.institucion_id && !data.nueva_institucion) {
    ctx.addIssue({
      path: ["institucion_id"],
      code: z.ZodIssueCode.custom,
      message: "Selecciona una institución o registra una nueva.",
    });
  }
});

export const updateTenderSchema = baseTenderSchema.omit({ org_id: true, items: true }).extend({
  id: z.string().uuid({ message: "ID de licitación inválido." }),
});

export const updateTenderWithItemsSchema = updateTenderSchema.extend({
  items: z.array(tenderItemSchema).min(1, { message: "Registra al menos un ítem." }).optional(),
});

export const updateTenderStatusSchema = z.object({
  id: z.string().uuid({ message: "ID de licitación inválido." }),
  estado: z.enum(estadoValues, { required_error: "Selecciona un estado válido." }),
  detalle: z
    .string()
    .trim()
    .max(500, { message: "El detalle no puede exceder 500 caracteres." })
    .optional()
    .or(z.literal("")),
});

export const duplicateTenderSchema = z.object({
  id: z.string().uuid({ message: "ID de licitación inválido." }),
  nuevo_num_proceso: z
    .string()
    .trim()
    .min(3, { message: "El número de proceso debe tener al menos 3 caracteres." })
    .max(120, { message: "El número de proceso no puede exceder 120 caracteres." }),
  titulo: z
    .string()
    .trim()
    .min(3, { message: "El título debe tener al menos 3 caracteres." })
    .max(200, { message: "El título no puede exceder 200 caracteres." })
    .optional(),
});

export type TenderItemInput = z.infer<typeof tenderItemSchema>;
export type CreateTenderInput = z.infer<typeof createTenderSchema>;
export type UpdateTenderInput = z.infer<typeof updateTenderSchema>;
export type UpdateTenderStatusInput = z.infer<typeof updateTenderStatusSchema>;
export type DuplicateTenderInput = z.infer<typeof duplicateTenderSchema>;
export type UpdateTenderWithItemsInput = z.infer<typeof updateTenderWithItemsSchema>;
export type NewInstitutionInput = z.infer<typeof institutionNewSchema>;
