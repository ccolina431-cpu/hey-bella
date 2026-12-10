import { LogOut } from "lucide-react";
import { LocationSwitcher } from "@/components/layout/location-switcher";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";

type Location = { id: string; name: string };

export function Topbar({
  locations,
  activeLocationId,
  userName,
  roleName,
}: {
  locations: Location[];
  activeLocationId: string;
  userName: string;
  roleName: string;
}) {
  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-6">
      <LocationSwitcher locations={locations} activeLocationId={activeLocationId} />
      <div className="flex items-center gap-3">
        <div className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {initials}
        </div>
        <div className="text-right">
          <p className="text-sm font-medium leading-none">{userName}</p>
          <p className="text-xs text-neutral-500">{roleName}</p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="icon" aria-label="Cerrar sesión">
            <LogOut className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}
