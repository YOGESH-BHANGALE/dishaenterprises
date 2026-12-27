import { describe, expect, it, vi, beforeEach } from "vitest";
import { productPayloadSchema } from "@/lib/validations/product.schema";
import { ProductController } from "@/controllers/product.controller";
import { authService, AuthError } from "@/services/auth.service";

const revalidateTagMock = vi.fn();

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: (...args: unknown[]) => revalidateTagMock(...args),
}));

vi.mock("@/config/env", () => ({
  isSupabasePublicConfigured: vi.fn(() => true),
  isSupabaseAdminConfigured: vi.fn(() => true),
  getPublicEnv: vi.fn(() => ({
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub-key",
  })),
  getServerEnv: vi.fn(() => ({
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub-key",
    SUPABASE_SERVICE_ROLE_KEY: "service-key",
  })),
}));

describe("Product management validation and controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates Black Ghadi Pipe configurable specifications and variants", () => {
    const parsed = productPayloadSchema.safeParse({
      categoryId: "550e8400-e29b-41d4-a716-446655440000",
      name: "Black Ghadi Pipe (Lay-Flat Pipe)",
      slug: "black-ghadi-pipe-lay-flat",
      colour: "Black",
      images: [
        {
          url: "/images/cat-black-ghadi-pipe.jpg",
          alt: "Black Ghadi Pipe coil",
        },
      ],
      specifications: [
        { label: "Colour", value: "Black Only" },
        { label: "Pressure Rating", value: "4.0 kg/cm²" },
      ],
      variants: [
        {
          id: "ghadi-75mm",
          label: "2.5 Inch (75 mm) — Black",
          diameter: "75 mm",
          roll_length: "100 m",
          thickness: "1.2 mm",
          material: "Heavy-Duty Black Polymer",
          pressure_rating: "4.0 kg/cm²",
          moq: 5,
          unit: "Rolls",
          is_active: true,
        },
      ],
      availableUnits: ["Rolls", "Meters"],
      minimumOrderQuantity: 5,
      isFeatured: true,
      isActive: true,
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.colour).toBe("Black");
      expect(parsed.data.variants[0].diameter).toBe("75 mm");
    }
  });

  it("blocks product creation when requireAdminApi fails", async () => {
    vi.spyOn(authService, "requireAdminApi").mockRejectedValueOnce(
      new AuthError("Authentication required.", 401)
    );

    const controller = new ProductController();
    await expect(controller.createProduct({})).rejects.toBeInstanceOf(
      AuthError
    );
  });
});
