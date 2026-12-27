"use client";

import { useState } from "react";
import Image from "next/image";
import { Package } from "lucide-react";
import type { ProductImage } from "@/models/product.model";
import { cn } from "@/lib/utils/cn";

export function ProductImageGallery({
  images,
  productName,
}: {
  images: ProductImage[];
  productName: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = images[activeIndex] ?? images[0];

  if (!current) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl border border-[#dce5d7] bg-white text-[#5b675d]">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 opacity-60" />
          <p className="mt-2 text-xs">No product image uploaded yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#dce5d7] bg-white shadow-sm">
        <Image
          src={current.url}
          alt={current.alt || productName}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-3">
          {images.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl border bg-white transition-all cursor-pointer",
                idx === activeIndex
                  ? "border-[#173F2B] ring-2 ring-[#173F2B]"
                  : "border-[#dce5d7] opacity-80 hover:opacity-100"
              )}
              aria-label={`View image ${idx + 1} of ${productName}`}
            >
              <Image
                src={img.url}
                alt={img.alt || `${productName} view ${idx + 1}`}
                fill
                sizes="120px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
