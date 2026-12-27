import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  type CategoryEntity,
  type CategoryInsert,
  type CategoryUpdate,
  mapCategoryRowToEntity,
} from "@/models/category.model";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { isSupabasePublicConfigured } from "@/config/env";
import { isMissingRowError, NotFoundError } from "@/lib/utils/errors";

export class ConfigurationError extends Error {
  readonly code = "SUPABASE_NOT_CONFIGURED";
  constructor(message = "Supabase connection is not configured yet.") {
    super(message);
    this.name = "ConfigurationError";
  }
}

export class CategoryRepository {
  private getReadClient(client?: SupabaseClient<Database>) {
    if (client) return client;
    if (!isSupabasePublicConfigured()) {
      throw new ConfigurationError();
    }
    return createPublicSupabaseClient();
  }

  async findActiveCategories(
    client?: SupabaseClient<Database>
  ): Promise<CategoryEntity[]> {
    const db = this.getReadClient(client);

    const [categoriesRes, productsRes] = await Promise.all([
      db
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      db.from("products").select("category_id").eq("is_active", true),
    ]);

    if (categoriesRes.error) {
      throw new Error(`Failed to fetch categories: ${categoriesRes.error.message}`);
    }

    const counts = new Map<string, number>();
    if (!productsRes.error && productsRes.data) {
      for (const row of productsRes.data) {
        if (row.category_id) {
          counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
        }
      }
    }

    return (categoriesRes.data ?? []).map((row) =>
      mapCategoryRowToEntity(
        row,
        // Leave the count unset when it could not be read, rather than showing 0
        productsRes.error ? undefined : (counts.get(row.id) ?? 0)
      )
    );
  }

  async findAllCategories(
    client?: SupabaseClient<Database>
  ): Promise<CategoryEntity[]> {
    const db = this.getReadClient(client);

    const [categoriesRes, productsRes] = await Promise.all([
      db
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      db.from("products").select("category_id"),
    ]);

    if (categoriesRes.error) {
      throw new Error(`Failed to fetch all categories: ${categoriesRes.error.message}`);
    }

    const counts = new Map<string, number>();
    if (!productsRes.error && productsRes.data) {
      for (const row of productsRes.data) {
        if (row.category_id) {
          counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
        }
      }
    }

    return (categoriesRes.data ?? []).map((row) =>
      mapCategoryRowToEntity(
        row,
        // Leave the count unset when it could not be read, rather than showing 0
        productsRes.error ? undefined : (counts.get(row.id) ?? 0)
      )
    );
  }

  async findBySlug(
    slug: string,
    includeInactive = false,
    client?: SupabaseClient<Database>
  ): Promise<CategoryEntity | null> {
    const db = this.getReadClient(client);
    let query = db.from("categories").select("*").eq("slug", slug);

    if (!includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      throw new Error(`Failed to fetch category by slug: ${error.message}`);
    }
    return data ? mapCategoryRowToEntity(data) : null;
  }

  async findById(
    id: string,
    client?: SupabaseClient<Database>
  ): Promise<CategoryEntity | null> {
    const db = this.getReadClient(client);
    const { data, error } = await db
      .from("categories")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch category by id: ${error.message}`);
    }
    return data ? mapCategoryRowToEntity(data) : null;
  }

  async create(
    payload: CategoryInsert,
    client: SupabaseClient<Database>
  ): Promise<CategoryEntity> {
    const { data, error } = await client
      .from("categories")
      .insert(payload)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to create category.");
    }
    return mapCategoryRowToEntity(data, 0);
  }

  async update(
    id: string,
    payload: CategoryUpdate,
    client: SupabaseClient<Database>
  ): Promise<CategoryEntity> {
    const { data, error } = await client
      .from("categories")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();

    if (isMissingRowError(error)) {
      throw new NotFoundError("Category not found.");
    }
    if (error || !data) {
      throw new Error(error?.message || "Failed to update category.");
    }
    return mapCategoryRowToEntity(data);
  }

  async delete(id: string, client: SupabaseClient<Database>): Promise<void> {
    const { error } = await client.from("categories").delete().eq("id", id);
    if (isMissingRowError(error)) {
      throw new NotFoundError("Category not found.");
    }
    if (error) {
      throw new Error(error.message || "Failed to delete category.");
    }
  }
}

export const categoryRepository = new CategoryRepository();
