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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

export function SidebarNav({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();

  return (
    <nav className={cn("flex h-full flex-col gap-1.5", collapsed ? "items-center px-3 py-4" : "p-4")}>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const linkClassName = cn(
          "flex items-center rounded-xl font-medium transition-colors",
          collapsed ? "size-12 justify-center" : "gap-3 px-3 py-2.5 text-sm",
          active
            ? "bg-primary text-primary-foreground shadow-[0_2px_8px_-2px_rgba(0,0,0,0.3)]"
            : "text-sidebar-dark-foreground hover:bg-sidebar-dark-hover hover:text-white",
        );

        if (!collapsed) {
          return (
            <Link key={href} href={href} className={linkClassName}>
              <Icon className="size-5 shrink-0" strokeWidth={1.75} />
              {label}
            </Link>
          );
        }

        return (
          <Tooltip key={href}>
            <TooltipTrigger delay={0} render={<Link href={href} className={linkClassName} />}>
              <Icon className="size-6 shrink-0" strokeWidth={1.75} />
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              {label}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}
