import type { Database, Json } from "@/types/database";
import type { CategoryEntity } from "@/models/category.model";

export type ProductRow = Database["public"]["Tables"]["products"]["Row"];
export type ProductInsert = Database["public"]["Tables"]["products"]["Insert"];
export type ProductUpdate = Database["public"]["Tables"]["products"]["Update"];

export interface ProductImage {
  url: string;
  alt: string;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductVariant {
  id: string;
  label: string;
  size?: string;
  sku?: string;
  diameter?: string;
  roll_length?: string;
  thickness?: string;
  material?: string;
  pressure_rating?: string;
  colour?: string;
  moq?: number | null;
  unit?: string;
  is_active?: boolean;
}

export interface ProductEntity {
  id: string;
  categoryId: string | null;
  category?: Pick<CategoryEntity, "id" | "name" | "slug"> | null;
  name: string;
  slug: string;
  sku: string | null;
  shortDescription: string | null;
  description: string | null;
  brand: string;
  images: ProductImage[];
  specifications: ProductSpecification[];
  variants: ProductVariant[];
  availableUnits: string[];
  minimumOrderQuantity: number | null;
  colour: string | null;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt: string;
  updatedAt: string;
}

export function normalizeProductImages(raw: Json, fallbackAlt: string): ProductImage[] {
  if (!Array.isArray(raw)) return [];
  const list: ProductImage[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      list.push({ url: item.trim(), alt: fallbackAlt });
    } else if (
      item &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      typeof item.url === "string" &&
      item.url.trim()
    ) {
      list.push({
        url: item.url.trim(),
        alt:
          typeof item.alt === "string" && item.alt.trim()
            ? item.alt.trim()
            : fallbackAlt,
      });
    }
  }
  return list;
}

export function normalizeProductSpecs(raw: Json): ProductSpecification[] {
  if (Array.isArray(raw)) {
    const specs: ProductSpecification[] = [];
    for (const item of raw) {
      if (
        item &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof item.label === "string" &&
        typeof item.value === "string"
      ) {
        const label = item.label.trim();
        const value = item.value.trim();
        if (label.length > 0 && value.length > 0) {
          specs.push({ label, value });
        }
      }
    }
    return specs;
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return Object.entries(raw)
      .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== "")
      .map(([label, value]) => ({
        label,
        value: String(value),
      }));
  }
  return [];
}

export function normalizeProductVariants(raw: Json): ProductVariant[] {
  if (!Array.isArray(raw)) return [];
  const variants: ProductVariant[] = [];
  raw.forEach((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return;
    const obj = item as Record<string, Json | undefined>;
    const label =
      typeof obj.label === "string" && obj.label.trim()
        ? obj.label.trim()
        : typeof obj.size === "string" && obj.size.trim()
          ? obj.size.trim()
          : "";
    if (!label) return;
    variants.push({
      id:
        typeof obj.id === "string" && obj.id.trim()
          ? obj.id.trim()
          : `var-${index + 1}`,
      label,
      size: typeof obj.size === "string" ? obj.size : undefined,
      sku: typeof obj.sku === "string" ? obj.sku : undefined,
      diameter: typeof obj.diameter === "string" ? obj.diameter : undefined,
      roll_length: typeof obj.roll_length === "string" ? obj.roll_length : undefined,
      thickness: typeof obj.thickness === "string" ? obj.thickness : undefined,
      material: typeof obj.material === "string" ? obj.material : undefined,
      pressure_rating:
        typeof obj.pressure_rating === "string" ? obj.pressure_rating : undefined,
      colour: typeof obj.colour === "string" ? obj.colour : undefined,
      moq: typeof obj.moq === "number" ? obj.moq : null,
      unit: typeof obj.unit === "string" ? obj.unit : undefined,
      is_active: typeof obj.is_active === "boolean" ? obj.is_active : true,
    });
  });
  return variants;
}

export function normalizeAvailableUnits(raw: Json): string[] {
  if (!Array.isArray(raw)) return ["Pieces"];
  const units = raw
    .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
    .map((u) => u.trim());
  return units.length > 0 ? units : ["Pieces"];
}

export function mapProductRowToEntity(
  row: ProductRow,
  category?: Pick<CategoryEntity, "id" | "name" | "slug"> | null
): ProductEntity {
  return {
    id: row.id,
    categoryId: row.category_id,
    category: category ?? null,
    name: row.name,
    slug: row.slug,
    sku: row.sku,
    shortDescription: row.short_description,
    description: row.description,
    brand: row.brand,
    images: normalizeProductImages(row.images, row.name),
    specifications: normalizeProductSpecs(row.specifications),
    variants: normalizeProductVariants(row.variants),
    availableUnits: normalizeAvailableUnits(row.available_units),
    minimumOrderQuantity:
      row.minimum_order_quantity !== null && row.minimum_order_quantity !== undefined
        ? Number(row.minimum_order_quantity)
        : null,
    colour: row.colour,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    sortOrder: row.sort_order,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
