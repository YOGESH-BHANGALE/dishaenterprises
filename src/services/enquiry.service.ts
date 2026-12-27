import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, NotificationChannel } from "@/types/database";
import type { EnquirySubmissionInput } from "@/lib/validations/enquiry.schema";
import type {
  InquiryEntity,
  InquiryInsert,
  InquiryItemInsert,
} from "@/models/inquiry.model";
import {
  inquiryRepository,
  type InquiryRepository,
} from "@/repositories/inquiry.repository";
import {
  productRepository,
  type ProductRepository,
} from "@/repositories/product.repository";
import { emailService, type EmailService } from "@/services/email.service";
import {
  buildOwnerWhatsAppFallbackLink,
  whatsappService,
  type NotificationDeliveryResult,
  type WhatsAppService,
} from "@/services/whatsapp.service";
import {
  generateInquiryReferenceNumber,
  normalizeIndianPhone,
} from "@/lib/utils/format";
import { NotFoundError } from "@/lib/utils/errors";

export class EnquiryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnquiryValidationError";
  }
}

export interface SubmitEnquiryOutcome {
  inquiry: InquiryEntity;
  notifications: {
    ownerEmail: NotificationDeliveryResult;
    customerEmail: NotificationDeliveryResult;
    ownerWhatsApp: NotificationDeliveryResult;
  };
  fallbackWhatsAppUrl: string | null;
}

const IDEMPOTENCY_WINDOW_MS = 5 * 60 * 1000;
const NOTIFICATION_TIMEOUT_MS = 10_000;
const MAX_REFERENCE_ATTEMPTS = 3;

const recentSubmissions = new Map<
  string,
  {
    fingerprint: string;
    outcome: Promise<SubmitEnquiryOutcome>;
    expiresAt: number;
  }
>();

function submissionFingerprint(input: EnquirySubmissionInput): string {
  const content = {
    ...input,
    idempotencyKey: undefined,
    turnstileToken: undefined,
  };
  return createHash("sha256").update(JSON.stringify(content)).digest("hex");
}

function isReferenceCollision(error: unknown): boolean {
  return (
    error instanceof Error &&
    /duplicate key/i.test(error.message) &&
    error.message.includes("reference_number")
  );
}

/** A provider that never answers must not hold up the customer or the delivery log. */
async function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new Error("No answer from the provider in time; it may still arrive.")
        ),
      NOTIFICATION_TIMEOUT_MS
    );
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyTurnstileTokenIfConfigured(
  token?: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  if (!secret || !siteKey) {
    return true;
  }
  if (!token?.trim()) {
    return false;
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token.trim(),
    });
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      }
    );
    const json = (await res.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}

export class EnquiryService {
  constructor(
    private readonly inquiriesRepo: InquiryRepository = inquiryRepository,
    private readonly productsRepo: ProductRepository = productRepository,
    private readonly emailSvc: EmailService = emailService,
    private readonly whatsappSvc: WhatsAppService = whatsappService
  ) {}

  async submitEnquiry(
    input: EnquirySubmissionInput,
    client: SupabaseClient<Database>,
    ownerWhatsAppFallbackNumber?: string | null
  ): Promise<SubmitEnquiryOutcome> {
    // 1. Duplicate submission prevention via idempotencyKey. The content is compared
    // too: the form keeps its key while the customer browses on, and answering a
    // different second enquiry with the first one's receipt would lose it.
    const key = input.idempotencyKey;
    if (!key) {
      return this.processSubmission(input, client, ownerWhatsAppFallbackNumber);
    }

    const now = Date.now();
    for (const [recentKey, entry] of recentSubmissions) {
      if (entry.expiresAt <= now) recentSubmissions.delete(recentKey);
    }

    const fingerprint = submissionFingerprint(input);
    const recent = recentSubmissions.get(key);
    if (recent?.fingerprint === fingerprint) {
      return recent.outcome;
    }

    // Stored before it settles, so a double click waits for the same result.
    const outcome = this.processSubmission(
      input,
      client,
      ownerWhatsAppFallbackNumber
    );
    recentSubmissions.set(key, {
      fingerprint,
      outcome,
      expiresAt: now + IDEMPOTENCY_WINDOW_MS,
    });
    try {
      return await outcome;
    } catch (error) {
      if (recentSubmissions.get(key)?.outcome === outcome) {
        recentSubmissions.delete(key);
      }
      throw error;
    }
  }

  private async processSubmission(
    input: EnquirySubmissionInput,
    client: SupabaseClient<Database>,
    ownerWhatsAppFallbackNumber?: string | null
  ): Promise<SubmitEnquiryOutcome> {
    // 2. Verify Turnstile if configured
    const turnstileOk = await verifyTurnstileTokenIfConfigured(
      input.turnstileToken
    );
    if (!turnstileOk) {
      throw new EnquiryValidationError(
        "Security verification failed. Please complete the challenge and retry."
      );
    }

    // 3. Load live active products from Supabase to enforce MOQ and build trustworthy snapshots
    const requestedProductIds = Array.from(
      new Set(input.items.map((item) => item.productId))
    );
    const liveProducts = await this.productsRepo.findByIds(
      requestedProductIds,
      client
    );
    const productById = new Map(liveProducts.map((p) => [p.id, p]));

    const itemInserts: Omit<InquiryItemInsert, "inquiry_id">[] = [];

    for (const item of input.items) {
      const liveProduct = productById.get(item.productId);
      if (!liveProduct) {
        throw new EnquiryValidationError(
          `Product "${item.productName}" is no longer available in the active catalogue.`
        );
      }

      const activeVariants = liveProduct.variants.filter(
        (v) => v.is_active !== false
      );
      const matchedVariant =
        activeVariants.find((v) => v.id === item.variantId) ??
        activeVariants.find((v) => v.label === item.variantLabel);

      // Only sizes and units the catalogue offers are accepted. This text is stored
      // and emailed under the business's name, so it must not come from the request.
      if (
        !matchedVariant &&
        (activeVariants.length > 0 || item.variantId !== "default")
      ) {
        throw new EnquiryValidationError(
          `The size you selected for "${liveProduct.name}" is no longer available. Please remove it and select it again.`
        );
      }
      if (!liveProduct.availableUnits.includes(item.unit)) {
        throw new EnquiryValidationError(
          `"${liveProduct.name}" is no longer offered in the unit you selected. Please remove it and select it again.`
        );
      }

      const effectiveMoq =
        matchedVariant?.moq ?? liveProduct.minimumOrderQuantity ?? null;

      if (effectiveMoq !== null && effectiveMoq > 0 && item.quantity < effectiveMoq) {
        throw new EnquiryValidationError(
          `"${liveProduct.name}" requires a minimum quantity of ${effectiveMoq} ${item.unit}.`
        );
      }

      const variantSnapshot = {
        variantId: matchedVariant?.id ?? "default",
        label: matchedVariant?.label ?? "Standard",
        size: matchedVariant?.size,
        sku: matchedVariant?.sku ?? liveProduct.sku ?? undefined,
        diameter: matchedVariant?.diameter,
        roll_length: matchedVariant?.roll_length,
        thickness: matchedVariant?.thickness,
        material: matchedVariant?.material,
        pressure_rating: matchedVariant?.pressure_rating,
        colour: matchedVariant?.colour ?? liveProduct.colour ?? undefined,
      };

      const specificationsSnapshot = {
        itemNote: item.itemNote?.trim() || undefined,
        moq: effectiveMoq,
        categoryName: liveProduct.category?.name ?? undefined,
        specs: liveProduct.specifications,
      };

      itemInserts.push({
        product_id: liveProduct.id,
        product_name_snapshot: liveProduct.name,
        variant_snapshot: variantSnapshot as unknown as Json,
        quantity: item.quantity,
        unit: item.unit,
        specifications_snapshot: specificationsSnapshot as unknown as Json,
      });
    }

    // 4. Persist inquiry & line items in PostgreSQL BEFORE attempting external notifications
    const mobileNormalized = normalizeIndianPhone(input.mobileNumber);
    const whatsappNormalized = input.sameAsMobile
      ? mobileNormalized
      : input.whatsappNumber?.trim()
        ? normalizeIndianPhone(input.whatsappNumber)
        : null;

    const savedInquiry = await this.saveWithUniqueReference(
      {
        customer_name: input.customerName.trim(),
        mobile_number: mobileNormalized,
        whatsapp_number: whatsappNormalized,
        email: input.email?.trim() || null,
        village: input.village?.trim() || null,
        district: input.district?.trim() || null,
        state: input.state?.trim() || null,
        pincode: input.pincode?.trim() || null,
        delivery_address: input.deliveryAddress?.trim() || null,
        message: input.message?.trim() || null,
        status: "New",
      },
      itemInserts,
      client
    );

    // 5. Deliver notifications and log each channel outcome independently
    const notifications = await this.dispatchNotifications(savedInquiry, client);

    const effectiveOwnerWa =
      process.env.OWNER_WHATSAPP_NUMBER?.trim() ||
      ownerWhatsAppFallbackNumber?.trim() ||
      "";
    const fallbackWhatsAppUrl = effectiveOwnerWa
      ? buildOwnerWhatsAppFallbackLink(savedInquiry, effectiveOwnerWa)
      : null;

    // The enquiry is already stored. Failing here would tell the customer it was not
    // and they would send it again.
    const reloaded = await this.inquiriesRepo
      .findById(savedInquiry.id, client)
      .catch((error: unknown) => {
        console.error("[enquiry] saved, but could not be reloaded:", error);
        return null;
      });

    return {
      inquiry: reloaded ?? savedInquiry,
      notifications,
      fallbackWhatsAppUrl,
    };
  }

  /** The random part of a reference is 4 characters, so two on one day can clash. */
  private async saveWithUniqueReference(
    inquiry: Omit<InquiryInsert, "reference_number">,
    items: Omit<InquiryItemInsert, "inquiry_id">[],
    client: SupabaseClient<Database>
  ): Promise<InquiryEntity> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.inquiriesRepo.createInquiryWithItems(
          { ...inquiry, reference_number: generateInquiryReferenceNumber() },
          items,
          client
        );
      } catch (error) {
        if (attempt >= MAX_REFERENCE_ATTEMPTS || !isReferenceCollision(error)) {
          throw error;
        }
      }
    }
  }

  async dispatchNotifications(
    inquiry: InquiryEntity,
    client: SupabaseClient<Database>
  ): Promise<{
    ownerEmail: NotificationDeliveryResult;
    customerEmail: NotificationDeliveryResult;
    ownerWhatsApp: NotificationDeliveryResult;
  }> {
    // On a retry, a channel that was already delivered is not sent or logged again.
    const deliveredBefore = (
      channel: NotificationChannel
    ): NotificationDeliveryResult | null => {
      const log = inquiry.notificationLogs.find(
        (entry) => entry.channel === channel && entry.status === "sent"
      );
      return log ? { status: "sent", sentAt: log.sentAt ?? undefined } : null;
    };
    const ownerEmailBefore = deliveredBefore("email_owner");
    const customerEmailBefore = deliveredBefore("email_customer");
    const ownerWaBefore = deliveredBefore("whatsapp_owner");

    const [ownerEmailRes, customerEmailRes, ownerWaRes] =
      await Promise.allSettled([
        ownerEmailBefore ??
          withTimeout(this.emailSvc.sendOwnerEnquiryNotification(inquiry)),
        customerEmailBefore ??
          withTimeout(this.emailSvc.sendCustomerAcknowledgement(inquiry)),
        ownerWaBefore ??
          withTimeout(this.whatsappSvc.sendOwnerEnquiryNotification(inquiry)),
      ]);

    const ownerEmail: NotificationDeliveryResult =
      ownerEmailRes.status === "fulfilled"
        ? ownerEmailRes.value
        : {
            status: "failed",
            errorMessage:
              ownerEmailRes.reason instanceof Error
                ? ownerEmailRes.reason.message
                : "Owner email notification threw an exception",
          };

    const customerEmail: NotificationDeliveryResult =
      customerEmailRes.status === "fulfilled"
        ? customerEmailRes.value
        : {
            status: "failed",
            errorMessage:
              customerEmailRes.reason instanceof Error
                ? customerEmailRes.reason.message
                : "Customer email notification threw an exception",
          };

    const ownerWhatsApp: NotificationDeliveryResult =
      ownerWaRes.status === "fulfilled"
        ? ownerWaRes.value
        : {
            status: "failed",
            errorMessage:
              ownerWaRes.reason instanceof Error
                ? ownerWaRes.reason.message
                : "WhatsApp notification threw an exception",
          };

    await Promise.all([
      ...(ownerEmailBefore
        ? []
        : [
            this.inquiriesRepo.insertNotificationLog(
              {
                inquiryId: inquiry.id,
                channel: "email_owner",
                status: ownerEmail.status,
                errorMessage: ownerEmail.errorMessage ?? null,
                sentAt: ownerEmail.sentAt ?? null,
              },
              client
            ),
          ]),
      ...(inquiry.email && !customerEmailBefore
        ? [
            this.inquiriesRepo.insertNotificationLog(
              {
                inquiryId: inquiry.id,
                channel: "email_customer",
                status: customerEmail.status,
                errorMessage: customerEmail.errorMessage ?? null,
                sentAt: customerEmail.sentAt ?? null,
              },
              client
            ),
          ]
        : []),
      ...(ownerWaBefore
        ? []
        : [
            this.inquiriesRepo.insertNotificationLog(
              {
                inquiryId: inquiry.id,
                channel: "whatsapp_owner",
                status: ownerWhatsApp.status,
                errorMessage: ownerWhatsApp.errorMessage ?? null,
                sentAt: ownerWhatsApp.sentAt ?? null,
              },
              client
            ),
          ]),
    ]);

    return {
      ownerEmail,
      customerEmail,
      ownerWhatsApp,
    };
  }

  async retryNotifications(
    inquiryId: string,
    client: SupabaseClient<Database>
  ) {
    const inquiry = await this.inquiriesRepo.findById(inquiryId, client);
    if (!inquiry) {
      throw new NotFoundError("Enquiry not found.");
    }
    return this.dispatchNotifications(inquiry, client);
  }
}

export const enquiryService = new EnquiryService();
