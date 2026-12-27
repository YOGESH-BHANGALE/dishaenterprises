import { Resend } from "resend";
import type { InquiryEntity } from "@/models/inquiry.model";
import { formatDateTimeIN } from "@/lib/utils/format";
import {
  formatInquiryLocation,
  type NotificationDeliveryResult,
} from "@/services/whatsapp.service";

function escapeHtml(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildOwnerEnquiryEmailSubject(referenceNumber: string): string {
  return `New Product Enquiry - DishaEnterprises - ${referenceNumber}`;
}

export function buildOwnerEnquiryEmailHtml(inquiry: InquiryEntity): string {
  const submittedAt = formatDateTimeIN(inquiry.createdAt);
  const location = formatInquiryLocation(inquiry);

  const itemsRows = inquiry.items
    .map((item, idx) => {
      const variant =
        item.variantSnapshot?.label || item.variantSnapshot?.size || "Standard";
      const specsDetails = [
        item.variantSnapshot?.diameter
          ? `Diameter: ${item.variantSnapshot.diameter}`
          : null,
        item.variantSnapshot?.roll_length
          ? `Roll Length: ${item.variantSnapshot.roll_length}`
          : null,
        item.variantSnapshot?.thickness
          ? `Thickness: ${item.variantSnapshot.thickness}`
          : null,
        item.variantSnapshot?.pressure_rating
          ? `Pressure: ${item.variantSnapshot.pressure_rating}`
          : null,
      ]
        .filter(Boolean)
        .join(" | ");

      return `
        <tr style="border-bottom:1px solid #e4ece2;">
          <td style="padding:12px 10px;font-size:14px;color:#202820;">${idx + 1}</td>
          <td style="padding:12px 10px;font-size:14px;color:#173F2B;font-weight:600;">
            ${escapeHtml(item.productNameSnapshot)}
            ${
              specsDetails
                ? `<div style="font-size:12px;color:#556358;font-weight:400;margin-top:2px;">${escapeHtml(specsDetails)}</div>`
                : ""
            }
            ${
              item.specificationsSnapshot?.itemNote
                ? `<div style="font-size:12px;color:#2E7D50;font-weight:500;margin-top:4px;">Note: ${escapeHtml(item.specificationsSnapshot.itemNote)}</div>`
                : ""
            }
          </td>
          <td style="padding:12px 10px;font-size:14px;color:#202820;">${escapeHtml(variant)}</td>
          <td style="padding:12px 10px;font-size:14px;color:#173F2B;font-weight:700;text-align:right;">
            ${item.quantity} ${escapeHtml(item.unit)}
          </td>
        </tr>
      `;
    })
    .join("");

  return `
  <!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(buildOwnerEnquiryEmailSubject(inquiry.referenceNumber))}</title>
    </head>
    <body style="margin:0;padding:0;background-color:#F8FAF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#202820;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F8FAF5;padding:32px 16px;">
        <tr>
          <td align="center">
            <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #dce6d9;">
              <tr>
                <td style="background:#173F2B;padding:28px 32px;color:#ffffff;">
                  <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#B7D96B;font-weight:700;">
                    DishaEnterprises • Agricultural Irrigation Platform
                  </div>
                  <h1 style="margin:8px 0 4px;font-size:22px;line-height:1.3;color:#ffffff;">
                    New Multi-Product Requirement Enquiry
                  </h1>
                  <div style="font-size:14px;color:#dceadd;">
                    Reference ID: <strong style="color:#B7D96B;">${escapeHtml(inquiry.referenceNumber)}</strong>
                  </div>
                </td>
              </tr>

              <tr>
                <td style="padding:28px 32px;">
                  <h2 style="margin:0 0 12px;font-size:16px;color:#173F2B;border-bottom:2px solid #F0F5EC;padding-bottom:8px;">
                    Customer &amp; Delivery Location
                  </h2>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.6;">
                    <tr>
                      <td style="width:160px;padding:4px 0;color:#5c685e;">Full Name</td>
                      <td style="padding:4px 0;font-weight:600;color:#202820;">${escapeHtml(inquiry.customerName)}</td>
                    </tr>
                    <tr>
                      <td style="padding:4px 0;color:#5c685e;">Mobile Number</td>
                      <td style="padding:4px 0;font-weight:600;color:#202820;">${escapeHtml(inquiry.mobileNumber)}</td>
                    </tr>
                    ${
                      inquiry.whatsappNumber
                        ? `<tr>
                            <td style="padding:4px 0;color:#5c685e;">WhatsApp Number</td>
                            <td style="padding:4px 0;color:#202820;">${escapeHtml(inquiry.whatsappNumber)}</td>
                          </tr>`
                        : ""
                    }
                    ${
                      inquiry.email
                        ? `<tr>
                            <td style="padding:4px 0;color:#5c685e;">Email</td>
                            <td style="padding:4px 0;color:#202820;">${escapeHtml(inquiry.email)}</td>
                          </tr>`
                        : ""
                    }
                    <tr>
                      <td style="padding:4px 0;color:#5c685e;">Location</td>
                      <td style="padding:4px 0;color:#202820;">${escapeHtml(location)}</td>
                    </tr>
                    ${
                      inquiry.deliveryAddress
                        ? `<tr>
                            <td style="padding:4px 0;color:#5c685e;vertical-align:top;">Delivery Address</td>
                            <td style="padding:4px 0;color:#202820;">${escapeHtml(inquiry.deliveryAddress)}</td>
                          </tr>`
                        : ""
                    }
                    <tr>
                      <td style="padding:4px 0;color:#5c685e;">Submitted On</td>
                      <td style="padding:4px 0;color:#202820;">${escapeHtml(submittedAt)}</td>
                    </tr>
                  </table>

                  <h2 style="margin:24px 0 12px;font-size:16px;color:#173F2B;border-bottom:2px solid #F0F5EC;padding-bottom:8px;">
                    Selected Product Requirements (${inquiry.items.length})
                  </h2>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e4ece2;border-radius:8px;overflow:hidden;">
                    <thead>
                      <tr style="background:#F3F7F0;text-align:left;font-size:12px;text-transform:uppercase;color:#173F2B;">
                        <th style="padding:10px;">#</th>
                        <th style="padding:10px;">Product</th>
                        <th style="padding:10px;">Size / Variant</th>
                        <th style="padding:10px;text-align:right;">Quantity</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${itemsRows}
                    </tbody>
                  </table>

                  ${
                    inquiry.message
                      ? `
                      <div style="margin-top:24px;padding:16px;background:#F8FAF5;border-left:4px solid #2E7D50;border-radius:6px;">
                        <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#2E7D50;font-weight:700;margin-bottom:6px;">
                          Customer Message
                        </div>
                        <div style="font-size:14px;line-height:1.5;color:#202820;">${escapeHtml(inquiry.message)}</div>
                      </div>
                    `
                      : ""
                  }
                </td>
              </tr>

              <tr>
                <td style="background:#F3F7F0;padding:18px 32px;font-size:12px;color:#5c685e;border-top:1px solid #dce6d9;">
                  Sent automatically by DishaEnterprises Requirement Management Platform. Please log in to your Admin Dashboard to update status and record quotation notes.
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>
  `;
}

export function buildCustomerAcknowledgementEmailHtml(
  inquiry: InquiryEntity
): string {
  const submittedAt = formatDateTimeIN(inquiry.createdAt);
  const itemsList = inquiry.items
    .map((item) => {
      const variant =
        item.variantSnapshot?.label || item.variantSnapshot?.size || "Standard";
      return `<li style="margin-bottom:6px;"><strong>${escapeHtml(item.productNameSnapshot)}</strong> (${escapeHtml(variant)}) — ${item.quantity} ${escapeHtml(item.unit)}</li>`;
    })
    .join("");

  return `
  <!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <title>Requirement Received — DishaEnterprises</title>
    </head>
    <body style="margin:0;padding:0;background-color:#F8FAF5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#202820;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
        <tr>
          <td align="center">
            <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #dce6d9;">
              <tr>
                <td style="background:#173F2B;padding:24px 28px;color:#ffffff;">
                  <div style="font-size:12px;color:#B7D96B;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;">
                    DishaEnterprises
                  </div>
                  <h1 style="margin:8px 0 0;font-size:20px;">We Received Your Product Requirement</h1>
                </td>
              </tr>
              <tr>
                <td style="padding:28px;">
                  <p style="margin:0 0 12px;font-size:15px;">Hello ${escapeHtml(inquiry.customerName)},</p>
                  <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#414d43;">
                    Thank you for submitting your agricultural irrigation component requirement to DishaEnterprises. Our team has logged your request under reference number:
                  </p>
                  <div style="background:#F3F7F0;border:1px solid #d7e5d2;border-radius:10px;padding:14px 18px;margin-bottom:20px;font-size:16px;font-weight:700;color:#173F2B;">
                    Reference ID: ${escapeHtml(inquiry.referenceNumber)}
                  </div>
                  <div style="font-size:14px;font-weight:600;color:#173F2B;margin-bottom:8px;">
                    Summary of Submitted Components:
                  </div>
                  <ul style="padding-left:20px;margin:0 0 20px;font-size:14px;line-height:1.5;color:#202820;">
                    ${itemsList}
                  </ul>
                  <p style="margin:0;font-size:13px;color:#5c685e;">
                    Submitted on ${escapeHtml(submittedAt)}. Our team will contact you on ${escapeHtml(inquiry.mobileNumber)} with pricing and dispatch details.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>
  `;
}

export class EmailService {
  async sendOwnerEnquiryNotification(
    inquiry: InquiryEntity
  ): Promise<NotificationDeliveryResult> {
    if (typeof window !== "undefined") {
      throw new Error("EmailService can only execute on the server.");
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    const ownerEmail = process.env.OWNER_EMAIL?.trim();
    const emailFrom = process.env.EMAIL_FROM?.trim();

    if (!apiKey || !ownerEmail || !emailFrom) {
      return {
        status: "skipped",
        errorMessage:
          "Resend email configuration (RESEND_API_KEY, OWNER_EMAIL, EMAIL_FROM) is incomplete.",
      };
    }

    try {
      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: emailFrom,
        to: [ownerEmail],
        replyTo: inquiry.email || undefined,
        subject: buildOwnerEnquiryEmailSubject(inquiry.referenceNumber),
        html: buildOwnerEnquiryEmailHtml(inquiry),
      });

      if (error) {
        return {
          status: "failed",
          errorMessage: error.message || "Resend failed to deliver owner email.",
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
          err instanceof Error ? err.message : "Unknown Resend email failure",
      };
    }
  }

  async sendCustomerAcknowledgement(
    inquiry: InquiryEntity
  ): Promise<NotificationDeliveryResult> {
    if (!inquiry.email?.trim()) {
      return {
        status: "skipped",
        errorMessage: "No customer email address provided.",
      };
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    const emailFrom = process.env.EMAIL_FROM?.trim();

    if (!apiKey || !emailFrom) {
      return {
        status: "skipped",
        errorMessage: "Resend configuration is incomplete.",
      };
    }

    try {
      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: emailFrom,
        to: [inquiry.email.trim()],
        subject: `Requirement Received - DishaEnterprises (${inquiry.referenceNumber})`,
        html: buildCustomerAcknowledgementEmailHtml(inquiry),
      });

      if (error) {
        return {
          status: "failed",
          errorMessage:
            error.message || "Failed to send customer acknowledgement email.",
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
          err instanceof Error ? err.message : "Unknown Resend email failure",
      };
    }
  }
}

export const emailService = new EmailService();
