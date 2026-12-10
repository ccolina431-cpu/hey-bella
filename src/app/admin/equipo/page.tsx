import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";
import { StaffFormDialog } from "./staff-form-dialog";

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function EquipoPage() {
  const supabase = await createClient();

  const [{ data: locations }, { data: staff }, { data: staffLocations }] = await Promise.all([
    supabase.from("locations").select("id, name").eq("is_active", true).order("display_order"),
    supabase
      .from("staff")
      .select("id, display_name, position, phone, email, calendar_color, is_active")
      .order("display_name"),
    supabase.from("staff_locations").select("staff_id, location_id"),
  ]);

  const locs = locations ?? [];
  const locationsByStaff = new Map<string, string[]>();
  for (const sl of staffLocations ?? []) {
    const list = locationsByStaff.get(sl.staff_id) ?? [];
    list.push(sl.location_id);
    locationsByStaff.set(sl.staff_id, list);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Equipo</h1>
          <p className="text-sm text-muted-foreground">
            Trabajadoras, horarios, ausencias y servicios habilitados.
          </p>
        </div>
        <StaffFormDialog
          locations={locs}
          trigger={
            <Button>
              <Plus className="size-4" />
              Nueva trabajadora
            </Button>
          }
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Trabajadoras</CardTitle>
          <span className="text-sm text-muted-foreground">{(staff ?? []).length}</span>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Puesto</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead>Establecimientos</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(staff ?? []).map((member) => {
                const memberLocationIds = locationsByStaff.get(member.id) ?? [];
                const memberLocationNames = locs
                  .filter((l) => memberLocationIds.includes(l.id))
                  .map((l) => l.name);
                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      <Link href={`/admin/equipo/${member.id}`} className="flex items-center gap-2.5 hover:underline">
                        <span
                          className="flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                          style={{ backgroundColor: member.calendar_color }}
                        >
                          {initials(member.display_name)}
                        </span>
                        {member.display_name}
                        {!member.is_active && (
                          <Badge variant="outline" className="ml-1">
                            Inactiva
                          </Badge>
                        )}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{member.position ?? "—"}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <p>{member.phone ?? "—"}</p>
                        <p className="text-muted-foreground">{member.email ?? "—"}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {memberLocationNames.length > 0 ? (
                          memberLocationNames.map((name) => (
                            <Badge key={name} variant="outline">
                              {name}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={`/admin/equipo/${member.id}`} />}
                      >
                        Ver ficha
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(staff ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    Todavía no hay trabajadoras registradas.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
