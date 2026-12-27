import { z } from "zod";

// Zod applies `.default()` even to keys that `.partial()` made optional, so a PATCH
// carrying only `isActive` would come back with every other default filled in and
// overwrite the stored values. Defaults are therefore added on the create schemas only.
const categoryFields = {
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(100, "Category name cannot exceed 100 characters"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .max(120, "Slug cannot exceed 120 characters")
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
  description: z
    .string()
    .trim()
    .max(600, "Description cannot exceed 600 characters")
    .nullable()
    .optional(),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
};

export const categoryPayloadSchema = z.object({
  ...categoryFields,
  sortOrder: categoryFields.sortOrder.default(0),
  isActive: categoryFields.isActive.default(true),
});

export const categoryUpdateSchema = z.object(categoryFields).partial();

export const productImageSchema = z.object({
  url: z.string().trim().min(1, "Image URL is required"),
  alt: z.string().trim().max(200).optional().default(""),
});

export const productSpecSchema = z.object({
  label: z.string().trim().min(1, "Specification name is required").max(120),
  value: z.string().trim().min(1, "Specification value is required").max(300),
});

export const productVariantSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1, "Variant label is required").max(120),
  size: z.string().trim().max(80).optional(),
  sku: z.string().trim().max(80).optional(),
  diameter: z.string().trim().max(80).optional(),
  roll_length: z.string().trim().max(80).optional(),
  thickness: z.string().trim().max(80).optional(),
  material: z.string().trim().max(120).optional(),
  pressure_rating: z.string().trim().max(80).optional(),
  colour: z.string().trim().max(80).optional(),
  moq: z.coerce.number().positive().nullable().optional(),
  unit: z.string().trim().max(50).optional(),
  is_active: z.boolean().optional().default(true),
});

const productFields = {
  categoryId: z.string().uuid("Please select a valid category").nullable(),
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(160, "Product name cannot exceed 160 characters"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
  sku: z.string().trim().max(80).nullable().optional(),
  shortDescription: z.string().trim().max(320).nullable().optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  brand: z.string().trim().min(1).max(120),
  images: z.array(productImageSchema),
  specifications: z.array(productSpecSchema),
  variants: z.array(productVariantSchema),
  availableUnits: z
    .array(z.string().trim().min(1).max(100, "Unit names cannot exceed 100 characters"))
    .min(1, "At least one unit is required"),
  minimumOrderQuantity: z.coerce.number().positive().nullable().optional(),
  colour: z.string().trim().max(80).nullable().optional(),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  seoTitle: z.string().trim().max(180).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
};

export const productPayloadSchema = z.object({
  ...productFields,
  brand: productFields.brand.default("DishaEnterprises"),
  images: productFields.images.default([]),
  specifications: productFields.specifications.default([]),
  variants: productFields.variants.default([]),
  availableUnits: productFields.availableUnits.default(["Pieces"]),
  isFeatured: productFields.isFeatured.default(false),
  isActive: productFields.isActive.default(true),
  sortOrder: productFields.sortOrder.default(0),
});

export const productUpdateSchema = z.object(productFields).partial();

export type CategoryPayload = z.infer<typeof categoryPayloadSchema>;
export type ProductPayload = z.infer<typeof productPayloadSchema>;
