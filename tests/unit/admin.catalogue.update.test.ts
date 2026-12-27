import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { DEFAULT_SITE_SETTINGS } from "@/config/site";
import { AdminController } from "@/controllers/admin.controller";
import { CategoryController } from "@/controllers/category.controller";
import { ProductController } from "@/controllers/product.controller";
import { categoryRepository } from "@/repositories/category.repository";
import { productRepository } from "@/repositories/product.repository";
import { settingsRepository } from "@/repositories/settings.repository";
import { siteSettingsPayloadSchema } from "@/lib/validations/admin.schema";
import { authService } from "@/services/auth.service";

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("@/config/env", () => ({
  isSupabasePublicConfigured: vi.fn(() => true),
  isSupabaseAdminConfigured: vi.fn(() => true),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: vi.fn(() => ({})),
}));

const categoryId = "550e8400-e29b-41d4-a716-446655440000";

describe("Public catalogue and settings reads that fail", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(cacheLife).mockClear();
  });

  it("hides the database message and caches the failure only briefly", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(productRepository, "findPublicProducts").mockRejectedValue(
      new Error('relation "products" does not exist')
    );
    const result = await new ProductController().getPublicProducts();
    expect(result.error).toBeTruthy();
    expect(result.error).not.toContain("relation");
    expect(cacheLife).toHaveBeenCalledTimes(1);
    expect(cacheLife).toHaveBeenCalledWith(
      expect.objectContaining({ revalidate: 1 })
    );
  });

  it("caches placeholder settings only briefly", async () => {
    vi.spyOn(settingsRepository, "getSiteSettings").mockResolvedValue(
      DEFAULT_SITE_SETTINGS
    );
    await new AdminController().getPublicSiteSettings();
    expect(cacheLife).toHaveBeenCalledWith(
      expect.objectContaining({ revalidate: 1 })
    );
  });
});

describe("Google Maps embed URL", () => {
  const accepts = (googleMapsEmbedUrl: string) =>
    siteSettingsPayloadSchema.safeParse({
      companyName: "DishaEnterprises",
      googleMapsEmbedUrl,
    }).success;

  it("accepts Google Maps addresses and rejects lookalike hosts", () => {
    expect(accepts("https://www.google.com/maps/embed?pb=1")).toBe(true);
    expect(accepts("https://maps.google.com?q=Pune&output=embed")).toBe(true);
    expect(accepts("")).toBe(true);
    expect(accepts("https://maps.google.com.evil.example/")).toBe(false);
  });
});

describe("Admin catalogue updates write only the fields that were sent", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, "requireAdminApi").mockResolvedValue({
      id: "admin-1",
      email: "owner@example.com",
      role: "admin",
    });
    vi.spyOn(productRepository, "update").mockResolvedValue({
      slug: "tee",
    } as never);
    vi.spyOn(categoryRepository, "update").mockResolvedValue({
      slug: "grommet",
    } as never);
    vi.spyOn(productRepository, "findBySlug").mockResolvedValue(null);
    vi.spyOn(categoryRepository, "findBySlug").mockResolvedValue(null);
  });

  it.each([
    [{ isActive: false }, { is_active: false }],
    [{ isFeatured: true }, { is_featured: true }],
  ])("product toggle %o leaves images, specs and variants alone", async (body, written) => {
    await new ProductController().updateProduct("prod-1", body);
    expect(productRepository.update).toHaveBeenCalledWith(
      "prod-1",
      written,
      expect.anything()
    );
  });

  it("category toggle leaves the sort order alone", async () => {
    await new CategoryController().updateCategory("cat-1", { isActive: false });
    expect(categoryRepository.update).toHaveBeenCalledWith(
      "cat-1",
      { is_active: false },
      expect.anything()
    );
  });

  it("rejects a slug that belongs to the other kind of page", async () => {
    vi.spyOn(categoryRepository, "findBySlug").mockResolvedValue({} as never);
    vi.spyOn(productRepository, "findBySlug").mockResolvedValue({} as never);
    await expect(
      new ProductController().updateProduct("prod-1", { slug: "grommet" })
    ).rejects.toThrow(/used by a category/);
    await expect(
      new CategoryController().updateCategory("cat-1", { slug: "tee" })
    ).rejects.toThrow(/used by a product/);
    expect(productRepository.update).not.toHaveBeenCalled();
    expect(categoryRepository.update).not.toHaveBeenCalled();
  });

  it("still writes values that were sent, including empty and null ones", async () => {
    await new ProductController().updateProduct("prod-1", {
      categoryId,
      images: [],
      sku: null,
      sortOrder: 0,
    });
    expect(productRepository.update).toHaveBeenCalledWith(
      "prod-1",
      { category_id: categoryId, images: [], sku: null, sort_order: 0 },
      expect.anything()
    );
  });
});
