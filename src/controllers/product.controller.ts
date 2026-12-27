import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import type { Json } from "@/types/database";
import { isSupabaseAdminConfigured, isSupabasePublicConfigured } from "@/config/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  productPayloadSchema,
  productUpdateSchema,
} from "@/lib/validations/product.schema";
import { EXPIRE_NOW, FAILED_LOOKUP_CACHE_LIFE } from "@/lib/utils/cache-life";
import { RequestValidationError } from "@/lib/utils/errors";
import type { ProductEntity } from "@/models/product.model";
import {
  categoryRepository,
  ConfigurationError,
} from "@/repositories/category.repository";
import {
  type AdminProductFilter,
  type PaginatedProductsResult,
  productRepository,
  type PublicProductFilter,
} from "@/repositories/product.repository";
import { authService } from "@/services/auth.service";

export interface PublicProductsResponse {
  configured: boolean;
  data: PaginatedProductsResult;
  error?: string;
}

async function fetchCachedPublicProducts(
  filters: PublicProductFilter
): Promise<PublicProductsResponse> {
  "use cache";
  cacheTag("products", "catalogue");

  const empty: PaginatedProductsResult = {
    items: [],
    total: 0,
    page: filters.page ?? 1,
    pageSize: filters.pageSize ?? 12,
    totalPages: 0,
  };

  if (!isSupabasePublicConfigured()) {
    cacheLife("minutes");
    return { configured: false, data: empty };
  }

  try {
    const data = await productRepository.findPublicProducts(filters);
    cacheLife("minutes");
    return { configured: true, data };
  } catch (err) {
    cacheLife(FAILED_LOOKUP_CACHE_LIFE);
    if (err instanceof ConfigurationError) {
      return { configured: false, data: empty };
    }
    console.error("[catalogue] could not load products:", err);
    return {
      configured: true,
      data: empty,
      error: "Products could not be loaded. Please try again in a moment.",
    };
  }
}

async function fetchCachedProductBySlug(slug: string): Promise<{
  configured: boolean;
  product: ProductEntity | null;
  related: ProductEntity[];
}> {
  "use cache";
  cacheLife("minutes");
  // "catalogue" too: renaming or hiding a category changes its product pages.
  cacheTag("products", "catalogue", `product:${slug}`);

  if (!isSupabasePublicConfigured()) {
    return { configured: false, product: null, related: [] };
  }

  const product = await productRepository.findBySlug(slug, false);
  if (!product) {
    return { configured: true, product: null, related: [] };
  }

  const related = await productRepository.findRelatedProducts(
    product.id,
    product.categoryId,
    4
  );

  return { configured: true, product, related };
}

/** `/products/[slug]` looks for a category first, so a shared slug hides the product. */
async function assertSlugNotUsedByCategory(
  slug: string,
  db: Parameters<typeof productRepository.create>[1]
) {
  if (await categoryRepository.findBySlug(slug, true, db)) {
    throw new RequestValidationError(
      `The slug "${slug}" is already used by a category. Please choose another.`
    );
  }
}

export class ProductController {
  async getPublicProducts(
    filters: PublicProductFilter = {}
  ): Promise<PublicProductsResponse> {
    return fetchCachedPublicProducts(filters);
  }

  async getPublicProductDetail(slug: string) {
    return fetchCachedProductBySlug(slug);
  }

  async getAdminProducts(
    filters: AdminProductFilter = {}
  ): Promise<ProductEntity[]> {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();
    return productRepository.findAllProducts(filters, db);
  }

  async createProduct(rawBody: unknown): Promise<ProductEntity> {
    await authService.requireAdminApi();
    const parsed = productPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new RequestValidationError(
        parsed.error.issues[0]?.message || "Invalid product payload."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    await assertSlugNotUsedByCategory(parsed.data.slug, db);
    const created = await productRepository.create(
      {
        category_id: parsed.data.categoryId,
        name: parsed.data.name,
        slug: parsed.data.slug,
        sku: parsed.data.sku ?? null,
        short_description: parsed.data.shortDescription ?? null,
        description: parsed.data.description ?? null,
        brand: parsed.data.brand,
        images: parsed.data.images as unknown as Json,
        specifications: parsed.data.specifications as unknown as Json,
        variants: parsed.data.variants as unknown as Json,
        available_units: parsed.data.availableUnits as unknown as Json,
        minimum_order_quantity: parsed.data.minimumOrderQuantity ?? null,
        colour: parsed.data.colour ?? null,
        is_featured: parsed.data.isFeatured,
        is_active: parsed.data.isActive,
        sort_order: parsed.data.sortOrder,
        seo_title: parsed.data.seoTitle ?? null,
        seo_description: parsed.data.seoDescription ?? null,
      },
      db
    );

    revalidateTag("products", EXPIRE_NOW);
    revalidateTag("categories", EXPIRE_NOW);
    revalidateTag("catalogue", EXPIRE_NOW);
    return created;
  }

  async updateProduct(id: string, rawBody: unknown): Promise<ProductEntity> {
    await authService.requireAdminApi();
    const parsed = productUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new RequestValidationError(
        parsed.error.issues[0]?.message || "Invalid product update payload."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    if (parsed.data.slug !== undefined) {
      await assertSlugNotUsedByCategory(parsed.data.slug, db);
    }
    const updated = await productRepository.update(
      id,
      {
        ...(parsed.data.categoryId !== undefined
          ? { category_id: parsed.data.categoryId }
          : {}),
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.slug !== undefined ? { slug: parsed.data.slug } : {}),
        ...(parsed.data.sku !== undefined ? { sku: parsed.data.sku } : {}),
        ...(parsed.data.shortDescription !== undefined
          ? { short_description: parsed.data.shortDescription }
          : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description }
          : {}),
        ...(parsed.data.brand !== undefined ? { brand: parsed.data.brand } : {}),
        ...(parsed.data.images !== undefined
          ? { images: parsed.data.images as unknown as Json }
          : {}),
        ...(parsed.data.specifications !== undefined
          ? { specifications: parsed.data.specifications as unknown as Json }
          : {}),
        ...(parsed.data.variants !== undefined
          ? { variants: parsed.data.variants as unknown as Json }
          : {}),
        ...(parsed.data.availableUnits !== undefined
          ? { available_units: parsed.data.availableUnits as unknown as Json }
          : {}),
        ...(parsed.data.minimumOrderQuantity !== undefined
          ? { minimum_order_quantity: parsed.data.minimumOrderQuantity }
          : {}),
        ...(parsed.data.colour !== undefined ? { colour: parsed.data.colour } : {}),
        ...(parsed.data.isFeatured !== undefined
          ? { is_featured: parsed.data.isFeatured }
          : {}),
        ...(parsed.data.isActive !== undefined
          ? { is_active: parsed.data.isActive }
          : {}),
        ...(parsed.data.sortOrder !== undefined
          ? { sort_order: parsed.data.sortOrder }
          : {}),
        ...(parsed.data.seoTitle !== undefined
          ? { seo_title: parsed.data.seoTitle }
          : {}),
        ...(parsed.data.seoDescription !== undefined
          ? { seo_description: parsed.data.seoDescription }
          : {}),
      },
      db
    );

    revalidateTag("products", EXPIRE_NOW);
    revalidateTag("categories", EXPIRE_NOW);
    revalidateTag("catalogue", EXPIRE_NOW);
    revalidateTag(`product:${updated.slug}`, EXPIRE_NOW);
    return updated;
  }

  async deleteProduct(id: string): Promise<void> {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    await productRepository.delete(id, db);
    revalidateTag("products", EXPIRE_NOW);
    revalidateTag("categories", EXPIRE_NOW);
    revalidateTag("catalogue", EXPIRE_NOW);
  }
}

export const productController = new ProductController();
