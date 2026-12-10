"use client";

import { useState, useTransition } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { toggleStaffService } from "../actions";

type Service = { id: string; name: string; category_id: string };
type Category = { id: string; name: string };

export function ServicesChecklist({
  staffId,
  categories,
  services,
  enabledServiceIds,
}: {
  staffId: string;
  categories: Category[];
  services: Service[];
  enabledServiceIds: string[];
}) {
  const [enabled, setEnabled] = useState(new Set(enabledServiceIds));
  const [, startTransition] = useTransition();

  function handleToggle(serviceId: string, checked: boolean) {
    setEnabled((prev) => {
      const next = new Set(prev);
      if (checked) next.add(serviceId);
      else next.delete(serviceId);
      return next;
    });
    startTransition(() => {
      toggleStaffService(staffId, serviceId, checked);
    });
  }

  const servicesByCategory = new Map<string, Service[]>();
  for (const service of services) {
    const list = servicesByCategory.get(service.category_id) ?? [];
    list.push(service);
    servicesByCategory.set(service.category_id, list);
  }

  return (
    <div className="space-y-5">
      {categories.map((category) => {
        const categoryServices = servicesByCategory.get(category.id) ?? [];
        if (categoryServices.length === 0) return null;
        return (
          <div key={category.id}>
            <h3 className="mb-2 text-sm font-medium text-neutral-700">{category.name}</h3>
            <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {categoryServices.map((service) => (
                <label key={service.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={enabled.has(service.id)}
                    onCheckedChange={(checked) => handleToggle(service.id, checked)}
                  />
                  {service.name}
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
