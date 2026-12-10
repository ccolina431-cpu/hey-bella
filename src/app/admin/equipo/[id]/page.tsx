import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, Calendar } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";
import { WEEKDAYS } from "@/lib/weekdays";
import { utcIsoToLocalInput } from "@/lib/timezone";
import { StaffFormDialog } from "../staff-form-dialog";
import { ScheduleFormDialog } from "./schedule-form-dialog";
import { AbsenceFormDialog } from "./absence-form-dialog";
import { ServicesChecklist } from "./services-checklist";
import { toggleStaffActive, deleteSchedule, deleteAbsence } from "../actions";

const ABSENCE_TYPE_LABELS: Record<string, string> = {
  vacation: "Vacaciones",
  sick_leave: "Baja médica",
  break: "Descanso",
  other: "Otro",
};

export default async function StaffDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [
    { data: staff },
    { data: locations },
    { data: staffLocations },
    { data: schedules },
    { data: absences },
    { data: categories },
    { data: services },
    { data: staffServices },
  ] = await Promise.all([
    supabase
      .from("staff")
      .select("id, display_name, position, phone, email, hire_date, calendar_color, is_active")
      .eq("id", id)
      .single(),
    supabase.from("locations").select("id, name").eq("is_active", true).order("display_order"),
    supabase.from("staff_locations").select("location_id").eq("staff_id", id),
    supabase
      .from("staff_schedules")
      .select("id, location_id, weekday, start_time, end_time")
      .eq("staff_id", id)
      .order("weekday"),
    supabase
      .from("staff_absences")
      .select("id, type, starts_at, ends_at, note")
      .eq("staff_id", id)
      .order("starts_at", { ascending: false }),
    supabase.from("service_categories").select("id, name").order("display_order"),
    supabase.from("services").select("id, name, category_id").eq("is_active", true).order("name"),
    supabase.from("staff_services").select("service_id").eq("staff_id", id),
  ]);

  if (!staff) notFound();

  const locs = locations ?? [];
  const locationIds = (staffLocations ?? []).map((sl) => sl.location_id);
  const locationNameById = new Map(locs.map((l) => [l.id, l.name]));
  const enabledServiceIds = (staffServices ?? []).map((s) => s.service_id);

  const initials = staff.display_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" nativeButton={false} render={<Link href="/admin/equipo" />}>
            <ArrowLeft className="size-4" />
          </Button>
          <div className="flex items-center gap-3">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
              style={{ backgroundColor: staff.calendar_color }}
            >
              {initials}
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{staff.display_name}</h1>
              <p className="text-sm text-muted-foreground">{staff.position ?? "Sin puesto asignado"}</p>
            </div>
            {!staff.is_active && <Badge variant="outline">Inactiva</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          <StaffFormDialog
            locations={locs}
            staff={{ ...staff, location_ids: locationIds }}
            trigger={<Button variant="outline">Editar</Button>}
          />
          <form action={toggleStaffActive.bind(null, staff.id, !staff.is_active)}>
            <Button type="submit" variant="outline">
              {staff.is_active ? "Desactivar" : "Activar"}
            </Button>
          </form>
        </div>
      </div>

      <Tabs defaultValue="datos">
        <TabsList>
          <TabsTrigger value="datos">Datos</TabsTrigger>
          <TabsTrigger value="horarios">Horarios</TabsTrigger>
          <TabsTrigger value="ausencias">Ausencias</TabsTrigger>
          <TabsTrigger value="servicios">Servicios</TabsTrigger>
        </TabsList>

        <TabsContent value="datos" className="pt-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Contacto</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="flex items-center gap-2">
                  <Phone className="size-4 text-muted-foreground" /> {staff.phone ?? "Sin teléfono"}
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="size-4 text-muted-foreground" /> {staff.email ?? "Sin email"}
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="size-4 text-muted-foreground" />{" "}
                  {staff.hire_date
                    ? `Alta el ${new Date(staff.hire_date).toLocaleDateString("es-ES")}`
                    : "Sin fecha de alta"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Establecimientos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {locationIds.length > 0 ? (
                    locationIds.map((locId) => (
                      <Badge key={locId} variant="outline">
                        {locationNameById.get(locId) ?? locId}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">Sin establecimientos asignados.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="horarios" className="space-y-4 pt-4">
          <div className="flex justify-end">
            <ScheduleFormDialog staffId={staff.id} locations={locs} />
          </div>
          <Card>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Día</TableHead>
                    <TableHead>Horario</TableHead>
                    <TableHead>Establecimiento</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(schedules ?? []).map((schedule) => (
                    <TableRow key={schedule.id}>
                      <TableCell>{WEEKDAYS.find((w) => w.value === schedule.weekday)?.label}</TableCell>
                      <TableCell className="tabular-nums">
                        {schedule.start_time.slice(0, 5)}–{schedule.end_time.slice(0, 5)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{locationNameById.get(schedule.location_id) ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        <form action={deleteSchedule.bind(null, staff.id, schedule.id)}>
                          <Button type="submit" variant="ghost" size="sm" className="text-destructive">
                            Eliminar
                          </Button>
                        </form>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(schedules ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                        Sin horarios definidos.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ausencias" className="space-y-4 pt-4">
          <div className="flex justify-end">
            <AbsenceFormDialog staffId={staff.id} />
          </div>
          <Card>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Desde</TableHead>
                    <TableHead>Hasta</TableHead>
                    <TableHead>Nota</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(absences ?? []).map((absence) => (
                    <TableRow key={absence.id}>
                      <TableCell>{ABSENCE_TYPE_LABELS[absence.type] ?? absence.type}</TableCell>
                      <TableCell className="tabular-nums">{utcIsoToLocalInput(absence.starts_at).replace("T", " ")}</TableCell>
                      <TableCell className="tabular-nums">{utcIsoToLocalInput(absence.ends_at).replace("T", " ")}</TableCell>
                      <TableCell className="max-w-xs truncate text-muted-foreground">{absence.note ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        <form action={deleteAbsence.bind(null, staff.id, absence.id)}>
                          <Button type="submit" variant="ghost" size="sm" className="text-destructive">
                            Eliminar
                          </Button>
                        </form>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(absences ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                        Sin ausencias registradas.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="servicios" className="pt-4">
          <ServicesChecklist
            staffId={staff.id}
            categories={categories ?? []}
            services={services ?? []}
            enabledServiceIds={enabledServiceIds}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
