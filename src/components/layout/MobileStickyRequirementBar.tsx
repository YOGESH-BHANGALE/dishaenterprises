"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, ArrowRight } from "lucide-react";
import { useRequirements } from "@/hooks/useRequirements";
import { Button } from "@/components/ui/button";

export function MobileStickyRequirementBar() {
  const pathname = usePathname();
  const { totalLineItems, hydrated, openDrawer } = useRequirements();

  // On the enquiry form itself this link would look like the form's submit
  // button but only reload the same page.
  if (!hydrated || totalLineItems === 0 || pathname === "/enquiry") return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#dce5d7] bg-white/95 p-3 shadow-[0_-8px_24px_-12px_rgba(23,63,43,0.2)] backdrop-blur-md md:hidden">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={openDrawer}
          className="flex items-center gap-2 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#173F2B] text-[#B7D96B]">
            <ClipboardList className="h-4 w-4" />
          </span>
          <div>
            <div className="text-xs font-bold text-[#173F2B]">
              {totalLineItems} Item{totalLineItems === 1 ? "" : "s"} Selected
            </div>
            <div className="text-[11px] text-[#5b675d]">Tap to review list</div>
          </div>
        </button>

        <Button asChild size="sm">
          <Link href="/enquiry">
            Submit Enquiry
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
