"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { CategoryEntity } from "@/models/category.model";
import type {
  ProductEntity,
  ProductImage,
  ProductSpecification,
  ProductVariant,
} from "@/models/product.model";
import { DEFAULT_PRODUCT_UNITS } from "@/lib/constants/irrigation";
import { slugify } from "@/lib/utils/slug";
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
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryEntity[];
  initialProduct: ProductEntity | null;
  onSaved: (product: ProductEntity, isEdit: boolean) => void;
}

function ProductFormBody({
  categories,
  initialProduct,
  onClose,
  onSaved,
}: {
  categories: CategoryEntity[];
  initialProduct: ProductEntity | null;
  onClose: () => void;
  onSaved: (product: ProductEntity, isEdit: boolean) => void;
}) {
  const isEdit = Boolean(initialProduct);

  const [categoryId, setCategoryId] = useState<string>(
    initialProduct?.categoryId ?? categories[0]?.id ?? ""
  );
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [slug, setSlug] = useState(initialProduct?.slug ?? "");
  const [sku, setSku] = useState(initialProduct?.sku ?? "");
  const [brand, setBrand] = useState(initialProduct?.brand || "DishaEnterprises");
  const [colour, setColour] = useState(
    initialProduct ? (initialProduct.colour ?? "") : "Black"
  );
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription ?? ""
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? ""
  );
  const [moq, setMoq] = useState<string>(
    initialProduct?.minimumOrderQuantity
      ? String(initialProduct.minimumOrderQuantity)
      : ""
  );
  const [sortOrder, setSortOrder] = useState<number>(
    initialProduct?.sortOrder ?? 0
  );
  const [isFeatured, setIsFeatured] = useState(
    initialProduct?.isFeatured ?? false
  );
  const [isActive, setIsActive] = useState(initialProduct?.isActive ?? true);
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(
    initialProduct?.seoDescription ?? ""
  );

  const [images, setImages] = useState<ProductImage[]>(
    initialProduct?.images ?? []
  );
  const [specifications, setSpecifications] = useState<ProductSpecification[]>(
    initialProduct?.specifications ?? [
      { label: "Material", value: "" },
      { label: "Colour", value: "Black" },
    ]
  );
  const [variants, setVariants] = useState<ProductVariant[]>(
    initialProduct?.variants ?? [
      {
        id: "var-1",
        label: "16 mm",
        size: "16 mm",
        is_active: true,
      },
    ]
  );
  const [availableUnits, setAvailableUnits] = useState<string[]>(
    initialProduct && initialProduct.availableUnits.length > 0
      ? initialProduct.availableUnits
      : ["Pieces", "Packets", "Boxes"]
  );
  const [customUnit, setCustomUnit] = useState("");
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingImage(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "products");
        const res = await fetch("/api/upload", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          toast.error(data.error || `Failed to upload ${file.name}`);
          continue;
        }
        setImages((prev) => [
          ...prev,
          { url: data.url!, alt: name || file.name },
        ]);
      }
      toast.success("Image upload complete");
    } finally {
      setUploadingImage(false);
    }
  };

  const toggleUnit = (unit: string) => {
    setAvailableUnits((prev) => {
      if (prev.includes(unit)) {
        return prev.length > 1 ? prev.filter((u) => u !== unit) : prev;
      }
      return [...prev, unit];
    });
  };

  const handleAddCustomUnit = () => {
    const clean = customUnit.trim();
    if (!clean) return;
    if (!availableUnits.includes(clean)) {
      setAvailableUnits((prev) => [...prev, clean]);
    }
    setCustomUnit("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Product name is required.");
      return;
    }

    setSaving(true);
    try {
      const cleanSlug = slug.trim() || slugify(name);
      const payload = {
        categoryId: categoryId || null,
        name: name.trim(),
        slug: cleanSlug,
        sku: sku.trim() || null,
        shortDescription: shortDescription.trim() || null,
        description: description.trim() || null,
        brand: brand.trim() || "DishaEnterprises",
        images,
        specifications: specifications.filter(
          (s) => s.label.trim() && s.value.trim()
        ),
        variants: variants.filter((v) => v.label.trim()),
        availableUnits,
        minimumOrderQuantity: moq.trim() ? Number(moq) : null,
        colour: colour.trim() || null,
        isFeatured,
        isActive,
        sortOrder: Number(sortOrder) || 0,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
      };

      const endpoint = isEdit
        ? `/api/admin/products/${initialProduct!.id}`
        : "/api/admin/products";
      const res = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        item?: ProductEntity;
        error?: string;
      };

      if (!res.ok || !data.item) {
        toast.error(data.error || "Failed to save product.");
        return;
      }

      toast.success(isEdit ? "Product updated" : "Product created");
      onSaved(data.item, isEdit);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Details */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-name">Product Name *</Label>
              <Input
                id="prod-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!isEdit) setSlug(slugify(e.target.value));
                }}
                placeholder="e.g., Black Ghadi Pipe (Lay-Flat Pipe)"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-slug">URL Slug *</Label>
              <Input
                id="prod-slug"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="e.g., black-ghadi-pipe-lay-flat"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="prod-sku">SKU</Label>
                <Input
                  id="prod-sku"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="DE-GHADI-BLK"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prod-colour">Colour</Label>
                <Input
                  id="prod-colour"
                  value={colour}
                  onChange={(e) => setColour(e.target.value)}
                  placeholder="Black"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="prod-brand">Brand</Label>
              <Input
                id="prod-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prod-moq">Minimum Order Quantity (MOQ)</Label>
              <Input
                id="prod-moq"
                type="number"
                min={1}
                value={moq}
                onChange={(e) => setMoq(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prod-sort">Sort Order</Label>
              <Input
                id="prod-sort"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="prod-short">Short Description</Label>
              <Input
                id="prod-short"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Concise 1-2 line card summary"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prod-desc">Full Description</Label>
              <Textarea
                id="prod-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {/* Multiple Images Upload */}
          <div className="space-y-3 rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Product Images (Multiple Supported)</Label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#173F2B] bg-white px-3 py-1.5 text-xs font-semibold text-[#173F2B] hover:bg-[#edf3e8]">
                {uploadingImage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>Upload to Supabase Storage</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  className="hidden"
                  onChange={(e) => handleUploadFiles(e.target.files)}
                  disabled={uploadingImage}
                />
              </label>
            </div>

            <div className="flex gap-2">
              <Input
                placeholder="Or add image URL / path (e.g., /images/cat-black-ghadi-pipe.jpg)"
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!manualImageUrl.trim()) return;
                  setImages((prev) => [
                    ...prev,
                    { url: manualImageUrl.trim(), alt: name || "Product image" },
                  ]);
                  setManualImageUrl("");
                }}
              >
                Add URL
              </Button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="relative overflow-hidden rounded-xl border border-[#dce5d7] bg-white p-2 space-y-1.5"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#F3F7F0]">
                      <Image
                        src={img.url}
                        alt={img.alt || name || "Product"}
                        fill
                        sizes="160px"
                        className="object-cover"
                      />
                    </div>
                    <Input
                      value={img.alt}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, alt: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Image alt text"
                      className="h-7 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute right-3 top-3 rounded-md bg-white/90 p-1 text-red-600 shadow-xs hover:bg-red-50 cursor-pointer"
                      aria-label="Remove image"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Available Units */}
          <div className="space-y-2">
            <Label>Available Ordering Units</Label>
            <div className="flex flex-wrap gap-2">
              {Array.from(
                new Set([...DEFAULT_PRODUCT_UNITS, ...availableUnits])
              ).map((unitOption) => {
                const selected = availableUnits.includes(unitOption);
                return (
                  <button
                    key={unitOption}
                    type="button"
                    onClick={() => toggleUnit(unitOption)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                      selected
                        ? "border-[#173F2B] bg-[#173F2B] text-white"
                        : "border-[#cdd9c7] bg-white text-[#202820]"
                    }`}
                  >
                    {unitOption}
                  </button>
                );
              })}
            </div>
            <div className="flex max-w-xs gap-2 pt-1">
              <Input
                placeholder="Add custom unit"
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value)}
                className="h-9 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddCustomUnit}
              >
                Add
              </Button>
            </div>
          </div>

          {/* Specifications */}
          <div className="space-y-3 rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-4">
            <div className="flex items-center justify-between">
              <Label>Product Specifications Table</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setSpecifications((prev) => [
                    ...prev,
                    { label: "", value: "" },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Spec Row
              </Button>
            </div>
            <div className="space-y-2">
              {specifications.map((spec, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    placeholder="Specification Name (e.g., Pressure Rating)"
                    value={spec.label}
                    onChange={(e) =>
                      setSpecifications((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, label: e.target.value } : row
                        )
                      )
                    }
                  />
                  <Input
                    placeholder="Value (e.g., 4 kg/cm²)"
                    value={spec.value}
                    onChange={(e) =>
                      setSpecifications((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, value: e.target.value } : row
                        )
                      )
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setSpecifications((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    aria-label="Remove spec row"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Variants & Sizes */}
          <div className="space-y-3 rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Sizes &amp; Variants</Label>
                <p className="text-xs text-[#5b675d]">
                  Supports diameter, roll length, wall thickness, material, and
                  pressure rating (ideal for Black Ghadi Pipe &amp; fittings).
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: `var-${Date.now()}-${prev.length + 1}`,
                      label: "",
                      size: "",
                      is_active: true,
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Variant
              </Button>
            </div>

            <div className="space-y-3">
              {variants.map((variant, idx) => (
                <div
                  key={variant.id}
                  className="rounded-xl border border-[#dce5d7] bg-white p-3 space-y-2"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <Input
                      placeholder="Label * (e.g., 2 Inch Black)"
                      value={variant.label}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, label: e.target.value } : v
                          )
                        )
                      }
                    />
                    <Input
                      placeholder="Size (e.g., 63 mm)"
                      value={variant.size ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, size: e.target.value } : v
                          )
                        )
                      }
                    />
                    <Input
                      placeholder="Diameter"
                      value={variant.diameter ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, diameter: e.target.value } : v
                          )
                        )
                      }
                    />
                    <Input
                      placeholder="Roll Length"
                      value={variant.roll_length ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx
                              ? { ...v, roll_length: e.target.value }
                              : v
                          )
                        )
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-5 items-center">
                    <Input
                      placeholder="Thickness"
                      value={variant.thickness ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, thickness: e.target.value } : v
                          )
                        )
                      }
                    />
                    <Input
                      placeholder="Pressure Rating"
                      value={variant.pressure_rating ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx
                              ? { ...v, pressure_rating: e.target.value }
                              : v
                          )
                        )
                      }
                    />
                    <Input
                      placeholder="Variant SKU"
                      value={variant.sku ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, sku: e.target.value } : v
                          )
                        )
                      }
                    />
                    <Input
                      type="number"
                      min={1}
                      placeholder="Variant MOQ"
                      value={variant.moq ?? ""}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx
                              ? {
                                  ...v,
                                  moq: e.target.value
                                    ? Number(e.target.value)
                                    : null,
                                }
                              : v
                          )
                        )
                      }
                    />
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setVariants((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Visibility & SEO */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-[#dce5d7] bg-white px-4 py-3">
              <div>
                <div className="text-sm font-bold text-[#173F2B]">
                  Active in Public Catalogue
                </div>
                <div className="text-xs text-[#5b675d]">
                  Visible to customers and selectable for enquiry
                </div>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#dce5d7] bg-white px-4 py-3">
              <div>
                <div className="text-sm font-bold text-[#173F2B]">
                  Featured on Homepage
                </div>
                <div className="text-xs text-[#5b675d]">
                  Highlights this product on landing page
                </div>
              </div>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="seo-title">SEO Title (Optional)</Label>
              <Input
                id="seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Custom browser & search title"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="seo-desc">SEO Meta Description (Optional)</Label>
              <Input
                id="seo-desc"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Concise search snippet"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-[#edf3e8] pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Save Product Changes" : "Create Product"}
            </Button>
          </div>
        </form>
  );
}

export function ProductFormDialog({
  open,
  onOpenChange,
  categories,
  initialProduct,
  onSaved,
}: ProductFormDialogProps) {
  const isEdit = Boolean(initialProduct);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit Product: ${initialProduct?.name}` : "Add New Product"}
          </DialogTitle>
          <DialogDescription>
            Configure product details, multiple images, technical specifications,
            variants (diameter/roll length/thickness/pressure), MOQ, and SEO tags.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ProductFormBody
            key={initialProduct?.id ?? "new-product"}
            categories={categories}
            initialProduct={initialProduct}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
