import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: z.string().url().optional(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional(),
  NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL: z.string().optional(),
});

const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().optional(),
  // Not checked as an address here: this schema guards the database client, and a
  // typo in a notification setting must not stop enquiries from being saved.
  OWNER_EMAIL: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  OWNER_WHATSAPP_NUMBER: z.string().optional(),
  WHATSAPP_TEMPLATE_NAME: z.string().optional(),
  WHATSAPP_API_VERSION: z.string().default("v22.0"),
  TURNSTILE_SECRET_KEY: z.string().optional(),
});

export function isSupabasePublicConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    isSupabasePublicConfigured() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function getPublicEnv() {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY:
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined,
    NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL:
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL || undefined,
  });

  if (!parsed.success) {
    throw new Error(
      `Missing or invalid public Supabase environment variables: ${parsed.error.issues
        .map((i) => i.path.join("."))
        .join(", ")}`
    );
  }

  return parsed.data;
}

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must never be called on the client.");
  }

  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY:
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined,
    NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL:
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL || undefined,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
    OWNER_EMAIL: process.env.OWNER_EMAIL || undefined,
    EMAIL_FROM: process.env.EMAIL_FROM || undefined,
    WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN || undefined,
    WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID || undefined,
    OWNER_WHATSAPP_NUMBER: process.env.OWNER_WHATSAPP_NUMBER || undefined,
    WHATSAPP_TEMPLATE_NAME: process.env.WHATSAPP_TEMPLATE_NAME || undefined,
    WHATSAPP_API_VERSION: process.env.WHATSAPP_API_VERSION || "v22.0",
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY || undefined,
  });

  if (!parsed.success) {
    throw new Error(
      `Missing or invalid server environment variables: ${parsed.error.issues
        .map((i) => i.path.join("."))
        .join(", ")}`
    );
  }

  return parsed.data;
}

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

export function getNotificationConfigStatus() {
  if (typeof window !== "undefined") {
    throw new Error("getNotificationConfigStatus() is server-only.");
  }

  const resendConfigured = Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.OWNER_EMAIL?.trim() &&
      process.env.EMAIL_FROM?.trim()
  );

  const whatsappCloudConfigured = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() &&
      process.env.OWNER_WHATSAPP_NUMBER?.trim()
  );

  return {
    resendConfigured,
    whatsappCloudConfigured,
    turnstileConfigured: Boolean(
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() &&
        process.env.TURNSTILE_SECRET_KEY?.trim()
    ),
  };
}
