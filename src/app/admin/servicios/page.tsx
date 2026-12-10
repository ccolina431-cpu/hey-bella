import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { CategoryFormDialog } from "./category-form-dialog";
import { DeleteCategoryButton } from "./delete-category-button";
import { ServiceFormDialog } from "./service-form-dialog";
import { toggleServiceActive } from "./actions";

export default async function ServiciosPage() {
  const supabase = await createClient();

  const [{ data: locations }, { data: categories }, { data: services }, { data: locationServices }] =
    await Promise.all([
      supabase.from("locations").select("id, name").eq("is_active", true).order("display_order"),
      supabase.from("service_categories").select("id, name, display_order").order("display_order"),
      supabase
        .from("services")
        .select("id, category_id, name, description, duration_minutes, is_active")
        .order("name"),
      supabase.from("location_services").select("service_id, location_id, price"),
    ]);

  const locs = locations ?? [];

  const priceByService = new Map<string, Map<string, number>>();
  for (const ls of locationServices ?? []) {
    if (!priceByService.has(ls.service_id)) priceByService.set(ls.service_id, new Map());
    priceByService.get(ls.service_id)!.set(ls.location_id, ls.price);
  }

  const servicesByCategory = new Map<string, NonNullable<typeof services>>();
  for (const service of services ?? []) {
    const list = servicesByCategory.get(service.category_id) ?? [];
    list.push(service);
    servicesByCategory.set(service.category_id, list);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Servicios</h1>
          <p className="text-sm text-muted-foreground">Catálogo de servicios y precios por establecimiento.</p>
        </div>
        <CategoryFormDialog
          trigger={
            <Button>
              <Plus className="size-4" />
              Nueva categoría
            </Button>
          }
        />
      </div>

      {(categories ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay categorías de servicios.</p>
      ) : (
        <div className="space-y-6">
          {(categories ?? []).map((category) => {
            const categoryServices = servicesByCategory.get(category.id) ?? [];
            return (
              <Card key={category.id} className="overflow-hidden py-0">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-2">
                    <h2 className="font-medium">{category.name}</h2>
                    <Badge variant="secondary" className="font-normal text-muted-foreground">
                      {categoryServices.length}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1">
                    <ServiceFormDialog
                      locations={locs}
                      categories={categories ?? []}
                      defaultCategoryId={category.id}
                      trigger={
                        <Button variant="outline" size="sm">
                          <Plus className="size-4" />
                          Nuevo servicio
                        </Button>
                      }
                    />
                    <CategoryFormDialog
                      category={category}
                      trigger={
                        <Button variant="ghost" size="sm">
                          Editar
                        </Button>
                      }
                    />
                    <DeleteCategoryButton categoryId={category.id} disabled={categoryServices.length > 0} />
                  </div>
                </div>

                {categoryServices.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                    Sin servicios en esta categoría.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="px-4 py-2 font-normal">Servicio</th>
                        <th className="px-4 py-2 font-normal">Duración</th>
                        {locs.map((l) => (
                          <th key={l.id} className="px-4 py-2 font-normal">
                            {l.name}
                          </th>
                        ))}
                        <th className="px-4 py-2 font-normal"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {categoryServices.map((service) => (
                        <tr key={service.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-2 font-medium">
                            {service.name}
                            {!service.is_active && (
                              <Badge variant="outline" className="ml-2">
                                Inactivo
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-muted-foreground">{service.duration_minutes} min</td>
                          {locs.map((l) => (
                            <td key={l.id} className="px-4 py-2 whitespace-nowrap tabular-nums">
                              {priceByService.get(service.id)?.get(l.id)?.toFixed(2) ?? "—"} €
                            </td>
                          ))}
                          <td className="px-4 py-2 text-right whitespace-nowrap">
                            <ServiceFormDialog
                              locations={locs}
                              categories={categories ?? []}
                              service={{
                                ...service,
                                prices: locs.map((l) => ({
                                  location_id: l.id,
                                  price: priceByService.get(service.id)?.get(l.id) ?? 0,
                                })),
                              }}
                              trigger={
                                <Button variant="ghost" size="sm">
                                  Editar
                                </Button>
                              }
                            />
                            <form
                              action={toggleServiceActive.bind(null, service.id, !service.is_active)}
                              className="inline"
                            >
                              <Button type="submit" variant="ghost" size="sm">
                                {service.is_active ? "Desactivar" : "Activar"}
                              </Button>
                            </form>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
