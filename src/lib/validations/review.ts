import { z } from "zod";

export const reviewSchema = z.object({
  appointment_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
  // Misma protección anti-bot que /api/reservas (SECURITY.md).
  website: z.string().optional().or(z.literal("")),
  rendered_at: z.number(),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;
