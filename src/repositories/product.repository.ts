import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  mapProductRowToEntity,
  type ProductEntity,
  type ProductInsert,
  type ProductRow,
  type ProductUpdate,
} from "@/models/product.model";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { isSupabasePublicConfigured } from "@/config/env";
import { ConfigurationError } from "@/repositories/category.repository";
import { isMissingRowError, NotFoundError } from "@/lib/utils/errors";
import {
  buildSearchFilter,
  RANGE_NOT_SATISFIABLE,
  toPositiveInt,
} from "@/lib/utils/postgrest";

export type ProductSortOption = "featured" | "newest" | "name-asc" | "name-desc";

export interface PublicProductFilter {
  categorySlug?: string;
  search?: string;
  sort?: ProductSortOption;
  page?: number;
  pageSize?: number;
  featuredOnly?: boolean;
}

export interface PaginatedProductsResult {
  items: ProductEntity[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminProductFilter {
  search?: string;
  categoryId?: string;
  status?: "all" | "active" | "inactive";
}

type ProductRowWithCategory = ProductRow & {
  categories?: { id: string; name: string; slug: string; is_active?: boolean } | null;
};

export class ProductRepository {
  private getReadClient(client?: SupabaseClient<Database>) {
    if (client) return client;
    if (!isSupabasePublicConfigured()) {
      throw new ConfigurationError();
    }
    return createPublicSupabaseClient();
  }

  private mapJoinedRow(row: ProductRowWithCategory): ProductEntity {
    const category = row.categories
      ? {
          id: row.categories.id,
          name: row.categories.name,
          slug: row.categories.slug,
        }
      : null;
    return mapProductRowToEntity(row, category);
  }

  async findPublicProducts(
    filters: PublicProductFilter = {},
    client?: SupabaseClient<Database>
  ): Promise<PaginatedProductsResult> {
    const db = this.getReadClient(client);
    const page = toPositiveInt(filters.page, 1, 1_000_000);
    const pageSize = toPositiveInt(filters.pageSize, 12, 48);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let categoryIdFilter: string | null | undefined;

    if (filters.categorySlug) {
      const { data: cat, error: catErr } = await db
        .from("categories")
        .select("id")
        .eq("slug", filters.categorySlug)
        .eq("is_active", true)
        .maybeSingle();

      if (catErr) {
        throw new Error(`Failed to resolve category filter: ${catErr.message}`);
      }
      if (!cat) {
        return {
          items: [],
          total: 0,
          page,
          pageSize,
          totalPages: 0,
        };
      }
      categoryIdFilter = cat.id;
    }

    let query = db
      .from("products")
      .select("*, categories(id, name, slug, is_active)", { count: "exact" })
      .eq("is_active", true);

    if (categoryIdFilter) {
      query = query.eq("category_id", categoryIdFilter);
    }

    if (filters.featuredOnly) {
      query = query.eq("is_featured", true);
    }

    const term = filters.search?.trim();
    if (term) {
      query = query.or(
        buildSearchFilter(["name", "short_description", "sku"], term)
      );
    }

    switch (filters.sort) {
      case "newest":
        query = query.order("created_at", { ascending: false });
        break;
      case "name-asc":
        query = query.order("name", { ascending: true });
        break;
      case "name-desc":
        query = query.order("name", { ascending: false });
        break;
      case "featured":
      default:
        query = query
          .order("is_featured", { ascending: false })
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false });
        break;
    }

    // Sort keys can tie (seeded products share one created_at), and without a unique
    // last key a tied row can repeat on one page and be missing from another.
    const { data, error, count } = await query
      .order("id", { ascending: true })
      .range(from, to);

    if (error) {
      if (error.code === RANGE_NOT_SATISFIABLE && page > 1) {
        const firstPage = await this.findPublicProducts({ ...filters, page: 1 }, db);
        return { ...firstPage, items: [], page };
      }
      throw new Error(`Failed to fetch products: ${error.message}`);
    }

    const rows = (data ?? []) as ProductRowWithCategory[];
    const items = rows
      .filter((row) => !row.categories || row.categories.is_active !== false)
      .map((row) => this.mapJoinedRow(row));

    const total = count ?? items.length;
    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findAllProducts(
    filters: AdminProductFilter = {},
    client?: SupabaseClient<Database>
  ): Promise<ProductEntity[]> {
    const db = this.getReadClient(client);

    let query = db
      .from("products")
      .select("*, categories(id, name, slug)")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (filters.categoryId && filters.categoryId !== "all") {
      query = query.eq("category_id", filters.categoryId);
    }
    if (filters.status === "active") {
      query = query.eq("is_active", true);
    } else if (filters.status === "inactive") {
      query = query.eq("is_active", false);
    }
    const term = filters.search?.trim();
    if (term) {
      query = query.or(
        buildSearchFilter(["name", "sku", "short_description"], term)
      );
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch admin products: ${error.message}`);
    }

    return ((data ?? []) as ProductRowWithCategory[]).map((row) =>
      this.mapJoinedRow(row)
    );
  }

  async findBySlug(
    slug: string,
    includeInactive = false,
    client?: SupabaseClient<Database>
  ): Promise<ProductEntity | null> {
    const db = this.getReadClient(client);

    let query = db
      .from("products")
      .select("*, categories(id, name, slug, is_active)")
      .eq("slug", slug);

    if (!includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      throw new Error(`Failed to fetch product by slug: ${error.message}`);
    }
    if (!data) return null;

    const row = data as ProductRowWithCategory;
    if (!includeInactive && row.categories && row.categories.is_active === false) {
      return null;
    }

    return this.mapJoinedRow(row);
  }

  async findById(
    id: string,
    client?: SupabaseClient<Database>
  ): Promise<ProductEntity | null> {
    const db = this.getReadClient(client);
    const { data, error } = await db
      .from("products")
      .select("*, categories(id, name, slug)")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch product by id: ${error.message}`);
    }
    return data ? this.mapJoinedRow(data as ProductRowWithCategory) : null;
  }

  async findByIds(
    ids: string[],
    client?: SupabaseClient<Database>
  ): Promise<ProductEntity[]> {
    if (ids.length === 0) return [];
    const db = this.getReadClient(client);
    const { data, error } = await db
      .from("products")
      .select("*, categories(id, name, slug, is_active)")
      .in("id", ids)
      .eq("is_active", true);

    if (error) {
      throw new Error(`Failed to fetch products by ids: ${error.message}`);
    }

    // Enquiries call this with the service role client, so RLS does not hide
    // products whose category has been deactivated.
    return ((data ?? []) as ProductRowWithCategory[])
      .filter((row) => row.categories?.is_active !== false)
      .map((row) => this.mapJoinedRow(row));
  }

  async findRelatedProducts(
    productId: string,
    categoryId: string | null,
    limit = 4,
    client?: SupabaseClient<Database>
  ): Promise<ProductEntity[]> {
    const db = this.getReadClient(client);
    let query = db
      .from("products")
      .select("*, categories(id, name, slug)")
      .eq("is_active", true)
      .neq("id", productId)
      .order("is_featured", { ascending: false })
      .order("sort_order", { ascending: true })
      .limit(limit);

    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch related products: ${error.message}`);
    }

    return ((data ?? []) as ProductRowWithCategory[]).map((row) =>
      this.mapJoinedRow(row)
    );
  }

  async findAllActiveSlugs(
    client?: SupabaseClient<Database>
  ): Promise<Array<{ slug: string; updatedAt: string }>> {
    const db = this.getReadClient(client);
    const { data, error } = await db
      .from("products")
      .select("slug, updated_at")
      .eq("is_active", true);

    if (error) {
      throw new Error(`Failed to fetch product slugs: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      slug: row.slug,
      updatedAt: row.updated_at,
    }));
  }

  async create(
    payload: ProductInsert,
    client: SupabaseClient<Database>
  ): Promise<ProductEntity> {
    const { data, error } = await client
      .from("products")
      .insert(payload)
      .select("*, categories(id, name, slug)")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to create product.");
    }

    return this.mapJoinedRow(data as ProductRowWithCategory);
  }

  async update(
    id: string,
    payload: ProductUpdate,
    client: SupabaseClient<Database>
  ): Promise<ProductEntity> {
    const { data, error } = await client
      .from("products")
      .update(payload)
      .eq("id", id)
      .select("*, categories(id, name, slug)")
      .single();

    if (isMissingRowError(error)) {
      throw new NotFoundError("Product not found.");
    }
    if (error || !data) {
      throw new Error(error?.message || "Failed to update product.");
    }

    return this.mapJoinedRow(data as ProductRowWithCategory);
  }

  async delete(id: string, client: SupabaseClient<Database>): Promise<void> {
    const { error } = await client.from("products").delete().eq("id", id);
    if (isMissingRowError(error)) {
      throw new NotFoundError("Product not found.");
    }
    if (error) {
      throw new Error(error.message || "Failed to delete product.");
    }
  }
}

export const productRepository = new ProductRepository();
