import { z } from "zod";

export const staffAbsenceSchema = z
  .object({
    type: z.enum(["vacation", "sick_leave", "break", "other"], { message: "Selecciona un tipo." }),
    starts_at: z.string().min(1, "Obligatorio."),
    ends_at: z.string().min(1, "Obligatorio."),
    note: z.string().trim().max(500).optional().or(z.literal("")),
  })
  .refine((data) => new Date(data.ends_at) > new Date(data.starts_at), {
    message: "La fecha de fin debe ser posterior a la de inicio.",
    path: ["ends_at"],
  });

export type StaffAbsenceFormValues = z.infer<typeof staffAbsenceSchema>;
