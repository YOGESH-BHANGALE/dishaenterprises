export function formatDateTimeIN(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatDateIN(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `+91${digits.slice(1)}`;
  }
  return input.trim();
}

export function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppClickToChatUrl(
  recipientPhone: string,
  message: string
): string {
  const cleanNumber = toWhatsAppDigits(recipientPhone);
  const encoded = encodeURIComponent(message);
  if (!cleanNumber) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${cleanNumber}?text=${encoded}`;
}

export function generateInquiryReferenceNumber(now: Date = new Date()): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const randomPart = Math.random()
    .toString(36)
    .slice(2, 6)
    .padEnd(4, "0")
    .toUpperCase();
  return `DE-${yyyy}${mm}${dd}-${randomPart}`;
}

export function csvEscape(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  // Neutralize spreadsheet formula injection and wrap cleanly
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
