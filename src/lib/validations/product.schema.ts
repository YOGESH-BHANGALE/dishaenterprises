import { z } from "zod";

export const categoryPayloadSchema = z.object({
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
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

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

export const productPayloadSchema = z.object({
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
  brand: z.string().trim().min(1).max(120).default("DishaEnterprises"),
  images: z.array(productImageSchema).default([]),
  specifications: z.array(productSpecSchema).default([]),
  variants: z.array(productVariantSchema).default([]),
  availableUnits: z
    .array(z.string().trim().min(1))
    .min(1, "At least one unit is required")
    .default(["Pieces"]),
  minimumOrderQuantity: z.coerce.number().positive().nullable().optional(),
  colour: z.string().trim().max(80).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  seoTitle: z.string().trim().max(180).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
});

export type CategoryPayload = z.infer<typeof categoryPayloadSchema>;
export type ProductPayload = z.infer<typeof productPayloadSchema>;
