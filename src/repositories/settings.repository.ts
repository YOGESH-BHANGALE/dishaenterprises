import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database";
import {
  mapSiteSettingsRowToEntity,
  type SiteSettingsEntity,
  type SiteSettingsUpdate,
} from "@/models/admin.model";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { isSupabasePublicConfigured } from "@/config/env";
import { DEFAULT_SITE_SETTINGS } from "@/config/site";

export class SettingsRepository {
  async getSiteSettings(
    client?: SupabaseClient<Database>
  ): Promise<SiteSettingsEntity> {
    if (!client && !isSupabasePublicConfigured()) {
      return DEFAULT_SITE_SETTINGS;
    }

    try {
      const db = client ?? createPublicSupabaseClient();
      const { data, error } = await db
        .from("site_settings")
        .select("*")
        .eq("singleton_key", "default")
        .maybeSingle();

      if (error || !data) {
        return DEFAULT_SITE_SETTINGS;
      }

      return mapSiteSettingsRowToEntity(data);
    } catch {
      return DEFAULT_SITE_SETTINGS;
    }
  }

  /**
   * For the admin settings form: a failed read must not look like real settings,
   * because saving the form would overwrite the stored row with the defaults.
   */
  async getSiteSettingsOrThrow(
    client: SupabaseClient<Database>
  ): Promise<SiteSettingsEntity> {
    const { data, error } = await client
      .from("site_settings")
      .select("*")
      .eq("singleton_key", "default")
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch website settings: ${error.message}`);
    }

    return data ? mapSiteSettingsRowToEntity(data) : DEFAULT_SITE_SETTINGS;
  }

  async upsertSiteSettings(
    payload: Omit<SiteSettingsUpdate, "singleton_key">,
    client: SupabaseClient<Database>
  ): Promise<SiteSettingsEntity> {
    const { data, error } = await client
      .from("site_settings")
      .upsert(
        {
          singleton_key: "default",
          ...payload,
          about_values: payload.about_values as Json,
          social_links: payload.social_links as Json,
        },
        { onConflict: "singleton_key" }
      )
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to update website settings.");
    }

    return mapSiteSettingsRowToEntity(data);
  }
}

export const settingsRepository = new SettingsRepository();
