import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { isSupabaseAdminConfigured, isSupabasePublicConfigured } from "@/config/env";
import { DEFAULT_SITE_SETTINGS } from "@/config/site";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { siteSettingsPayloadSchema } from "@/lib/validations/admin.schema";
import { EXPIRE_NOW, FAILED_LOOKUP_CACHE_LIFE } from "@/lib/utils/cache-life";
import { RequestValidationError } from "@/lib/utils/errors";
import type { SiteSettingsEntity } from "@/models/admin.model";
import { inquiryRepository } from "@/repositories/inquiry.repository";
import { settingsRepository } from "@/repositories/settings.repository";
import { authService } from "@/services/auth.service";

async function fetchCachedSiteSettings(): Promise<SiteSettingsEntity> {
  "use cache";
  cacheTag("site-settings");

  if (!isSupabasePublicConfigured()) {
    cacheLife("minutes");
    return DEFAULT_SITE_SETTINGS;
  }

  const settings = await settingsRepository.getSiteSettings();
  // The repository returns this object when the read failed. Caching it for longer
  // would leave the placeholder phone number on the site after a brief outage.
  if (settings === DEFAULT_SITE_SETTINGS) {
    cacheLife(FAILED_LOOKUP_CACHE_LIFE);
  } else {
    cacheLife("minutes");
  }
  return settings;
}

export class AdminController {
  async getPublicSiteSettings(): Promise<SiteSettingsEntity> {
    return fetchCachedSiteSettings();
  }

  async getDashboardOverview() {
    await authService.requireAdminPage();
    if (!isSupabasePublicConfigured()) {
      return {
        stats: {
          totalProducts: 0,
          activeProducts: 0,
          totalCategories: 0,
          newEnquiries: 0,
          contactedEnquiries: 0,
          quotationSentEnquiries: 0,
          closedEnquiries: 0,
        },
        recentEnquiries: [],
      };
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    return inquiryRepository.getDashboardOverview(db);
  }

  async getAdminSiteSettings(): Promise<SiteSettingsEntity> {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();
    // Must fail rather than fall back: the form saves back whatever it was given.
    return settingsRepository.getSiteSettingsOrThrow(db);
  }

  async updateSiteSettings(rawBody: unknown): Promise<SiteSettingsEntity> {
    await authService.requireAdminApi();
    const parsed = siteSettingsPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new RequestValidationError(
        parsed.error.issues[0]?.message || "Invalid website settings payload."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    const updated = await settingsRepository.upsertSiteSettings(
      {
        company_name: parsed.data.companyName,
        logo_url: parsed.data.logoUrl ?? null,
        announcement_text: parsed.data.announcementText ?? null,
        contact_number: parsed.data.contactNumber ?? null,
        whatsapp_number: parsed.data.whatsappNumber ?? null,
        email: parsed.data.email || null,
        address: parsed.data.address ?? null,
        city: parsed.data.city ?? null,
        state: parsed.data.state ?? null,
        pincode: parsed.data.pincode ?? null,
        google_maps_embed_url: parsed.data.googleMapsEmbedUrl || null,
        business_hours: parsed.data.businessHours ?? null,
        about_intro: parsed.data.aboutIntro ?? null,
        about_values: parsed.data.aboutValues,
        social_links: parsed.data.socialLinks,
        footer_content: parsed.data.footerContent ?? null,
      },
      db
    );

    revalidateTag("site-settings", EXPIRE_NOW);
    return updated;
  }
}

export const adminController = new AdminController();
