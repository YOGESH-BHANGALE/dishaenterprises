"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ClipboardList,
  Droplet,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import type { AdminUser } from "@/models/admin.model";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils/cn";
import { NETWORK_ERROR_MESSAGE } from "@/components/admin/admin-form-utils";

const ADMIN_NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/enquiries", label: "Enquiries", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/settings", label: "Website Settings", icon: Settings },
];

export function AdminSidebarShell({
  admin,
  children,
}: {
  admin: AdminUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const res = await fetch("/api/admin/auth/logout", { method: "POST" });
      // 401 means the session had already ended.
      if (!res.ok && res.status !== 401) {
        toast.error("Could not sign out. Please try again.");
        setLoggingOut(false);
        return;
      }
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
      setLoggingOut(false);
      return;
    }
    // A full page load, because client navigation keeps recent admin pages and
    // their customer data in the document.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/admin/login");
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#173F2B] p-4 text-[#dce8dc]">
      <div className="space-y-6">
        <Link
          href="/admin/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-2 py-1"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B7D96B] text-[#173F2B]">
            <Droplet className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-extrabold text-white leading-none">
              DishaEnterprises
            </div>
            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-[#B7D96B]">
              Admin Console
            </div>
          </div>
        </Link>

        <nav className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "bg-[#2E7D50] text-white shadow-xs"
                    : "text-[#c8d9ca] hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="px-2">
          <div className="text-xs font-bold text-white truncate">
            {admin.email || "Administrator"}
          </div>
          <div className="text-[11px] uppercase tracking-wider text-[#B7D96B]">
            {admin.role}
          </div>
        </div>
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-[#dceadd] hover:bg-white/10"
        >
          <span>View Public Site</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <Button
          type="button"
          variant="ghost"
          disabled={loggingOut}
          onClick={handleLogout}
          className="w-full justify-start text-red-200 hover:bg-red-500/20 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? "Signing Out..." : "Sign Out"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAF5]">
      <aside className="hidden w-64 shrink-0 border-r border-[#173F2B]/15 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#dce5d7] bg-white px-4 lg:hidden">
          <div className="flex items-center gap-2 font-extrabold text-[#173F2B]">
            <Droplet className="h-5 w-5 text-[#2E7D50]" />
            <span>DishaEnterprises Admin</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Open admin navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="max-w-xs border-0 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Admin Navigation</SheetTitle>
          </SheetHeader>
          {navContent}
        </SheetContent>
      </Sheet>
    </div>
  );
}
