"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Minus, Plus } from "lucide-react";
import type { ProductEntity, ProductVariant } from "@/models/product.model";
import { useRequirements } from "@/hooks/useRequirements";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ProductDetailRequirementBox({
  product,
}: {
  product: ProductEntity;
}) {
  const { addRequirement, totalLineItems, hydrated } = useRequirements();

  const activeVariants = useMemo(
    () => product.variants.filter((v) => v.is_active !== false),
    [product.variants]
  );

  const firstVar = activeVariants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    firstVar ? firstVar.id : "default"
  );
  const [unit, setUnit] = useState<string>(
    firstVar?.unit && product.availableUnits.includes(firstVar.unit)
      ? firstVar.unit
      : product.availableUnits[0] || "Pieces"
  );
  const [quantity, setQuantity] = useState<number>(
    firstVar?.moq ?? product.minimumOrderQuantity ?? 1
  );
  const [itemNote, setItemNote] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const selectedVariant: ProductVariant | undefined = activeVariants.find(
    (v) => v.id === selectedVariantId
  );

  const effectiveMoq =
    selectedVariant?.moq ?? product.minimumOrderQuantity ?? null;
  const minAllowed = effectiveMoq && effectiveMoq > 0 ? effectiveMoq : 1;

  const handleSelectVariant = (variant: ProductVariant) => {
    setSelectedVariantId(variant.id);
    if (variant.unit && product.availableUnits.includes(variant.unit)) {
      setUnit(variant.unit);
    }
    const nextMin = variant.moq ?? product.minimumOrderQuantity ?? 1;
    if (quantity < nextMin) {
      setQuantity(nextMin);
    }
    setError(null);
  };

  const handleAdd = () => {
    if (!Number.isFinite(quantity) || quantity < minAllowed) {
      setError(`Minimum required quantity is ${minAllowed} ${unit}.`);
      return;
    }

    addRequirement({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      categoryName: product.category?.name ?? null,
      imageUrl: product.images[0]?.url ?? null,
      variantId: selectedVariant?.id ?? "default",
      variantLabel: selectedVariant?.label ?? "Standard",
      variantDetails: selectedVariant
        ? {
            variantId: selectedVariant.id,
            label: selectedVariant.label,
            size: selectedVariant.size,
            sku: selectedVariant.sku ?? product.sku ?? undefined,
            diameter: selectedVariant.diameter,
            roll_length: selectedVariant.roll_length,
            thickness: selectedVariant.thickness,
            material: selectedVariant.material,
            pressure_rating: selectedVariant.pressure_rating,
            colour: selectedVariant.colour ?? product.colour ?? undefined,
          }
        : {
            variantId: "default",
            label: "Standard",
            colour: product.colour ?? undefined,
            sku: product.sku ?? undefined,
          },
      quantity,
      unit,
      moq: effectiveMoq,
      itemNote: itemNote.trim() || undefined,
    });
  };

  return (
    <div className="rounded-2xl border border-[#dce5d7] bg-white p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf3e8] pb-3">
        <h2 className="text-base font-bold text-[#173F2B]">
          Configure Requirement Selection
        </h2>
        {effectiveMoq ? (
          <span className="rounded-full bg-[#edf3e8] px-3 py-1 text-xs font-semibold text-[#173F2B]">
            MOQ: {effectiveMoq} {unit}
          </span>
        ) : null}
      </div>

      {activeVariants.length > 0 && (
        <div className="space-y-2.5">
          <Label>Select Size / Variant</Label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeVariants.map((variant) => {
              const active = selectedVariantId === variant.id;
              const meta = [
                variant.diameter,
                variant.roll_length,
                variant.thickness,
                variant.pressure_rating,
              ]
                .filter(Boolean)
                .join(" • ");

              return (
                <button
                  key={variant.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectVariant(variant)}
                  className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[#173F2B] bg-[#edf3e8] text-[#173F2B] ring-1 ring-[#173F2B]"
                      : "border-[#cdd9c7] bg-white text-[#202820] hover:border-[#2E7D50]"
                  }`}
                >
                  <span className="text-sm font-bold">{variant.label}</span>
                  {meta && (
                    <span className="mt-0.5 text-xs text-[#5b675d]">{meta}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="detail-quantity">Required Quantity</Label>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={quantity <= minAllowed}
              onClick={() => setQuantity((q) => Math.max(minAllowed, q - 1))}
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <Input
              id="detail-quantity"
              type="number"
              min={minAllowed}
              value={quantity}
              onChange={(e) => {
                const val = Number(e.target.value);
                setQuantity(Number.isFinite(val) ? val : minAllowed);
                setError(null);
              }}
              className="text-center font-bold"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="detail-unit">Unit</Label>
          <Select value={unit} onValueChange={setUnit}>
            <SelectTrigger id="detail-unit">
              <SelectValue placeholder="Select unit" />
            </SelectTrigger>
            <SelectContent>
              {product.availableUnits.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="detail-note">
          Additional Specification Note (Optional)
        </Label>
        <Textarea
          id="detail-note"
          rows={2}
          maxLength={400}
          placeholder="Specify custom roll length, thickness, or delivery packaging instructions..."
          value={itemNote}
          onChange={(e) => setItemNote(e.target.value)}
        />
      </div>

      {error && (
        <p className="text-xs font-semibold text-red-600" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 pt-1 sm:flex-row">
        <Button type="button" size="lg" className="flex-1" onClick={handleAdd}>
          <CheckCircle2 className="h-4 w-4" />
          Add to Requirement
        </Button>
        {hydrated && totalLineItems > 0 && (
          <Button type="button" size="lg" variant="accent" asChild>
            <Link href="/enquiry">
              Request a Quote ({totalLineItems})
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
