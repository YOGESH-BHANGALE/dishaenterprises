"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { CheckCircle2, Minus, Plus, Package } from "lucide-react";
import type { ProductEntity, ProductVariant } from "@/models/product.model";
import { useRequirements } from "@/hooks/useRequirements";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";

interface SelectForEnquiryModalProps {
  product: ProductEntity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function SelectForEnquiryForm({
  product,
  onClose,
}: {
  product: ProductEntity;
  onClose: () => void;
}) {
  const { addRequirement } = useRequirements();

  const activeVariants = useMemo(
    () => product.variants.filter((v) => v.is_active !== false),
    [product.variants]
  );

  const firstVar = activeVariants[0];
  const initialUnit =
    firstVar?.unit && product.availableUnits.includes(firstVar.unit)
      ? firstVar.unit
      : product.availableUnits[0] || "Pieces";
  const initialMoq = firstVar?.moq ?? product.minimumOrderQuantity ?? 1;

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    firstVar ? firstVar.id : "default"
  );
  const [unit, setUnit] = useState<string>(initialUnit);
  const [quantity, setQuantity] = useState<number>(
    initialMoq > 0 ? initialMoq : 1
  );
  const [itemNote, setItemNote] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const selectedVariant: ProductVariant | undefined = activeVariants.find(
    (v) => v.id === selectedVariantId
  );

  const effectiveMoq =
    selectedVariant?.moq ?? product.minimumOrderQuantity ?? null;
  const minAllowed = effectiveMoq && effectiveMoq > 0 ? effectiveMoq : 1;

  const handleVariantChange = (variant: ProductVariant) => {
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

  const handleConfirm = () => {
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

    onClose();
  };

  return (
    <>
      <div className="flex items-center gap-3.5 rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-3">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#dce5d7] bg-white">
          {product.images[0]?.url ? (
            <Image
              src={product.images[0].url}
              alt={product.images[0].alt || product.name}
              fill
              sizes="56px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#5b675d]">
              <Package className="h-5 w-5" />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-[#173F2B]">
            {product.name}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {product.category ? (
              <Badge variant="secondary" className="text-[11px]">
                {product.category.name}
              </Badge>
            ) : null}
            {product.colour ? (
              <Badge variant="outline" className="text-[11px]">
                Colour: {product.colour}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {activeVariants.length > 0 && (
          <div className="space-y-2">
            <Label>Available Size / Variant</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeVariants.map((variant) => {
                const isSelected = selectedVariantId === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleVariantChange(variant)}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left text-xs transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#173F2B] bg-[#edf3e8] text-[#173F2B] ring-1 ring-[#173F2B]"
                        : "border-[#cdd9c7] bg-white text-[#202820] hover:border-[#2E7D50]"
                    }`}
                  >
                    <span className="font-bold">{variant.label}</span>
                    {(variant.diameter || variant.roll_length) && (
                      <span className="mt-0.5 text-[11px] text-[#5b675d]">
                        {[variant.diameter, variant.roll_length]
                          .filter(Boolean)
                          .join(" • ")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="modal-quantity">
              Required Quantity{" "}
              {effectiveMoq ? (
                <span className="text-xs font-normal text-[#5b675d]">
                  (Min {effectiveMoq})
                </span>
              ) : null}
            </Label>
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
                id="modal-quantity"
                type="number"
                min={minAllowed}
                value={quantity}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setQuantity(Number.isFinite(val) ? val : minAllowed);
                  setError(null);
                }}
                className="text-center font-semibold"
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
            <Label htmlFor="modal-unit">Unit</Label>
            <Select value={unit} onValueChange={setUnit}>
              <SelectTrigger id="modal-unit">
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
          <Label htmlFor="modal-note">
            Component-Specific Requirement (Optional)
          </Label>
          <Textarea
            id="modal-note"
            rows={2}
            maxLength={400}
            placeholder="e.g., Specify roll length, gauge thickness, pressure rating, or packing preference..."
            value={itemNote}
            onChange={(e) => setItemNote(e.target.value)}
          />
        </div>

        {error && (
          <p className="text-xs font-semibold text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleConfirm}>
            <CheckCircle2 className="h-4 w-4" />
            Add to Requirement
          </Button>
        </div>
      </div>
    </>
  );
}

export function SelectForEnquiryModal({
  product,
  open,
  onOpenChange,
}: SelectForEnquiryModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Select Component for Enquiry</DialogTitle>
          <DialogDescription>
            Choose your required size/variant, unit, and quantity to add this
            item to your requirement list.
          </DialogDescription>
        </DialogHeader>
        {open && product ? (
          <SelectForEnquiryForm
            key={product.id}
            product={product}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
