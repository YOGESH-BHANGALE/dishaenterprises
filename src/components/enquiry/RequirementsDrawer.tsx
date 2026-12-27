"use client";

import Image from "next/image";
import Link from "next/link";
import { ClipboardList, Minus, Plus, ArrowRight, Trash2, Package } from "lucide-react";
import { useRequirements } from "@/hooks/useRequirements";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function RequirementsDrawer() {
  const {
    items,
    isDrawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeRequirement,
    clearRequirements,
  } = useRequirements();

  return (
    <Sheet open={isDrawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent side="right" className="flex flex-col p-0">
        <SheetHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#173F2B] text-[#B7D96B]">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <SheetTitle>My Requirements</SheetTitle>
              <SheetDescription>
                {items.length === 0
                  ? "No components selected yet"
                  : `${items.length} component${items.length === 1 ? "" : "s"} selected for enquiry`}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12 px-4">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#edf3e8] text-[#2E7D50]">
                <Package className="h-8 w-8" />
              </div>
              <h4 className="text-base font-bold text-[#173F2B]">
                Your Requirement List is Empty
              </h4>
              <p className="mt-2 max-w-xs text-sm text-[#5b675d]">
                Browse irrigation fittings, accessories, and Black Ghadi Pipe,
                then click &ldquo;Select for Enquiry&rdquo; to build a unified quote request.
              </p>
              <Button
                asChild
                className="mt-6"
                onClick={() => setDrawerOpen(false)}
              >
                <Link href="/products">
                  Explore Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const minQty = item.moq && item.moq > 0 ? item.moq : 1;
                return (
                  <div
                    key={item.key}
                    className="rounded-2xl border border-[#dce5d7] bg-white p-4 shadow-xs"
                  >
                    <div className="flex gap-3.5">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#edf3e8] bg-[#F8FAF5]">
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#5b675d]">
                            <Package className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${item.productSlug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="text-sm font-bold text-[#173F2B] hover:text-[#2E7D50] line-clamp-2"
                          >
                            {item.productName}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeRequirement(item.key)}
                            aria-label={`Remove ${item.productName}`}
                            className="rounded-lg p-1.5 text-[#7c897d] hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary" className="text-[11px]">
                            {item.variantLabel}
                          </Badge>
                          <Badge variant="outline" className="text-[11px]">
                            {item.unit}
                          </Badge>
                          {item.moq ? (
                            <span className="text-[11px] text-[#5b675d]">
                              MOQ: {item.moq}
                            </span>
                          ) : null}
                        </div>

                        {item.itemNote ? (
                          <p className="mt-1.5 text-xs text-[#2E7D50] line-clamp-2">
                            Note: {item.itemNote}
                          </p>
                        ) : null}

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              disabled={item.quantity <= minQty}
                              onClick={() =>
                                updateQuantity(
                                  item.key,
                                  Math.max(minQty, item.quantity - 1)
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cdd9c7] bg-[#F8FAF5] text-[#173F2B] hover:bg-[#edf3e8] disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <Input
                              type="number"
                              min={minQty}
                              value={item.quantity}
                              onChange={(e) => {
                                const parsed = Number(e.target.value);
                                if (Number.isFinite(parsed) && parsed > 0) {
                                  updateQuantity(item.key, parsed);
                                }
                              }}
                              className="h-8 w-20 text-center text-xs font-semibold px-2"
                            />
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() =>
                                updateQuantity(item.key, item.quantity + 1)
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#cdd9c7] bg-[#F8FAF5] text-[#173F2B] hover:bg-[#edf3e8] cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-xs font-bold text-[#173F2B]">
                            {item.quantity} {item.unit}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#dce5d7] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#5b675d]">
              <span>This is a quote enquiry — no online payment required.</span>
              <button
                type="button"
                onClick={clearRequirements}
                className="font-semibold text-red-600 hover:underline cursor-pointer"
              >
                Clear All
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                variant="outline"
                asChild
                onClick={() => setDrawerOpen(false)}
              >
                <Link href="/products">Add More Products</Link>
              </Button>
              <Button
                variant="default"
                asChild
                onClick={() => setDrawerOpen(false)}
              >
                <Link href="/enquiry">
                  Submit Enquiry
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
