import { z } from "zod";

export const serviceSchema = z.object({
  category_id: z.string().uuid("Selecciona una categoría."),
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(200),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  duration_minutes: z.number().int().min(1, "La duración debe ser mayor que 0.").max(1000),
  prices: z
    .array(
      z.object({
        location_id: z.string().uuid(),
        price: z.number().min(0, "El precio no puede ser negativo."),
      }),
    )
    .min(1, "Debe indicar el precio para al menos un establecimiento."),
});

export type ServiceFormValues = z.infer<typeof serviceSchema>;
