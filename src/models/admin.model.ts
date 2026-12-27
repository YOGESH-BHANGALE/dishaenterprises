import type { AdminRole, Database, Json } from "@/types/database";

export type AdminProfileRow = Database["public"]["Tables"]["admin_profiles"]["Row"];
export type SiteSettingsRow = Database["public"]["Tables"]["site_settings"]["Row"];
export type SiteSettingsUpdate = Database["public"]["Tables"]["site_settings"]["Update"];

export interface AdminUser {
  id: string;
  email: string;
  role: AdminRole;
}

export interface AboutValueItem {
  title: string;
  description: string;
}

export interface SocialLinksConfig {
  facebook?: string;
  instagram?: string;
  youtube?: string;
  linkedin?: string;
}

export interface SiteSettingsEntity {
  id: string;
  companyName: string;
  logoUrl: string | null;
  announcementText: string | null;
  contactNumber: string | null;
  whatsappNumber: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  googleMapsEmbedUrl: string | null;
  businessHours: string | null;
  aboutIntro: string | null;
  aboutValues: AboutValueItem[];
  socialLinks: SocialLinksConfig;
  footerContent: string | null;
  updatedAt: string;
}

export interface DashboardStats {
  totalProducts: number;
  activeProducts: number;
  totalCategories: number;
  newEnquiries: number;
  contactedEnquiries: number;
  quotationSentEnquiries: number;
  closedEnquiries: number;
}

export function normalizeAboutValues(raw: Json): AboutValueItem[] {
  if (!Array.isArray(raw)) return [];
  const list: AboutValueItem[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      typeof item.title === "string" &&
      typeof item.description === "string"
    ) {
      list.push({
        title: item.title.trim(),
        description: item.description.trim(),
      });
    }
  }
  return list;
}

export function normalizeSocialLinks(raw: Json): SocialLinksConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return {
    facebook: typeof raw.facebook === "string" ? raw.facebook : "",
    instagram: typeof raw.instagram === "string" ? raw.instagram : "",
    youtube: typeof raw.youtube === "string" ? raw.youtube : "",
    linkedin: typeof raw.linkedin === "string" ? raw.linkedin : "",
  };
}

export function mapSiteSettingsRowToEntity(
  row: SiteSettingsRow
): SiteSettingsEntity {
  return {
    id: row.id,
    companyName: row.company_name,
    logoUrl: row.logo_url,
    announcementText: row.announcement_text,
    contactNumber: row.contact_number,
    whatsappNumber: row.whatsapp_number,
    email: row.email,
    address: row.address,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    googleMapsEmbedUrl: row.google_maps_embed_url,
    businessHours: row.business_hours,
    aboutIntro: row.about_intro,
    aboutValues: normalizeAboutValues(row.about_values),
    socialLinks: normalizeSocialLinks(row.social_links),
    footerContent: row.footer_content,
    updatedAt: row.updated_at,
  };
}
