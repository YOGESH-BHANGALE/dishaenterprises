import { describe, expect, it } from "vitest";
import { CategoryRepository } from "@/repositories/category.repository";
import { NotFoundError } from "@/lib/utils/errors";
import { createMockSupabaseClient } from "../helpers/supabaseMock";

describe("CategoryRepository", () => {
  const repo = new CategoryRepository();

  it("loads active categories with aggregated active product counts", async () => {
    const client = createMockSupabaseClient({
      categories: () => ({
        data: [
          {
            id: "cat-1",
            name: "Connectors & Fittings",
            slug: "connectors-fittings",
            description: "Barbed connectors",
            image_url: "/images/cat-connectors-fittings.jpg",
            sort_order: 1,
            is_active: true,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
          },
          {
            id: "cat-7",
            name: "Black Ghadi Pipe",
            slug: "black-ghadi-pipe",
            description: "Black lay-flat pipe",
            image_url: "/images/cat-black-ghadi-pipe.jpg",
            sort_order: 7,
            is_active: true,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
          },
        ],
        error: null,
      }),
      products: () => ({
        data: [
          { category_id: "cat-1" },
          { category_id: "cat-1" },
          { category_id: "cat-7" },
        ],
        error: null,
      }),
    });

    const categories = await repo.findActiveCategories(client);
    expect(categories).toHaveLength(2);
    expect(categories[0]).toMatchObject({
      name: "Connectors & Fittings",
      slug: "connectors-fittings",
      productCount: 2,
      isActive: true,
    });
    expect(categories[1]).toMatchObject({
      name: "Black Ghadi Pipe",
      slug: "black-ghadi-pipe",
      productCount: 1,
    });
  });

  it("creates, updates, and deletes categories via repository methods", async () => {
    let deletedId: string | undefined;

    const client = createMockSupabaseClient({
      categories: ({ action, payload, filters }) => {
        if (action === "insert") {
          const p = payload as Record<string, unknown>;
          return {
            data: {
              id: "cat-new",
              name: p.name,
              slug: p.slug,
              description: p.description ?? null,
              image_url: p.image_url ?? null,
              sort_order: p.sort_order ?? 0,
              is_active: p.is_active ?? true,
              created_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-01-01T00:00:00Z",
            },
            error: null,
          };
        }
        if (action === "update") {
          const p = payload as Record<string, unknown>;
          return {
            data: {
              id: "cat-new",
              name: p.name ?? "Updated",
              slug: "updated-cat",
              description: null,
              image_url: null,
              sort_order: 1,
              is_active: false,
              created_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-01-02T00:00:00Z",
            },
            error: null,
          };
        }
        if (action === "delete") {
          deletedId = String(filters.find((f) => f.col === "id")?.val);
          return { data: null, error: null };
        }
        return { data: null, error: null };
      },
    });

    const created = await repo.create(
      { name: "New Fittings", slug: "new-fittings", sort_order: 8 },
      client
    );
    expect(created.id).toBe("cat-new");

    const updated = await repo.update("cat-new", { is_active: false }, client);
    expect(updated.isActive).toBe(false);

    await repo.delete("cat-new", client);
    expect(deletedId).toBe("cat-new");
  });

  it("leaves the product count unset when it could not be read", async () => {
    const client = createMockSupabaseClient({
      categories: () => ({ data: [{ id: "cat-1", name: "Grommet" }], error: null }),
      products: () => ({ data: null, error: { message: "timeout" } }),
    });
    for (const list of [
      await repo.findActiveCategories(client),
      await repo.findAllCategories(client),
    ]) {
      expect(list[0]).not.toHaveProperty("productCount");
    }
  });

  it("updates only the fields it is given and reports an unknown id", async () => {
    let written: unknown;
    const client = createMockSupabaseClient({
      categories: ({ payload }) => {
        written = payload;
        return { data: null, error: { message: "0 rows", code: "PGRST116" } };
      },
    });
    await expect(
      repo.update("nope", { is_active: false }, client)
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(written).toEqual({ is_active: false });
  });
});
