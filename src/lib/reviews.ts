import { createServiceRoleClient } from "@/lib/supabase/service-role";

export type ReviewableAppointment = {
  appointmentId: string;
  locationId: string;
  locationName: string;
  customerId: string;
  customerFirstName: string;
  staffId: string | null;
  staffName: string | null;
  serviceNames: string[];
  lastEndsAt: string;
  alreadyReviewed: boolean;
  eligible: boolean;
  reason: string | null;
};

// Una cita es valorable cuando no fue cancelada/no-show y su franja ya pasó.
// La agenda todavía no tiene un paso explícito de "marcar como completada"
// (ver PROGRESS.md), así que la elegibilidad se basa en la hora real de la
// cita, no en un estado que hoy nadie pone.
export async function loadReviewableAppointment(appointmentId: string): Promise<ReviewableAppointment | null> {
  const supabase = createServiceRoleClient();

  const { data: appointment } = await supabase
    .from("appointments")
    .select("id, location_id, customer_id, status")
    .eq("id", appointmentId)
    .maybeSingle();
  if (!appointment) return null;

  const [{ data: location }, { data: customer }, { data: services }, { data: existingReview }] = await Promise.all([
    supabase.from("locations").select("name").eq("id", appointment.location_id).single(),
    supabase.from("customers").select("first_name").eq("id", appointment.customer_id).single(),
    supabase
      .from("appointment_services")
      .select("service_id, staff_id, ends_at, status, services(name), staff(display_name)")
      .eq("appointment_id", appointmentId)
      .order("ends_at"),
    supabase.from("reviews").select("id").eq("appointment_id", appointmentId).maybeSingle(),
  ]);

  const activeServices = (services ?? []).filter((s) => s.status !== "cancelled");
  const lastEndsAt = activeServices.reduce(
    (latest, s) => (s.ends_at > latest ? s.ends_at : latest),
    activeServices[0]?.ends_at ?? "",
  );
  const firstStaff = activeServices[0]?.staff as unknown as { display_name: string } | null;
  const firstStaffId = activeServices[0]?.staff_id ?? null;

  let reason: string | null = null;
  if (appointment.status === "cancelled" || appointment.status === "no_show") {
    reason = "Esta cita fue cancelada y no se puede valorar.";
  } else if (activeServices.length === 0) {
    reason = "Esta cita no tiene servicios que valorar.";
  } else if (new Date(lastEndsAt).getTime() > Date.now()) {
    reason = "Esta cita todavía no ha tenido lugar.";
  }

  return {
    appointmentId: appointment.id,
    locationId: appointment.location_id,
    locationName: location?.name ?? "",
    customerId: appointment.customer_id,
    customerFirstName: customer?.first_name ?? "",
    staffId: firstStaffId,
    staffName: firstStaff?.display_name ?? null,
    serviceNames: activeServices.map((s) => (s.services as unknown as { name: string } | null)?.name ?? ""),
    lastEndsAt,
    alreadyReviewed: !!existingReview,
    eligible: reason === null && !existingReview,
    reason,
  };
}
