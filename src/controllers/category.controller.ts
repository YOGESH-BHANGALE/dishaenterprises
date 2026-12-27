import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { isSupabaseAdminConfigured, isSupabasePublicConfigured } from "@/config/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { categoryPayloadSchema } from "@/lib/validations/product.schema";
import type { CategoryEntity } from "@/models/category.model";
import {
  categoryRepository,
  ConfigurationError,
} from "@/repositories/category.repository";
import { authService } from "@/services/auth.service";

export interface PublicCategoriesResult {
  configured: boolean;
  categories: CategoryEntity[];
  error?: string;
}

async function fetchCachedActiveCategories(): Promise<PublicCategoriesResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories", "catalogue");

  if (!isSupabasePublicConfigured()) {
    return { configured: false, categories: [] };
  }

  try {
    const categories = await categoryRepository.findActiveCategories();
    return { configured: true, categories };
  } catch (err) {
    if (err instanceof ConfigurationError) {
      return { configured: false, categories: [] };
    }
    return {
      configured: true,
      categories: [],
      error: err instanceof Error ? err.message : "Failed to load categories.",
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
      throw new Error(
        parsed.error.issues[0]?.message || "Invalid category payload."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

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

    revalidateTag("categories", "max");
    revalidateTag("catalogue", "max");
    return created;
  }

  async updateCategory(id: string, rawBody: unknown): Promise<CategoryEntity> {
    await authService.requireAdminApi();
    const parsed = categoryPayloadSchema.partial().safeParse(rawBody);
    if (!parsed.success) {
      throw new Error(
        parsed.error.issues[0]?.message || "Invalid category update payload."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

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

    revalidateTag("categories", "max");
    revalidateTag("catalogue", "max");
    revalidateTag(`category:${updated.slug}`, "max");
    return updated;
  }

  async deleteCategory(id: string): Promise<void> {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    await categoryRepository.delete(id, db);
    revalidateTag("categories", "max");
    revalidateTag("catalogue", "max");
  }
}

export const categoryController = new CategoryController();
