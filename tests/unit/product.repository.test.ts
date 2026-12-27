import { describe, expect, it } from "vitest";
import { ProductRepository } from "@/repositories/product.repository";
import { createMockSupabaseClient } from "../helpers/supabaseMock";

describe("ProductRepository", () => {
  const repo = new ProductRepository();

  it("maps joined category data, specs, variants, and filters out inactive categories", async () => {
    const client = createMockSupabaseClient({
      categories: () => ({
        data: { id: "cat-ghadi" },
        error: null,
      }),
      products: () => ({
        data: [
          {
            id: "prod-ghadi",
            category_id: "cat-ghadi",
            name: "Black Ghadi Pipe (Lay-Flat Agricultural Pipe)",
            slug: "black-ghadi-pipe-lay-flat",
            sku: "DE-GHADI-BLK",
            short_description: "Pure black lay-flat pipe",
            description: "Configurable black Ghadi pipe",
            brand: "DishaEnterprises",
            images: [{ url: "/images/cat-black-ghadi-pipe.jpg", alt: "Black Ghadi Pipe" }],
            specifications: [{ label: "Colour", value: "Black Only" }],
            variants: [
              {
                id: "ghadi-2in",
                label: "2 Inch (63 mm) — Black",
                diameter: "63 mm",
                roll_length: "100 m",
                is_active: true,
              },
            ],
            available_units: ["Rolls", "Meters"],
            minimum_order_quantity: 5,
            colour: "Black",
            is_featured: true,
            is_active: true,
            sort_order: 1,
            seo_title: null,
            seo_description: null,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
            categories: {
              id: "cat-ghadi",
              name: "Black Ghadi Pipe",
              slug: "black-ghadi-pipe",
              is_active: true,
            },
          },
          {
            id: "prod-hidden",
            category_id: "cat-inactive",
            name: "Hidden Inactive Category Item",
            slug: "hidden-item",
            sku: null,
            short_description: null,
            description: null,
            brand: "DishaEnterprises",
            images: [],
            specifications: [],
            variants: [],
            available_units: ["Pieces"],
            minimum_order_quantity: null,
            colour: null,
            is_featured: false,
            is_active: true,
            sort_order: 2,
            seo_title: null,
            seo_description: null,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
            categories: {
              id: "cat-inactive",
              name: "Hidden",
              slug: "hidden",
              is_active: false,
            },
          },
        ],
        error: null,
        count: 1,
      }),
    });

    const result = await repo.findPublicProducts(
      { categorySlug: "black-ghadi-pipe", page: 1, pageSize: 12 },
      client
    );

    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toContain("Black Ghadi Pipe");
    expect(result.items[0].colour).toBe("Black");
    expect(result.items[0].variants[0].diameter).toBe("63 mm");
    expect(result.items[0].availableUnits).toEqual(["Rolls", "Meters"]);
    expect(result.totalPages).toBe(1);
  });

  it("returns empty paginated result if categorySlug does not match any active category", async () => {
    const client = createMockSupabaseClient({
      categories: () => ({ data: null, error: null }),
    });

    const result = await repo.findPublicProducts(
      { categorySlug: "nonexistent" },
      client
    );
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });
});
