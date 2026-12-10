import { redirect } from "next/navigation";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Topbar } from "@/components/layout/topbar";
import { getCurrentProfile } from "@/lib/auth/session";
import { getActiveLocationPreference, ALL_LOCATIONS } from "@/lib/location-context";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: locations } = await supabase
    .from("locations")
    .select("id, name")
    .eq("is_active", true)
    .order("display_order");

  const activeLocationId = await getActiveLocationPreference();

  return (
    <div className="flex h-screen bg-neutral-50">
      <aside className="w-60 shrink-0 border-r border-sidebar-dark-border bg-sidebar-dark">
        <div className="flex h-16 items-center border-b border-sidebar-dark-border px-5">
          <span className="font-heading text-lg tracking-tight text-white">Heybella</span>
        </div>
        <SidebarNav />
      </aside>
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar
          locations={locations ?? []}
          activeLocationId={activeLocationId ?? ALL_LOCATIONS}
          userName={profile.fullName}
          roleName={profile.roleName}
        />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
