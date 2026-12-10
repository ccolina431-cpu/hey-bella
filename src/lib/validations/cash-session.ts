import { z } from "zod";

export const openCashSessionSchema = z.object({
  location_id: z.string().uuid(),
  opening_balance: z.number().min(0, "No puede ser negativo."),
});

export type OpenCashSessionValues = z.infer<typeof openCashSessionSchema>;

export const closeCashSessionSchema = z.object({
  closing_balance_declared: z.number().min(0, "No puede ser negativo."),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type CloseCashSessionValues = z.infer<typeof closeCashSessionSchema>;

export const cashMovementSchema = z.object({
  type: z.enum(["income", "expense", "withdrawal"]),
  method: z.enum(["cash", "card", "bizum", "transfer", "other"]),
  amount: z.number().positive("El importe debe ser mayor que 0."),
  concept: z.string().trim().min(1, "Indica un concepto.").max(300),
});

export type CashMovementValues = z.infer<typeof cashMovementSchema>;
