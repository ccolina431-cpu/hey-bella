import Link from "next/link";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
          <p className="text-sm text-neutral-500">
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

      <div className="rounded-xl border border-neutral-200 bg-white">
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
                    <Link href={`/admin/equipo/${member.id}`} className="flex items-center gap-2 hover:underline">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: member.calendar_color }}
                      />
                      {member.display_name}
                      {!member.is_active && (
                        <Badge variant="outline" className="ml-1">
                          Inactiva
                        </Badge>
                      )}
                    </Link>
                  </TableCell>
                  <TableCell>{member.position ?? "—"}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <p>{member.phone ?? "—"}</p>
                      <p className="text-neutral-500">{member.email ?? "—"}</p>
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
                        <span className="text-sm text-neutral-500">—</span>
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
                <TableCell colSpan={5} className="py-8 text-center text-neutral-500">
                  Todavía no hay trabajadoras registradas.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
