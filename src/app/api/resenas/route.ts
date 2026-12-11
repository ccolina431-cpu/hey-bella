import { NextRequest, NextResponse } from "next/server";

import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { checkRateLimit } from "@/lib/rate-limit";
import { reviewSchema } from "@/lib/validations/review";
import { loadReviewableAppointment } from "@/lib/reviews";

const MIN_FORM_SECONDS = 2;

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(`resenas:${ip}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Demasiados intentos. Inténtalo de nuevo en unos minutos." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos no válidos." }, { status: 400 });
  }
  const data = parsed.data;

  if (data.website) {
    return NextResponse.json({ ok: true });
  }
  if (Date.now() - data.rendered_at < MIN_FORM_SECONDS * 1000) {
    return NextResponse.json({ error: "No se pudo procesar la solicitud. Inténtalo de nuevo." }, { status: 400 });
  }

  const appointment = await loadReviewableAppointment(data.appointment_id);
  if (!appointment) {
    return NextResponse.json({ error: "Cita no encontrada." }, { status: 404 });
  }
  if (!appointment.eligible) {
    return NextResponse.json({ error: appointment.reason ?? "Esta cita no se puede valorar." }, { status: 409 });
  }

  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("reviews").insert({
    appointment_id: appointment.appointmentId,
    location_id: appointment.locationId,
    customer_id: appointment.customerId,
    staff_id: appointment.staffId,
    rating: data.rating,
    comment: data.comment || null,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Ya se envió una valoración para esta cita." }, { status: 409 });
    }
    return NextResponse.json({ error: "No se pudo guardar la valoración." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
