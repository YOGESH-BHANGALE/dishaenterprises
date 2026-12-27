"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ClipboardList,
  Menu,
  ArrowRight,
  Droplet,
} from "lucide-react";
import { useRequirements } from "@/hooks/useRequirements";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils/cn";

interface NavbarProps {
  companyName: string;
  logoUrl?: string | null;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function BrandLogo({
  companyName,
  logoUrl,
}: {
  companyName: string;
  logoUrl?: string | null;
}) {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      {logoUrl ? (
        <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-[#dce5d7] bg-white">
          <Image
            src={logoUrl}
            alt={`${companyName} logo`}
            fill
            sizes="40px"
            className="object-contain p-1"
          />
        </div>
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#173F2B] text-[#B7D96B] shadow-xs transition-transform group-hover:scale-105">
          <Droplet className="h-5 w-5 fill-[#B7D96B]/20" />
        </div>
      )}
      <div className="flex flex-col">
        <span className="text-lg font-extrabold tracking-tight text-[#173F2B] leading-none">
          {companyName}
        </span>
        <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#2E7D50]">
          Irrigation Systems
        </span>
      </div>
    </Link>
  );
}

export function Navbar({ companyName, logoUrl }: NavbarProps) {
  const pathname = usePathname();
  const { totalLineItems, openDrawer, hydrated } = useRequirements();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#dce5d7] glass-surface">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo companyName={companyName} logoUrl={logoUrl} />

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "bg-[#edf3e8] text-[#173F2B]"
                    : "text-[#404b42] hover:bg-[#edf3e8]/60 hover:text-[#173F2B]"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={openDrawer}
            className="relative border-[#cdd9c7] bg-white px-3 sm:px-4"
            aria-label="Open My Requirements"
          >
            <ClipboardList className="h-4 w-4 text-[#2E7D50]" />
            <span className="hidden sm:inline">My Requirements</span>
            {hydrated && totalLineItems > 0 && (
              <span
                data-testid="requirements-count"
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#173F2B] px-1.5 text-[11px] font-bold text-[#B7D96B]"
              >
                {totalLineItems}
              </span>
            )}
          </Button>

          <Button asChild className="hidden sm:inline-flex">
            <Link href="/enquiry">
              Get a Quote
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="max-w-xs p-0">
          <SheetHeader>
            <SheetTitle>{companyName}</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-1 p-4">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "rounded-xl px-4 py-3 text-base font-semibold transition-colors",
                    active
                      ? "bg-[#173F2B] text-[#F8FAF5]"
                      : "text-[#202820] hover:bg-[#edf3e8]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openDrawer();
              }}
              className="mt-2 flex items-center justify-between rounded-xl border border-[#cdd9c7] bg-white px-4 py-3 text-base font-semibold text-[#173F2B]"
            >
              <span>My Requirements</span>
              <span className="rounded-full bg-[#B7D96B] px-2.5 py-0.5 text-xs font-bold text-[#173F2B]">
                {hydrated ? totalLineItems : 0}
              </span>
            </button>
            <Button
              asChild
              className="mt-3 w-full"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Link href="/enquiry">
                Request a Quote
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
