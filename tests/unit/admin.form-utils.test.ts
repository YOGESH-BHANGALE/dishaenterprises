import { afterEach, describe, expect, it, vi } from "vitest";
import {
  describeRetryOutcome,
  isAllowedImageSrc,
  NETWORK_ERROR_MESSAGE,
  resolveAdminRedirect,
  toSlugDraft,
  uploadAdminImage,
} from "@/components/admin/admin-form-utils";

describe("resolveAdminRedirect", () => {
  it("keeps admin pages, including their query", () => {
    expect(resolveAdminRedirect("/admin/enquiries?status=New")).toBe(
      "/admin/enquiries?status=New"
    );
    expect(resolveAdminRedirect(["/admin/products", "/x"])).toBe("/admin/products");
  });

  it.each([
    undefined,
    "",
    "/products",
    "/administrator",
    "/admin/login",
    "//evil.example/admin/x",
    "https://evil.example/admin/x",
    "/admin/..//evil.example",
    "/admin/../\\evil.example",
    "javascript:alert(1)",
  ])("sends %s to the dashboard", (next) => {
    expect(resolveAdminRedirect(next)).toBe("/admin/dashboard");
  });
});

describe("isAllowedImageSrc", () => {
  it("accepts what next/image can load and rejects the rest", () => {
    expect(isAllowedImageSrc("/images/a.jpg")).toBe(true);
    expect(
      isAllowedImageSrc("https://abc.supabase.co/storage/v1/object/public/product-images/a.jpg")
    ).toBe(true);
    for (const src of [
      "images/a.jpg",
      "/images/a.jpg?v=2",
      "//cdn.example/a.jpg",
      "https://example.com/a.jpg",
      "http://abc.supabase.co/storage/v1/object/public/a.jpg",
      "https://abc.supabase.co/other/a.jpg",
      "https://evilsupabase.co/storage/v1/object/public/a.jpg",
    ]) {
      expect(isAllowedImageSrc(src), src).toBe(false);
    }
  });
});

it("lets a hyphen be typed in a slug", () => {
  expect(toSlugDraft("Black-")).toBe("black-");
  expect(toSlugDraft("black pipe")).toBe("black-pipe");
});

describe("describeRetryOutcome", () => {
  it("does not claim success when a delivery failed or nothing was sent", () => {
    expect(
      describeRetryOutcome({
        ownerEmail: { status: "failed" },
        ownerWhatsApp: { status: "sent" },
      })
    ).toMatchObject({ tone: "error", message: expect.stringContaining("owner email") });
    expect(describeRetryOutcome({ ownerEmail: { status: "skipped" } }).tone).toBe("warning");
    expect(describeRetryOutcome({}).tone).toBe("warning");
    expect(describeRetryOutcome({ ownerEmail: { status: "sent" } }).tone).toBe("success");
  });
});

describe("uploadAdminImage", () => {
  afterEach(() => vi.unstubAllGlobals());
  const file = new File(["x"], "a.png", { type: "image/png" });

  it("reports a non-JSON error reply and a network failure instead of throwing", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response("<html>too large</html>", { status: 413 }))
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
    );
    expect(await uploadAdminImage(file, "products")).toEqual({
      ok: false,
      error: "The image is too large.",
    });
    expect(await uploadAdminImage(file, "products")).toEqual({
      ok: false,
      error: NETWORK_ERROR_MESSAGE,
    });
  });
});
