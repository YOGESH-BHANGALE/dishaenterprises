import type { InquiryEntity } from "@/models/inquiry.model";
import {
  buildWhatsAppClickToChatUrl,
  formatDateTimeIN,
  toWhatsAppDigits,
} from "@/lib/utils/format";

export interface NotificationDeliveryResult {
  status: "sent" | "failed" | "skipped";
  errorMessage?: string;
  sentAt?: string;
}

export function formatInquiryLocation(inquiry: InquiryEntity): string {
  const parts = [
    inquiry.village,
    inquiry.district,
    inquiry.state,
    inquiry.pincode ? `PIN ${inquiry.pincode}` : null,
  ].filter((v): v is string => Boolean(v && v.trim()));
  return parts.length > 0 ? parts.join(", ") : "Location not specified";
}

export function formatInquiryProductsPlainText(inquiry: InquiryEntity): string {
  return inquiry.items
    .map((item, idx) => {
      const sizeLabel =
        item.variantSnapshot?.label || item.variantSnapshot?.size || "Standard";
      const note = item.specificationsSnapshot?.itemNote
        ? ` | Note: ${item.specificationsSnapshot.itemNote}`
        : "";
      return `${idx + 1}. ${item.productNameSnapshot} (${sizeLabel}) — ${item.quantity} ${item.unit}${note}`;
    })
    .join("\n");
}

export function buildOwnerWhatsAppMessageText(inquiry: InquiryEntity): string {
  const submittedAt = formatDateTimeIN(inquiry.createdAt);
  const location = formatInquiryLocation(inquiry);
  const productsText = formatInquiryProductsPlainText(inquiry);

  return [
    `*New Product Enquiry - DishaEnterprises*`,
    `Reference: ${inquiry.referenceNumber}`,
    `Customer: ${inquiry.customerName}`,
    `Mobile: ${inquiry.mobileNumber}`,
    inquiry.whatsappNumber ? `WhatsApp: ${inquiry.whatsappNumber}` : null,
    `Location: ${location}`,
    ``,
    `*Selected Requirements:*`,
    productsText,
    inquiry.message ? `\n*Customer Message:*\n${inquiry.message}` : null,
    `\nSubmitted: ${submittedAt}`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function buildCustomerFollowupMessageText(inquiry: InquiryEntity): string {
  const itemsSummary = inquiry.items
    .map((item) => {
      const variant =
        item.variantSnapshot?.label || item.variantSnapshot?.size || "Standard";
      return `• ${item.productNameSnapshot} (${variant}) - ${item.quantity} ${item.unit}`;
    })
    .join("\n");

  return [
    `Hello DishaEnterprises,`,
    `I have submitted a product requirement enquiry on your website.`,
    `Reference Number: ${inquiry.referenceNumber}`,
    `Name: ${inquiry.customerName}`,
    `Mobile: ${inquiry.mobileNumber}`,
    ``,
    `Requested Items:`,
    itemsSummary,
  ].join("\n");
}

export function buildOwnerWhatsAppFallbackLink(
  inquiry: InquiryEntity,
  ownerNumber: string
): string {
  return buildWhatsAppClickToChatUrl(
    ownerNumber,
    buildCustomerFollowupMessageText(inquiry)
  );
}

export function buildAdminToCustomerWhatsAppLink(inquiry: InquiryEntity): string {
  const target = inquiry.whatsappNumber || inquiry.mobileNumber;
  const greeting = `Hello ${inquiry.customerName}, thank you for contacting DishaEnterprises regarding your enquiry (${inquiry.referenceNumber}).`;
  return buildWhatsAppClickToChatUrl(target, greeting);
}

function sanitizeTemplateParam(value: string, maxLength = 512): string {
  // Meta Cloud API rejects tabs, newlines, and >4 consecutive spaces in template parameters
  return value
    .replace(/[\r\n\t]+/g, "; ")
    .replace(/ {5,}/g, "    ")
    .trim()
    .slice(0, maxLength);
}

export class WhatsAppService {
  async sendOwnerEnquiryNotification(
    inquiry: InquiryEntity
  ): Promise<NotificationDeliveryResult> {
    if (typeof window !== "undefined") {
      throw new Error("WhatsAppService can only run on the server.");
    }

    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const ownerNumberRaw = process.env.OWNER_WHATSAPP_NUMBER?.trim();
    const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
    const apiVersion = process.env.WHATSAPP_API_VERSION?.trim() || "v22.0";

    if (!accessToken || !phoneNumberId || !ownerNumberRaw) {
      return {
        status: "skipped",
        errorMessage:
          "WhatsApp Business Cloud API credentials are not configured; fallback click-to-chat link remains available.",
      };
    }

    const recipientDigits = toWhatsAppDigits(ownerNumberRaw);
    if (!recipientDigits) {
      return {
        status: "failed",
        errorMessage: "Configured OWNER_WHATSAPP_NUMBER is invalid.",
      };
    }

    const endpoint = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

    const submittedAt = formatDateTimeIN(inquiry.createdAt);
    const location = formatInquiryLocation(inquiry);
    const compactProducts = inquiry.items
      .map((item) => {
        const sizeLabel =
          item.variantSnapshot?.label || item.variantSnapshot?.size || "Std";
        return `${item.productNameSnapshot} (${sizeLabel}: ${item.quantity} ${item.unit})`;
      })
      .join(" | ");

    // Prefer Meta-approved business template payload when WHATSAPP_TEMPLATE_NAME is configured
    const requestBody = templateName
      ? {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipientDigits,
          type: "template",
          template: {
            name: templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: [
                  {
                    type: "text",
                    text: sanitizeTemplateParam(inquiry.referenceNumber, 80),
                  },
                  {
                    type: "text",
                    text: sanitizeTemplateParam(inquiry.customerName, 120),
                  },
                  {
                    type: "text",
                    text: sanitizeTemplateParam(inquiry.mobileNumber, 40),
                  },
                  {
                    type: "text",
                    text: sanitizeTemplateParam(location, 180),
                  },
                  {
                    type: "text",
                    text: sanitizeTemplateParam(compactProducts, 600),
                  },
                  {
                    type: "text",
                    text: sanitizeTemplateParam(
                      inquiry.message || "No additional notes",
                      250
                    ),
                  },
                  {
                    type: "text",
                    text: sanitizeTemplateParam(submittedAt, 80),
                  },
                ],
              },
            ],
          },
        }
      : {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipientDigits,
          type: "text",
          text: {
            preview_url: false,
            // Meta rejects longer text, which would drop the largest enquiries.
            body: buildOwnerWhatsAppMessageText(inquiry).slice(0, 4096),
          },
        };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string; code?: number };
      };

      if (!response.ok) {
        const msg =
          payload?.error?.message ||
          `Meta WhatsApp API returned HTTP ${response.status}`;
        return {
          status: "failed",
          errorMessage: msg,
        };
      }

      return {
        status: "sent",
        sentAt: new Date().toISOString(),
      };
    } catch (err) {
      return {
        status: "failed",
        errorMessage:
          err instanceof Error
            ? err.message
            : "Unknown network error calling WhatsApp Cloud API",
      };
    }
  }
}

export const whatsappService = new WhatsAppService();
