import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database";
import type { EnquirySubmissionInput } from "@/lib/validations/enquiry.schema";
import type { InquiryEntity, InquiryItemInsert } from "@/models/inquiry.model";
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

const recentIdempotencyCache = new Map<
  string,
  { outcome: SubmitEnquiryOutcome; expiresAt: number }
>();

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
    // 1. Duplicate submission prevention via idempotencyKey
    if (input.idempotencyKey) {
      const cached = recentIdempotencyCache.get(input.idempotencyKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.outcome;
      }
    }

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

      const matchedVariant = liveProduct.variants.find(
        (v) => v.id === item.variantId || v.label === item.variantLabel
      );

      const effectiveMoq =
        matchedVariant?.moq ?? liveProduct.minimumOrderQuantity ?? null;

      if (effectiveMoq !== null && effectiveMoq > 0 && item.quantity < effectiveMoq) {
        throw new EnquiryValidationError(
          `"${liveProduct.name}" requires a minimum quantity of ${effectiveMoq} ${item.unit}.`
        );
      }

      const variantSnapshot = {
        variantId: matchedVariant?.id ?? item.variantId,
        label: matchedVariant?.label ?? item.variantLabel,
        size: matchedVariant?.size ?? item.variantDetails?.size,
        sku: matchedVariant?.sku ?? liveProduct.sku ?? undefined,
        diameter: matchedVariant?.diameter ?? item.variantDetails?.diameter,
        roll_length:
          matchedVariant?.roll_length ?? item.variantDetails?.roll_length,
        thickness: matchedVariant?.thickness ?? item.variantDetails?.thickness,
        material: matchedVariant?.material ?? item.variantDetails?.material,
        pressure_rating:
          matchedVariant?.pressure_rating ??
          item.variantDetails?.pressure_rating,
        colour:
          matchedVariant?.colour ??
          liveProduct.colour ??
          item.variantDetails?.colour,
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
    const referenceNumber = generateInquiryReferenceNumber();
    const mobileNormalized = normalizeIndianPhone(input.mobileNumber);
    const whatsappNormalized = input.sameAsMobile
      ? mobileNormalized
      : input.whatsappNumber?.trim()
        ? normalizeIndianPhone(input.whatsappNumber)
        : null;

    const savedInquiry = await this.inquiriesRepo.createInquiryWithItems(
      {
        reference_number: referenceNumber,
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

    const finalInquiry =
      (await this.inquiriesRepo.findById(savedInquiry.id, client)) ??
      savedInquiry;

    const outcome: SubmitEnquiryOutcome = {
      inquiry: finalInquiry,
      notifications,
      fallbackWhatsAppUrl,
    };

    if (input.idempotencyKey) {
      recentIdempotencyCache.set(input.idempotencyKey, {
        outcome,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
    }

    return outcome;
  }

  async dispatchNotifications(
    inquiry: InquiryEntity,
    client: SupabaseClient<Database>
  ): Promise<{
    ownerEmail: NotificationDeliveryResult;
    customerEmail: NotificationDeliveryResult;
    ownerWhatsApp: NotificationDeliveryResult;
  }> {
    const [ownerEmailRes, customerEmailRes, ownerWaRes] =
      await Promise.allSettled([
        this.emailSvc.sendOwnerEnquiryNotification(inquiry),
        this.emailSvc.sendCustomerAcknowledgement(inquiry),
        this.whatsappSvc.sendOwnerEnquiryNotification(inquiry),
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
      ...(inquiry.email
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
      throw new EnquiryValidationError("Enquiry not found.");
    }
    return this.dispatchNotifications(inquiry, client);
  }
}

export const enquiryService = new EnquiryService();
