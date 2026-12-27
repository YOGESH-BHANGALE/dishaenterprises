import type { SocialLinksConfig } from "@/models/admin.model";

const SOCIAL_LABELS: Array<{ key: keyof SocialLinksConfig; label: string }> = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "youtube", label: "YouTube" },
  { key: "linkedin", label: "LinkedIn" },
];

function toSafeWebUrl(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  // Admin settings accept any text, so "facebook.com/shop" is completed and
  // anything that is not a web address (e.g. "javascript:") is dropped.
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value)
    ? value
    : `https://${value.replace(/^\/+/, "")}`;
  try {
    const url = new URL(candidate);
    const isWeb = url.protocol === "https:" || url.protocol === "http:";
    return isWeb && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

export function getPublicSocialLinks(
  config: SocialLinksConfig
): Array<{ label: string; href: string }> {
  return SOCIAL_LABELS.flatMap(({ key, label }) => {
    const href = toSafeWebUrl(config[key]);
    return href ? [{ label, href }] : [];
  });
}
