import { notFound } from "next/navigation";

import { loadReviewableAppointment } from "@/lib/reviews";
import { ReviewForm } from "./review-form";

export default async function ResenaPage({
  params,
}: {
  params: Promise<{ appointment_id: string }>;
}) {
  const { appointment_id } = await params;
  const appointment = await loadReviewableAppointment(appointment_id);
  if (!appointment) notFound();

  return (
    <div className="mx-auto min-h-screen max-w-md px-6 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">{appointment.locationName}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {appointment.serviceNames.join(", ")}
          {appointment.staffName && ` con ${appointment.staffName}`}
        </p>
      </div>

      {appointment.alreadyReviewed ? (
        <p className="text-sm text-muted-foreground">Ya enviaste tu valoración para esta cita. ¡Gracias!</p>
      ) : appointment.reason ? (
        <p className="text-sm text-muted-foreground">{appointment.reason}</p>
      ) : (
        <ReviewForm appointmentId={appointment.appointmentId} customerFirstName={appointment.customerFirstName} />
      )}
    </div>
  );
}
