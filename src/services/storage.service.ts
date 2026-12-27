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
    const safeName = sanitizeFilename(file.name);
    const objectPath = `${folder}/${timestamp}-${randomSuffix}-${safeName}`;

    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await db.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type,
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
