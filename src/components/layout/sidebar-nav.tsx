"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  ShoppingCart,
  Sparkles,
  UsersRound,
  Boxes,
  Megaphone,
  BarChart3,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type LeafItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
};

type GroupItem = {
  label: string;
  icon: typeof LayoutDashboard;
  children: { href: string; label: string }[];
};

const NAV_ITEMS: (LeafItem | GroupItem)[] = [
  { href: "/admin/dashboard", label: "Inicio", icon: LayoutDashboard },
  { href: "/admin/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  {
    label: "Ventas",
    icon: ShoppingCart,
    children: [
      { href: "/admin/ventas", label: "Ventas" },
      { href: "/admin/caja", label: "Caja" },
    ],
  },
  {
    label: "Servicios",
    icon: Sparkles,
    children: [
      { href: "/admin/servicios", label: "Catálogo" },
      { href: "/admin/servicios/recursos", label: "Recursos" },
    ],
  },
  { href: "/admin/equipo", label: "Equipo", icon: UsersRound },
  { href: "/admin/inventario", label: "Inventario", icon: Boxes },
  { href: "/admin/marketing", label: "Marketing", icon: Megaphone },
  { href: "/admin/informes", label: "Informes", icon: BarChart3 },
  {
    label: "Configuración",
    icon: Settings,
    children: [
      { href: "/admin/configuracion/establecimientos", label: "Establecimientos" },
      { href: "/admin/configuracion/roles", label: "Roles y permisos" },
      { href: "/admin/configuracion/usuarias", label: "Usuarias" },
      { href: "/admin/configuracion/empresa", label: "Empresa" },
    ],
  },
];

function isGroup(item: LeafItem | GroupItem): item is GroupItem {
  return "children" in item;
}

export function SidebarNav({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();

  return (
    <nav className={cn("flex h-full flex-col gap-1.5", collapsed ? "items-center px-3 py-4" : "p-4")}>
      {NAV_ITEMS.map((item) => {
        const active = isGroup(item)
          ? item.children.some((c) => pathname === c.href || pathname.startsWith(`${c.href}/`))
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        const itemClassName = cn(
          "flex items-center rounded-xl font-medium transition-colors",
          collapsed ? "size-12 justify-center" : "gap-3 px-3 py-2.5 text-sm",
          active
            ? "bg-primary text-primary-foreground shadow-[0_2px_8px_-2px_rgba(0,0,0,0.3)]"
            : "text-sidebar-dark-foreground hover:bg-sidebar-dark-hover hover:text-white",
        );

        if (isGroup(item)) {
          return (
            <DropdownMenu key={item.label}>
              <DropdownMenuTrigger className={itemClassName}>
                <Icon className={collapsed ? "size-6 shrink-0" : "size-5 shrink-0"} strokeWidth={1.75} />
                {!collapsed && item.label}
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" sideOffset={8} align="start" className="w-48">
                <p className="px-1.5 py-1 text-xs font-medium text-muted-foreground">{item.label}</p>
                {item.children.map((child) => {
                  const childActive = pathname === child.href || pathname.startsWith(`${child.href}/`);
                  return (
                    <DropdownMenuItem
                      key={child.href}
                      render={<Link href={child.href} />}
                      className={childActive ? "bg-accent text-accent-foreground" : undefined}
                    >
                      {child.label}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        }

        if (!collapsed) {
          return (
            <Link key={item.href} href={item.href} className={itemClassName}>
              <Icon className="size-5 shrink-0" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        }

        return (
          <Tooltip key={item.href}>
            <TooltipTrigger delay={0} render={<Link href={item.href} className={itemClassName} />}>
              <Icon className="size-6 shrink-0" strokeWidth={1.75} />
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              {item.label}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}
