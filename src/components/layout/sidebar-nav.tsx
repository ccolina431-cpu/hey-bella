"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  ShoppingCart,
  Wallet,
  Sparkles,
  UsersRound,
  Boxes,
  Megaphone,
  BarChart3,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Inicio", icon: LayoutDashboard },
  { href: "/admin/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  { href: "/admin/ventas", label: "Ventas", icon: ShoppingCart },
  { href: "/admin/caja", label: "Caja", icon: Wallet },
  { href: "/admin/servicios", label: "Servicios", icon: Sparkles },
  { href: "/admin/equipo", label: "Equipo", icon: UsersRound },
  { href: "/admin/inventario", label: "Inventario", icon: Boxes },
  { href: "/admin/marketing", label: "Marketing", icon: Megaphone },
  { href: "/admin/informes", label: "Informes", icon: BarChart3 },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings },
] as const;

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex h-full flex-col gap-0.5 p-3">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-sidebar-dark-foreground hover:bg-sidebar-dark-hover hover:text-white",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
