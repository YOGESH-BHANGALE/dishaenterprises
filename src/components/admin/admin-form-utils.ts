import type { NotificationStatus } from "@/types/database";

export const NETWORK_ERROR_MESSAGE =
  "Could not reach the server. Check your connection and try again.";

const DEFAULT_ADMIN_PATH = "/admin/dashboard";

/** Limits the login `next` parameter to pages inside this site's admin area. */
export function resolveAdminRedirect(next: string | string[] | undefined): string {
  const value = Array.isArray(next) ? next[0] : next;
  if (!value) return DEFAULT_ADMIN_PATH;

  const base = "http://admin.invalid";
  let url: URL;
  try {
    // Parsing first resolves "..", so "/admin/..//evil.example" is judged by where it leads.
    url = new URL(value, base);
  } catch {
    return DEFAULT_ADMIN_PATH;
  }
  if (
    url.origin !== base ||
    !url.pathname.startsWith("/admin/") ||
    url.pathname.startsWith("/admin/login")
  ) {
    return DEFAULT_ADMIN_PATH;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export const IMAGE_SRC_HELP =
  "Use Upload, a Supabase Storage link, or a site path such as /images/photo.jpg.";

/**
 * Mirrors `images` in next.config.ts. Anything else does not load on the public site,
 * and a site path with a query string makes `next/image` throw.
 */
export function isAllowedImageSrc(src: string): boolean {
  if (src.startsWith("/")) {
    return !src.startsWith("//") && !src.includes("?");
  }
  try {
    const url = new URL(src);
    return (
      url.protocol === "https:" &&
      url.port === "" &&
      /\.supabase\.(co|in)$/.test(url.hostname) &&
      url.pathname.startsWith("/storage/v1/object/public/")
    );
  } catch {
    return false;
  }
}

/** Cleans a slug while it is being typed. `slugify` would remove a hyphen as soon as it is typed. */
export function toSlugDraft(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
}

export type ImageUploadResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

export async function uploadAdminImage(
  file: File,
  folder: "products" | "categories" | "brand"
): Promise<ImageUploadResult> {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);

  let res: Response;
  try {
    res = await fetch("/api/upload", { method: "POST", body });
  } catch {
    return { ok: false, error: NETWORK_ERROR_MESSAGE };
  }
  // A host that rejects a large file answers with HTML or plain text, not JSON.
  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };
  if (!res.ok || !data.url) {
    return {
      ok: false,
      error:
        data.error ||
        (res.status === 413 ? "The image is too large." : "Image upload failed."),
    };
  }
  return { ok: true, url: data.url };
}

const RETRY_CHANNEL_LABELS = {
  ownerEmail: "owner email",
  customerEmail: "customer email",
  ownerWhatsApp: "owner WhatsApp",
} as const;

export type RetryNotificationsResult = Partial<
  Record<keyof typeof RETRY_CHANNEL_LABELS, { status: NotificationStatus }>
>;

/** The retry request succeeds even when a delivery fails, so the outcome is read per channel. */
export function describeRetryOutcome(result: RetryNotificationsResult): {
  tone: "success" | "warning" | "error";
  message: string;
} {
  const labelsWith = (status: NotificationStatus) =>
    (Object.keys(RETRY_CHANNEL_LABELS) as Array<keyof typeof RETRY_CHANNEL_LABELS>)
      .filter((channel) => result[channel]?.status === status)
      .map((channel) => RETRY_CHANNEL_LABELS[channel])
      .join(", ");

  const sent = labelsWith("sent");
  const failed = labelsWith("failed");
  const skipped = labelsWith("skipped");

  if (failed) {
    return {
      tone: "error",
      message: `Still not delivered: ${failed}.${sent ? ` Sent: ${sent}.` : ""} See the delivery logs.`,
    };
  }
  if (!sent) {
    return {
      tone: "warning",
      message: "No notification was sent. See the delivery logs for the reason.",
    };
  }
  return {
    tone: "success",
    message: `Sent: ${sent}.${skipped ? ` Skipped: ${skipped}.` : ""}`,
  };
}
