import { z } from "zod";

export const customerSchema = z.object({
  first_name: z.string().trim().min(1, "El nombre es obligatorio.").max(100),
  last_name: z.string().trim().max(100).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().max(255).email("Email no válido.").optional().or(z.literal("")),
  birth_date: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  home_location_id: z.string().uuid().optional().or(z.literal("")),
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
});

export type CustomerFormValues = z.infer<typeof customerSchema>;
