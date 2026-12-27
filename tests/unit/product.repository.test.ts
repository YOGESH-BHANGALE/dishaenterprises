import { describe, expect, it } from "vitest";
import { ProductRepository } from "@/repositories/product.repository";
import { NotFoundError } from "@/lib/utils/errors";
import { createRecordingClient, PAST_LAST_ROW } from "../helpers/recordingClient";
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

  it("does not offer products of a deactivated category to the enquiry service", async () => {
    const row = { name: "Tee", images: [], specifications: [], variants: [], available_units: [] };
    const { client, requests } = createRecordingClient(() => ({
      body: [
        { ...row, id: "shown", categories: { id: "c1", name: "A", slug: "a", is_active: true } },
        { ...row, id: "hidden", categories: { id: "c2", name: "B", slug: "b", is_active: false } },
        { ...row, id: "uncategorised", categories: null },
      ],
    }));
    const products = await repo.findByIds(["shown", "hidden", "uncategorised"], client);
    expect(products.map((p) => p.id)).toEqual(["shown", "uncategorised"]);
    expect(requests[0].params.get("select")).toContain("is_active");
  });

  it("quotes search text in the public and admin lists", async () => {
    const { client, requests } = createRecordingClient(() => ({ count: 0 }));
    await repo.findPublicProducts({ search: "16 mm, (black)" }, client);
    await repo.findAllProducts({ search: "16 mm, (black)" }, client);
    expect(requests).toHaveLength(2);
    for (const { params } of requests) {
      expect(params.get("or")).toContain('name.ilike."%16 mm, (black)%",');
    }
  });

  it.each(["featured", "newest", "name-asc", "name-desc"] as const)(
    "ends the %s order with a unique key so pages do not overlap",
    async (sort) => {
      const { client, requests } = createRecordingClient(() => ({ count: 0 }));
      await repo.findPublicProducts({ sort }, client);
      expect(requests[0].params.get("order")).toMatch(/,id\.asc$/);
    }
  );

  it("returns an empty page with the real totals when the page is past the end", async () => {
    const { client } = createRecordingClient(({ params }) =>
      params.get("offset") === "0" ? { count: 13 } : PAST_LAST_ROW
    );
    await expect(
      repo.findPublicProducts({ page: 99, pageSize: 12 }, client)
    ).resolves.toEqual({ items: [], total: 13, page: 99, pageSize: 12, totalPages: 2 });
  });

  it("updates only the fields it is given and reports an unknown id", async () => {
    let written: unknown;
    const client = createMockSupabaseClient({
      products: ({ payload }) => {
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
