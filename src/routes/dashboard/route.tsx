import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState } from "react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { checkCurrentUserIsOwner } from "@/lib/owner-client";

const NAV = [
  { to: "/dashboard", label: "Overview", exact: true },
  { to: "/dashboard/articles", label: "Articles" },
  { to: "/dashboard/pictures", label: "Pictures" },
  { to: "/dashboard/topics", label: "Topics" },
  { to: "/dashboard/pages", label: "Pages" },
  { to: "/dashboard/settings", label: "Settings" },
  { to: "/dashboard/backup", label: "Backup" },
  { to: "/dashboard/account", label: "Account" },
  { to: "/dashboard/style-guide", label: "Style guide" },
] as const;

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Dashboard — Holavia" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  beforeLoad: async () => {
    const result = await checkCurrentUserIsOwner();
    if (result.status === "signed-out") throw redirect({ to: "/login" });
    if (result.status === "not-owner") {
      await supabase.auth.signOut();
      throw redirect({ to: "/login", search: { denied: true } });
    }
    return { ownerEmail: result.email };
  },
  component: DashboardLayout,
});

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {NAV.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: "exact" in item ? item.exact : false }}
          onClick={onNavigate}
          className="flex min-h-11 items-center rounded-md px-3 text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[status=active]:bg-accent data-[status=active]:font-medium"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function DashboardLayout() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  async function logOut() {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  }

  const logOutButton = (
    <Button variant="outline" className="h-11 w-full" onClick={logOut}>
      Log out
    </Button>
  );

  return (
    <div className="min-h-screen bg-background md:flex">
      <aside className="hidden w-60 shrink-0 flex-col gap-6 border-r border-border p-4 md:flex">
        <div className="px-3">
          <Link to="/" aria-label="Holavia home" className="inline-flex min-h-11 items-center rounded-md"><Logo size="sm" /></Link>
        </div>
        <NavLinks />
        <div className="mt-auto">{logOutButton}</div>
      </aside>

      <header className="flex items-center justify-between border-b border-border px-4 py-2 md:hidden">
        <Link to="/" aria-label="Holavia home" className="inline-flex min-h-11 items-center rounded-md"><Logo size="sm" /></Link>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-72 flex-col gap-6 bg-background">
            <SheetTitle className="sr-only">Holavia dashboard</SheetTitle>
            <Link to="/" aria-label="Holavia home" className="inline-flex min-h-11 items-center rounded-md" onClick={() => setOpen(false)}><Logo size="sm" /></Link>
            <NavLinks onNavigate={() => setOpen(false)} />
            <div className="mt-auto">{logOutButton}</div>
          </SheetContent>
        </Sheet>
      </header>

      <main className="min-w-0 flex-1 px-4 py-8 md:px-12">
        <Outlet />
      </main>
    </div>
  );
}
