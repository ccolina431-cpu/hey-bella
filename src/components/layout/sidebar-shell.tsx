"use client";

import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { cn } from "@/lib/utils";

export function SidebarShell() {
  const [collapsed, setCollapsed] = useState(true);

  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-r border-sidebar-dark-border bg-sidebar-dark transition-[width] duration-200",
        collapsed ? "w-20" : "w-64",
      )}
    >
      <div className={cn("flex h-16 shrink-0 items-center border-b border-sidebar-dark-border", collapsed ? "justify-center" : "justify-between px-4")}>
        {collapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expandir menú"
            className="flex size-10 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-transform hover:scale-105"
          >
            H
          </button>
        ) : (
          <>
            <span className="font-heading text-lg tracking-tight text-white">Heybella</span>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Contraer menú"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-sidebar-dark-foreground transition-colors hover:bg-sidebar-dark-hover hover:text-white"
            >
              <ChevronLeft className="size-4" />
            </button>
          </>
        )}
      </div>
      <SidebarNav collapsed={collapsed} />
    </aside>
  );
}
