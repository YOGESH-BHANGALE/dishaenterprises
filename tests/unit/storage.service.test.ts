// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  detectImageMimeType,
  StorageService,
  StorageValidationError,
} from "@/services/storage.service";

const upload = vi.fn();

vi.mock("@/config/env", () => ({ isSupabaseAdminConfigured: () => true }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    storage: {
      from: () => ({
        upload,
        getPublicUrl: (path: string) => ({ data: { publicUrl: path } }),
      }),
    },
  }),
}));

const bytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));
const png = bytes("\x89PNG\r\n\x1a\n rest of file");

describe("Product image uploads", () => {
  beforeEach(() => {
    upload.mockReset().mockResolvedValue({ error: null });
  });

  it("recognises the four allowed formats by content", () => {
    expect(detectImageMimeType(bytes("\xff\xd8\xff\xe0"))).toBe("image/jpeg");
    expect(detectImageMimeType(png)).toBe("image/png");
    expect(detectImageMimeType(bytes("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(
      detectImageMimeType(bytes("\0\0\0\x1cftypmif1\0\0\0\0mif1avifmiaf"))
    ).toBe("image/avif");
    expect(detectImageMimeType(bytes("\0\0\0\x18ftypisom\0\0\0\0isommp42"))).toBeNull();
    expect(detectImageMimeType(new Uint8Array())).toBeNull();
  });

  it("rejects a page that claims to be a PNG", async () => {
    const file = new File(["<script>alert(1)</script>"], "a.html", {
      type: "image/png",
    });
    await expect(new StorageService().uploadProductImage(file)).rejects.toBeInstanceOf(
      StorageValidationError
    );
    expect(upload).not.toHaveBeenCalled();
  });

  it("stores the real type and extension", async () => {
    const file = new File([png], "tee.html", { type: "image/jpeg" });
    await new StorageService().uploadProductImage(file);
    const [path, , options] = upload.mock.calls[0];
    expect(path).toMatch(/^products\/\d+-[a-z0-9]*-tee\.png$/);
    expect(options.contentType).toBe("image/png");
  });
});
