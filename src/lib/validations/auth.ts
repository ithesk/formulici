import { z } from "zod";

// Validación de formato RNC dominicano (XXX-XXXXX-X o XXX-XXXXXX-X)
const rncRegex = /^\d{3}-\d{5,8}-\d{1}$/;

// Validación de formato cédula dominicana (XXX-XXXXXXX-X)
const cedulaRegex = /^\d{3}-\d{7}-\d{1}$/;

// Validación de formato E.164 para teléfonos internacionales
const telefonoRegex = /^\+?[1-9]\d{1,14}$/;

// Schema para registro de usuario (simplificado - sin rol)
export const registroUsuarioSchema = z
  .object({
    nombre_completo: z
      .string()
      .min(3, { message: "El nombre debe tener al menos 3 caracteres." })
      .max(100, { message: "El nombre no puede exceder 100 caracteres." }),
    email: z.string().email({ message: "Por favor ingrese un email válido." }),
    password: z
      .string()
      .min(8, { message: "La contraseña debe tener al menos 8 caracteres." })
      .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula." })
      .regex(/[a-z]/, { message: "Debe contener al menos una minúscula." })
      .regex(/[0-9]/, { message: "Debe contener al menos un número." }),
    confirmPassword: z.string(),
    telefono: z
      .string()
      .regex(telefonoRegex, {
        message: "Formato inválido. Use formato internacional: +1 809 555 1234",
      })
      .optional()
      .or(z.literal("")),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmPassword"],
  });

// Schema para datos de empresa
export const empresaSchema = z.object({
  nombre_empresa: z
    .string()
    .min(3, { message: "El nombre de la empresa debe tener al menos 3 caracteres." })
    .max(200, { message: "El nombre no puede exceder 200 caracteres." }),
  rnc: z.string().regex(rncRegex, {
    message: "Formato de RNC inválido. Use el formato: 131-99999-3",
  }),
  tipo_empresa: z.enum(["SRL", "EIRL", "S.A.", "Persona Física"], {
    required_error: "Debe seleccionar un tipo de empresa.",
  }),
  representante_legal: z
    .string()
    .min(3, { message: "El nombre del representante debe tener al menos 3 caracteres." })
    .max(100, { message: "El nombre no puede exceder 100 caracteres." }),
  cedula_representante: z.string().regex(cedulaRegex, {
    message: "Formato de cédula inválido. Use el formato: 001-1234567-8",
  }),
  direccion_empresa: z
    .string()
    .min(10, { message: "La dirección debe tener al menos 10 caracteres." })
    .max(500, { message: "La dirección no puede exceder 500 caracteres." }),
  correo_empresa: z.string().email({ message: "Por favor ingrese un email válido." }),
  telefono_empresa: z.string().regex(telefonoRegex, {
    message: "Formato inválido. Use formato internacional: +1 809 555 4444",
  }),
  pagina_web: z
    .string()
    .url({ message: "Por favor ingrese una URL válida." })
    .optional()
    .or(z.literal("")),
});

// Schema para login
export const loginSchema = z.object({
  email: z.string().email({ message: "Por favor ingrese un email válido." }),
  password: z.string().min(6, { message: "La contraseña debe tener al menos 6 caracteres." }),
  remember: z.boolean().optional(),
});

// Schema para unirse a empresa por RNC
export const unirseEmpresaSchema = z.object({
  rnc: z.string().regex(rncRegex, {
    message: "Formato de RNC inválido. Use el formato: 131-99999-3",
  }),
  mensaje: z
    .string()
    .min(10, { message: "El mensaje debe tener al menos 10 caracteres." })
    .max(500, { message: "El mensaje no puede exceder 500 caracteres." })
    .optional(),
});

// Tipos inferidos
export type RegistroUsuarioInput = z.infer<typeof registroUsuarioSchema>;
export type EmpresaInput = z.infer<typeof empresaSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UnirseEmpresaInput = z.infer<typeof unirseEmpresaSchema>;
