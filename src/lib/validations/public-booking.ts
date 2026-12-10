import { z } from "zod";

export const publicBookingSchema = z.object({
  location_id: z.string().uuid(),
  service_id: z.string().uuid(),
  staff_id: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Hora no válida."),
  customer: z.object({
    first_name: z.string().trim().min(1, "El nombre es obligatorio.").max(100),
    last_name: z.string().trim().max(100).optional().or(z.literal("")),
    phone: z.string().trim().min(6, "Indica un teléfono de contacto.").max(30),
    email: z.string().trim().max(255).email("Email no válido.").optional().or(z.literal("")),
    notes: z.string().trim().max(500).optional().or(z.literal("")),
  }),
  // Protección anti-bots: un campo oculto que un visitante real nunca rellena
  // (si llega con contenido, se trata como bot) y la hora en la que se mostró
  // el formulario (un envío casi instantáneo delata un script). Ver SECURITY.md.
  website: z.string().optional().or(z.literal("")),
  rendered_at: z.number(),
});

export type PublicBookingFormValues = z.infer<typeof publicBookingSchema>;
