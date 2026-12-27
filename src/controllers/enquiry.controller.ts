import { isSupabaseAdminConfigured, isSupabasePublicConfigured } from "@/config/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { enquirySubmissionSchema } from "@/lib/validations/enquiry.schema";
import { inquiryUpdateSchema } from "@/lib/validations/admin.schema";
import {
  inquiryRepository,
  type InquiryListFilter,
} from "@/repositories/inquiry.repository";
import { settingsRepository } from "@/repositories/settings.repository";
import { authService } from "@/services/auth.service";
import {
  enquiryService,
  EnquiryValidationError,
} from "@/services/enquiry.service";
import { csvEscape, formatDateTimeIN } from "@/lib/utils/format";

export class RateLimitError extends Error {
  readonly retryAfterSeconds: number;
  constructor(retryAfterSeconds: number) {
    super("Too many enquiry submissions. Please wait a few minutes and try again.");
    this.name = "RateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class EnquiryController {
  async handlePublicSubmission(rawBody: unknown, clientIp: string) {
    if (!isSupabasePublicConfigured() || !isSupabaseAdminConfigured()) {
      throw new Error(
        "Database connection is not configured yet. Please configure Supabase environment variables."
      );
    }

    const rate = checkRateLimit(`enquiry:${clientIp}`, 10, 10 * 60 * 1000);
    if (!rate.allowed) {
      throw new RateLimitError(rate.retryAfterSeconds);
    }

    const parsed = enquirySubmissionSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new EnquiryValidationError(
        firstIssue?.message || "Please verify the enquiry form fields."
      );
    }

    const adminDb = createAdminSupabaseClient();
    const siteSettings = await settingsRepository.getSiteSettings(adminDb);

    return enquiryService.submitEnquiry(
      parsed.data,
      adminDb,
      siteSettings.whatsappNumber
    );
  }

  async getAdminEnquiries(filters: InquiryListFilter = {}) {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();
    return inquiryRepository.findAllInquiries(filters, db);
  }

  async getAdminEnquiryById(id: string) {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();
    return inquiryRepository.findById(id, db);
  }

  async updateEnquiry(id: string, rawBody: unknown) {
    await authService.requireAdminApi();
    const parsed = inquiryUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new EnquiryValidationError(
        parsed.error.issues[0]?.message || "Invalid status or notes payload."
      );
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    return inquiryRepository.updateStatusAndNotes(
      id,
      {
        status: parsed.data.status,
        admin_notes: parsed.data.adminNotes ?? null,
      },
      db
    );
  }

  async retryNotifications(id: string) {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();
    return enquiryService.retryNotifications(id, db);
  }

  async exportEnquiriesCsv(filters: InquiryListFilter = {}): Promise<string> {
    await authService.requireAdminApi();
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

    const { items } = await inquiryRepository.findAllInquiries(
      { ...filters, page: 1, pageSize: 100 },
      db
    );

    const headers = [
      "Reference Number",
      "Submitted Date",
      "Status",
      "Customer Name",
      "Mobile Number",
      "WhatsApp Number",
      "Email",
      "Village / Town",
      "District",
      "State",
      "PIN Code",
      "Delivery Address",
      "Products Requested",
      "Customer Message",
      "Admin Notes",
    ];

    const rows = items.map((inq) => {
      const productsSummary = inq.items
        .map((item) => {
          const variant =
            item.variantSnapshot?.label ||
            item.variantSnapshot?.size ||
            "Standard";
          return `${item.productNameSnapshot} (${variant}) - ${item.quantity} ${item.unit}`;
        })
        .join(" | ");

      return [
        csvEscape(inq.referenceNumber),
        csvEscape(formatDateTimeIN(inq.createdAt)),
        csvEscape(inq.status),
        csvEscape(inq.customerName),
        csvEscape(inq.mobileNumber),
        csvEscape(inq.whatsappNumber),
        csvEscape(inq.email),
        csvEscape(inq.village),
        csvEscape(inq.district),
        csvEscape(inq.state),
        csvEscape(inq.pincode),
        csvEscape(inq.deliveryAddress),
        csvEscape(productsSummary),
        csvEscape(inq.message),
        csvEscape(inq.adminNotes),
      ].join(",");
    });

    return [headers.map(csvEscape).join(","), ...rows].join("\r\n");
  }
}

export const enquiryController = new EnquiryController();
