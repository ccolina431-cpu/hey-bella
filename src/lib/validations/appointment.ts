import { z } from "zod";

export const appointmentSchema = z.object({
  location_id: z.string().uuid(),
  customer_id: z.string().uuid({ message: "Selecciona una clienta." }),
  service_id: z.string().uuid({ message: "Selecciona un servicio." }),
  staff_id: z.string().uuid({ message: "Selecciona una trabajadora." }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Hora no válida."),
});

export type AppointmentFormValues = z.infer<typeof appointmentSchema>;

export const moveAppointmentSchema = z.object({
  staff_id: z.string().uuid({ message: "Selecciona una trabajadora." }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Hora no válida."),
});

export type MoveAppointmentFormValues = z.infer<typeof moveAppointmentSchema>;
