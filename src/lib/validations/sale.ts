import { z } from "zod";

export const freeSaleItemSchema = z.object({
  service_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(50),
});

export const freeSaleSchema = z.object({
  location_id: z.string().uuid(),
  customer_id: z.string().uuid().nullable(),
  items: z.array(freeSaleItemSchema).min(1, "Añade al menos un servicio."),
});

export type FreeSaleValues = z.infer<typeof freeSaleSchema>;

export const paymentSchema = z.object({
  // "online" queda fuera: los pagos online (Stripe) aún no están activos (ver ARCHITECTURE.md),
  // y "cash_movements" no admite ese método porque no implica manejo físico de caja.
  method: z.enum(["cash", "card", "bizum", "transfer"]),
  amount: z.number().positive("El importe debe ser mayor que 0."),
});

export type PaymentFormValues = z.infer<typeof paymentSchema>;
