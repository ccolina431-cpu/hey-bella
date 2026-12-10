import { z } from "zod";

export const staffScheduleSchema = z
  .object({
    location_id: z.string().uuid("Selecciona un establecimiento."),
    weekday: z.enum(["0", "1", "2", "3", "4", "5", "6"], { message: "Selecciona un día." }),
    start_time: z.string().regex(/^\d{2}:\d{2}$/, "Hora no válida."),
    end_time: z.string().regex(/^\d{2}:\d{2}$/, "Hora no válida."),
  })
  .refine((data) => data.end_time > data.start_time, {
    message: "La hora de fin debe ser posterior a la de inicio.",
    path: ["end_time"],
  });

export type StaffScheduleFormValues = z.infer<typeof staffScheduleSchema>;
