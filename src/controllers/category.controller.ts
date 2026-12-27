import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { isSupabaseAdminConfigured, isSupabasePublicConfigured } from "@/config/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  categoryPayloadSchema,
  categoryUpdateSchema,
} from "@/lib/validations/product.schema";
import { EXPIRE_NOW, FAILED_LOOKUP_CACHE_LIFE } from "@/lib/utils/cache-life";
import { RequestValidationError } from "@/lib/utils/errors";
import type { CategoryEntity } from "@/models/category.model";
import {
  categoryRepository,
  ConfigurationError,
} from "@/repositories/category.repository";
import { productRepository } from "@/repositories/product.repository";
import { authService } from "@/services/auth.service";

export interface PublicCategoriesResult {
  configured: boolean;
  categories: CategoryEntity[];
  error?: string;
}

async function fetchCachedActiveCategories(): Promise<PublicCategoriesResult> {
  "use cache";
  cacheTag("categories", "catalogue");

  if (!isSupabasePublicConfigured()) {
    cacheLife("minutes");
    return { configured: false, categories: [] };
  }

  try {
    const categories = await categoryRepository.findActiveCategories();
    cacheLife("minutes");
    return { configured: true, categories };
  } catch (err) {
    cacheLife(FAILED_LOOKUP_CACHE_LIFE);
    if (err instanceof ConfigurationError) {
      return { configured: false, categories: [] };
    }
    console.error("[catalogue] could not load categories:", err);
    return {
      configured: true,
      categories: [],
      error: "Categories could not be loaded. Please try again in a moment.",
    };
  }
}

async function fetchCachedCategoryBySlug(
  slug: string
): Promise<{ configured: boolean; category: CategoryEntity | null }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories", `category:${slug}`);

  if (!isSupabasePublicConfigured()) {
    return { configured: false, category: null };
  }

  const category = await categoryRepository.findBySlug(slug, false);
  return { configured: true, category };
}

/** `/products/[slug]` looks for a category first, so a shared slug hides the product. */
async function assertSlugNotUsedByProduct(
  slug: string,
  db: Parameters<typeof categoryRepository.create>[1]
) {
  if (await productRepository.findBySlug(slug, true, db)) {
    throw new RequestValidationError(
      `The slug "${slug}" is already used by a product. Please choose another.`
    );
  }
}

export class CategoryController {
  async getPublicCategories(): Promise<PublicCategoriesResult> {
    return fetchCachedActiveCategories();
  }

  async getPublicCategoryBySlug(slug: string) {
    return fetchCachedCategoryBySlug(slug);
  }

  async getAdminCategories(): Promise<CategoryEntity[]> {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();
    return categoryRepository.findAllCategories(db);
  }

  async createCategory(rawBody: unknown): Promise<CategoryEntity> {
    await authService.requireAdminApi();
    const parsed = categoryPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new RequestValidationError(
        parsed.error.issues[0]?.message || "Invalid category payload."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    await assertSlugNotUsedByProduct(parsed.data.slug, db);
    const created = await categoryRepository.create(
      {
        name: parsed.data.name,
        slug: parsed.data.slug,
        description: parsed.data.description ?? null,
        image_url: parsed.data.imageUrl ?? null,
        sort_order: parsed.data.sortOrder,
        is_active: parsed.data.isActive,
      },
      db
    );

    revalidateTag("categories", EXPIRE_NOW);
    revalidateTag("catalogue", EXPIRE_NOW);
    return created;
  }

  async updateCategory(id: string, rawBody: unknown): Promise<CategoryEntity> {
    await authService.requireAdminApi();
    const parsed = categoryUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new RequestValidationError(
        parsed.error.issues[0]?.message || "Invalid category update payload."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    if (parsed.data.slug !== undefined) {
      await assertSlugNotUsedByProduct(parsed.data.slug, db);
    }
    const updated = await categoryRepository.update(
      id,
      {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.slug !== undefined ? { slug: parsed.data.slug } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description }
          : {}),
        ...(parsed.data.imageUrl !== undefined
          ? { image_url: parsed.data.imageUrl }
          : {}),
        ...(parsed.data.sortOrder !== undefined
          ? { sort_order: parsed.data.sortOrder }
          : {}),
        ...(parsed.data.isActive !== undefined
          ? { is_active: parsed.data.isActive }
          : {}),
      },
      db
    );

    revalidateTag("categories", EXPIRE_NOW);
    revalidateTag("catalogue", EXPIRE_NOW);
    revalidateTag(`category:${updated.slug}`, EXPIRE_NOW);
    return updated;
  }

  async deleteCategory(id: string): Promise<void> {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    await categoryRepository.delete(id, db);
    revalidateTag("categories", EXPIRE_NOW);
    revalidateTag("catalogue", EXPIRE_NOW);
  }
}

export const categoryController = new CategoryController();
