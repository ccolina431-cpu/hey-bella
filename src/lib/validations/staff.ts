import { z } from "zod";

export const staffSchema = z.object({
  display_name: z.string().trim().min(1, "El nombre es obligatorio.").max(150),
  position: z.string().trim().max(100).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().max(255).email("Email no válido.").optional().or(z.literal("")),
  hire_date: z.string().optional().or(z.literal("")),
  calendar_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color no válido."),
  location_ids: z.array(z.string().uuid()).min(1, "Selecciona al menos un establecimiento."),
});

export type StaffFormValues = z.infer<typeof staffSchema>;
