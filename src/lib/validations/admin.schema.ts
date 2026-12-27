import { z } from "zod";

function isGoogleMapsUrl(value: string): boolean {
  try {
    const { protocol, hostname, pathname } = new URL(value);
    return (
      protocol === "https:" &&
      (hostname === "maps.google.com" ||
        (hostname === "www.google.com" && pathname.startsWith("/maps")))
    );
  } catch {
    return false;
  }
}

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const inquiryUpdateSchema = z.object({
  status: z.enum(["New", "Contacted", "Quotation Sent", "Closed"]),
  adminNotes: z
    .string()
    .max(3000, "Admin notes cannot exceed 3000 characters")
    .nullable()
    .optional(),
});

export const siteSettingsPayloadSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  announcementText: z.string().trim().max(260).nullable().optional(),
  contactNumber: z.string().trim().max(40).nullable().optional(),
  whatsappNumber: z.string().trim().max(40).nullable().optional(),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .nullable()
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(400).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  state: z.string().trim().max(100).nullable().optional(),
  pincode: z.string().trim().max(12).nullable().optional(),
  googleMapsEmbedUrl: z
    .string()
    .trim()
    .refine(
      (val) => !val || isGoogleMapsUrl(val),
      "Google Maps embed URL must start with https://www.google.com/maps or https://maps.google.com"
    )
    .nullable()
    .optional()
    .or(z.literal("")),
  businessHours: z.string().trim().max(200).nullable().optional(),
  aboutIntro: z.string().trim().max(2000).nullable().optional(),
  aboutValues: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(500),
      })
    )
    .default([]),
  socialLinks: z
    .object({
      facebook: z.string().trim().max(300).optional().or(z.literal("")),
      instagram: z.string().trim().max(300).optional().or(z.literal("")),
      youtube: z.string().trim().max(300).optional().or(z.literal("")),
      linkedin: z.string().trim().max(300).optional().or(z.literal("")),
    })
    .default({}),
  footerContent: z.string().trim().max(500).nullable().optional(),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type InquiryUpdateInput = z.infer<typeof inquiryUpdateSchema>;
export type SiteSettingsPayload = z.infer<typeof siteSettingsPayloadSchema>;
