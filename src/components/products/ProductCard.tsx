"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckSquare, Package, Star } from "lucide-react";
import type { ProductEntity } from "@/models/product.model";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SubtleHoverCard } from "@/components/ui/motion";

interface ProductCardProps {
  product: ProductEntity;
  onSelectForEnquiry: (product: ProductEntity) => void;
}

export function ProductCard({ product, onSelectForEnquiry }: ProductCardProps) {
  const primaryImage = product.images[0];
  const activeVariants = product.variants.filter((v) => v.is_active !== false);
  const specSummary =
    activeVariants.length > 0
      ? activeVariants
          .slice(0, 3)
          .map((v) => v.size || v.label)
          .join(" • ")
      : product.specifications[0]
        ? `${product.specifications[0].label}: ${product.specifications[0].value}`
        : null;

  return (
    <SubtleHoverCard className="h-full">
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#dce5d7] bg-white shadow-[0_6px_24px_-12px_rgba(23,63,43,0.12)] transition-all hover:border-[#2E7D50]/50 hover:shadow-[0_14px_34px_-14px_rgba(23,63,43,0.2)]">
        <Link
          href={`/products/${product.slug}`}
          className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3F7F0]"
        >
          {primaryImage ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.alt || product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#5b675d]">
              <Package className="h-10 w-10" />
            </div>
          )}

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {product.isFeatured && (
              <Badge variant="accent" className="shadow-xs">
                <Star className="h-3 w-3 fill-current" />
                Featured
              </Badge>
            )}
            {product.colour && (
              <Badge
                variant="default"
                className="bg-[#173F2B]/90 text-white backdrop-blur-xs"
              >
                {product.colour}
              </Badge>
            )}
          </div>
        </Link>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center justify-between gap-2">
            {product.category ? (
              <Link
                href={`/products/${product.category.slug}`}
                className="text-xs font-bold uppercase tracking-wider text-[#2E7D50] hover:underline"
              >
                {product.category.name}
              </Link>
            ) : (
              <span className="text-xs font-bold uppercase tracking-wider text-[#5b675d]">
                Irrigation Component
              </span>
            )}
            {product.minimumOrderQuantity ? (
              <span className="text-[11px] font-medium text-[#5b675d]">
                MOQ: {product.minimumOrderQuantity}
              </span>
            ) : null}
          </div>

          <h3 className="mt-2 text-lg font-bold leading-snug text-[#173F2B] group-hover:text-[#2E7D50] transition-colors">
            <Link href={`/products/${product.slug}`}>{product.name}</Link>
          </h3>

          {product.shortDescription && (
            <p className="mt-2 text-sm leading-relaxed text-[#5b675d] line-clamp-2">
              {product.shortDescription}
            </p>
          )}

          {specSummary && (
            <div className="mt-3 rounded-xl bg-[#F8FAF5] px-3 py-2 text-xs font-medium text-[#202820] border border-[#edf3e8] line-clamp-1">
              {specSummary}
            </div>
          )}

          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-5">
            <Button variant="outline" asChild className="w-full">
              <Link href={`/products/${product.slug}`}>
                View Details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="default"
              onClick={() => onSelectForEnquiry(product)}
              className="w-full"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              Select for Enquiry
            </Button>
          </div>
        </div>
      </article>
    </SubtleHoverCard>
  );
}
