import * as z from "zod";

export const BootstrapFormSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, { error: "El nombre de la empresa debe tener al menos 2 caracteres." }),
  name: z.string().trim().min(2, { error: "El nombre debe tener al menos 2 caracteres." }),
  email: z.email({ error: "Introduce un email válido." }).trim(),
  password: z.string().min(8, { error: "La contraseña debe tener al menos 8 caracteres." }),
});

export const LoginFormSchema = z.object({
  email: z.email({ error: "Introduce un email válido." }).trim(),
  password: z.string().min(1, { error: "Introduce tu contraseña." }),
});

export const TeammateFormSchema = z.object({
  name: z.string().trim().min(2, { error: "El nombre debe tener al menos 2 caracteres." }),
  email: z.email({ error: "Introduce un email válido." }).trim(),
  password: z.string().min(8, { error: "La contraseña debe tener al menos 8 caracteres." }),
});

export type AuthFormState =
  | {
      errors?: {
        companyName?: string[];
        name?: string[];
        email?: string[];
        password?: string[];
      };
      message?: string;
    }
  | undefined;

export const ColumnTypeSchema = z.enum(["TEXT", "NUMBER", "DATE", "CURRENCY", "BOOLEAN"]);
export type ColumnTypeValue = z.infer<typeof ColumnTypeSchema>;

export const NewColumnSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "El nombre de la columna es obligatorio." })
    .max(60, { error: "El nombre no puede superar los 60 caracteres." }),
  type: ColumnTypeSchema,
  required: z.boolean().default(false),
});
export type NewColumn = z.infer<typeof NewColumnSchema>;

export const CreateTableFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "El nombre de la tabla es obligatorio." })
    .max(60, { error: "El nombre no puede superar los 60 caracteres." }),
  description: z
    .string()
    .trim()
    .max(200, { error: "La descripción no puede superar los 200 caracteres." })
    .optional()
    .or(z.literal("")),
  columns: z.array(NewColumnSchema).min(1, { error: "Añade al menos una columna." }),
});

export type TableFormState =
  | {
      errors?: {
        name?: string[];
        description?: string[];
        columns?: string[];
      };
      message?: string;
    }
  | undefined;

export const CellValueSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("TEXT"), value: z.string().trim().max(2000) }),
  z.object({ type: z.literal("NUMBER"), value: z.coerce.number() }),
  z.object({ type: z.literal("CURRENCY"), value: z.coerce.number() }),
  z.object({ type: z.literal("DATE"), value: z.string().trim() }),
  z.object({ type: z.literal("BOOLEAN"), value: z.coerce.boolean() }),
]);
