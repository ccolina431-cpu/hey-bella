import { z } from "zod";

export const serviceCategorySchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(100),
});

export type ServiceCategoryFormValues = z.infer<typeof serviceCategorySchema>;
