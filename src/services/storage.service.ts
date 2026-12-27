import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseAdminConfigured } from "@/config/env";

export const PRODUCT_IMAGES_BUCKET = "product-images";
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export interface UploadImageResult {
  url: string;
  path: string;
}

export class StorageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageValidationError";
  }
}

const EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Reads the image type from the file's first bytes; the browser's claim can be anything. */
export function detectImageMimeType(bytes: Uint8Array): string | null {
  const text = (start: number, end: number) =>
    String.fromCharCode(...bytes.subarray(start, end));

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (text(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  if (text(4, 8) === "ftyp") {
    // "avif" can be the main brand or one of the compatible brands that follow it.
    const boxSize = (bytes[2] << 8) | bytes[3];
    if (/avi[fs]/.test(text(8, Math.min(boxSize, 64)))) return "image/avif";
  }
  return null;
}

function sanitizeFilename(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return clean || "image.jpg";
}

export class StorageService {
  async uploadProductImage(
    file: File,
    folder: "products" | "categories" | "brand" = "products"
  ): Promise<UploadImageResult> {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      throw new StorageValidationError(
        "Unsupported file type. Please upload JPEG, PNG, WebP, or AVIF images."
      );
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new StorageValidationError(
        "Image file size must be between 1 byte and 5 MB."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).slice(2, 8);
    const buffer = Buffer.from(await file.arrayBuffer());
    const contentType = detectImageMimeType(buffer);
    if (!contentType) {
      throw new StorageValidationError(
        "This file is not a valid JPEG, PNG, WebP, or AVIF image."
      );
    }

    const baseName = sanitizeFilename(file.name).replace(/\.[^.]*$/, "") || "image";
    const objectPath = `${folder}/${timestamp}-${randomSuffix}-${baseName}.${EXTENSION_BY_MIME_TYPE[contentType]}`;

    const { error: uploadError } = await db.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(objectPath, buffer, {
        contentType,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    const { data: publicUrlData } = db.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .getPublicUrl(objectPath);

    return {
      url: publicUrlData.publicUrl,
      path: objectPath,
    };
  }

  async deleteProductImage(objectPath: string): Promise<void> {
    if (!objectPath) return;
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    const { error } = await db.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove([objectPath]);

    if (error) {
      throw new Error(`Failed to remove image: ${error.message}`);
    }
  }
}

export const storageService = new StorageService();
