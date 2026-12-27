import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EnquirySubmissionInput } from "@/lib/validations/enquiry.schema";
import type { InquiryEntity } from "@/models/inquiry.model";
import type { InquiryRepository } from "@/repositories/inquiry.repository";
import type { ProductRepository } from "@/repositories/product.repository";
import type { EmailService } from "@/services/email.service";
import type { WhatsAppService } from "@/services/whatsapp.service";
import {
  EnquiryService,
  EnquiryValidationError,
} from "@/services/enquiry.service";

const client = {} as never;

const product = {
  id: "prod-1",
  name: "Barbed Tee",
  sku: null,
  colour: "Black",
  minimumOrderQuantity: null,
  availableUnits: ["Pieces", "Boxes"],
  specifications: [],
  category: { id: "cat-1", name: "Connectors", slug: "connectors" },
  variants: [
    { id: "tee-a", label: "16 mm", thickness: "1 mm", is_active: true },
    { id: "tee-b", label: "16 mm", thickness: "2 mm", is_active: true },
    { id: "tee-old", label: "12 mm", is_active: false },
  ],
};

function submission(
  overrides: Partial<EnquirySubmissionInput> = {},
  itemOverrides: Partial<EnquirySubmissionInput["items"][number]> = {}
): EnquirySubmissionInput {
  return {
    customerName: "Mahesh",
    mobileNumber: "9876543210",
    sameAsMobile: true,
    items: [
      {
        productId: "prod-1",
        productName: "Barbed Tee",
        variantId: "tee-a",
        variantLabel: "16 mm",
        quantity: 10,
        unit: "Pieces",
        ...itemOverrides,
      },
    ],
    ...overrides,
  };
}

function savedInquiry(overrides: Partial<InquiryEntity> = {}): InquiryEntity {
  return {
    id: "inq-1",
    referenceNumber: "DE-20261227-AB12",
    customerName: "Mahesh",
    mobileNumber: "+919876543210",
    email: "mahesh@example.com",
    items: [],
    notificationLogs: [],
    createdAt: "2026-12-27T10:00:00Z",
    ...overrides,
  } as unknown as InquiryEntity;
}

function setup() {
  let saved = 0;
  const inquiries = {
    createInquiryWithItems: vi.fn(async () => {
      saved += 1;
      return savedInquiry({ id: `inq-${saved}` });
    }),
    findById: vi.fn(async (): Promise<InquiryEntity | null> => null),
    insertNotificationLog: vi.fn(async () => undefined),
  };
  const products = { findByIds: vi.fn(async () => [product]) };
  const sent = async () => ({ status: "sent" as const });
  const email = {
    sendOwnerEnquiryNotification: vi.fn(sent),
    sendCustomerAcknowledgement: vi.fn(sent),
  };
  const whatsapp = { sendOwnerEnquiryNotification: vi.fn(sent) };
  const service = new EnquiryService(
    inquiries as unknown as InquiryRepository,
    products as unknown as ProductRepository,
    email as unknown as EmailService,
    whatsapp as unknown as WhatsAppService
  );
  return { service, inquiries, email, whatsapp };
}

describe("Enquiry submission rules", () => {
  beforeEach(() => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("saves a different enquiry sent with a key that was already used", async () => {
    const { service, inquiries } = setup();
    const idempotencyKey = "key-reused-by-form";
    const first = await service.submitEnquiry(submission({ idempotencyKey }), client);
    const second = await service.submitEnquiry(
      submission({ idempotencyKey }, { quantity: 99 }),
      client
    );
    expect(inquiries.createInquiryWithItems).toHaveBeenCalledTimes(2);
    expect(second.inquiry.id).not.toBe(first.inquiry.id);
  });

  it("saves once when the same enquiry is sent twice at the same time", async () => {
    const { service, inquiries } = setup();
    const input = submission({ idempotencyKey: "key-double-click" });
    const [a, b] = await Promise.all([
      service.submitEnquiry(input, client),
      service.submitEnquiry(input, client),
    ]);
    expect(inquiries.createInquiryWithItems).toHaveBeenCalledTimes(1);
    expect(b.inquiry.id).toBe(a.inquiry.id);
  });

  it("lets the customer try again with the same key after a failed save", async () => {
    const { service, inquiries } = setup();
    inquiries.createInquiryWithItems.mockRejectedValueOnce(new Error("db down"));
    const input = submission({ idempotencyKey: "key-after-failure" });
    await expect(service.submitEnquiry(input, client)).rejects.toThrow("db down");
    await expect(service.submitEnquiry(input, client)).resolves.toBeDefined();
  });

  it("stores the catalogue's details, not the ones in the request", async () => {
    const { service, inquiries } = setup();
    await service.submitEnquiry(
      submission(
        {},
        {
          variantId: "tee-b",
          variantDetails: { thickness: "9 mm", diameter: "visit evil.example" },
        }
      ),
      client
    );
    const [, items] = inquiries.createInquiryWithItems.mock
      .calls[0] as unknown as [unknown, Array<Record<string, unknown>>];
    // tee-a has the same label and comes first, so the id has to win.
    expect(items[0].variant_snapshot).toMatchObject({
      variantId: "tee-b",
      thickness: "2 mm",
    });
    expect(JSON.stringify(items)).not.toContain("evil.example");
  });

  it.each([
    ["an unknown size", { variantId: "x", variantLabel: "Free prize" }],
    ["a deactivated size", { variantId: "tee-old", variantLabel: "12 mm" }],
    ["a unit that is not offered", { unit: "Free prize" }],
  ])("rejects %s", async (_name, item) => {
    const { service, inquiries } = setup();
    await expect(
      service.submitEnquiry(submission({}, item), client)
    ).rejects.toBeInstanceOf(EnquiryValidationError);
    expect(inquiries.createInquiryWithItems).not.toHaveBeenCalled();
  });

  it("picks another reference number when one is already taken", async () => {
    const { service, inquiries } = setup();
    inquiries.createInquiryWithItems.mockRejectedValueOnce(
      new Error(
        'duplicate key value violates unique constraint "inquiries_reference_number_key"'
      )
    );
    await expect(service.submitEnquiry(submission(), client)).resolves.toBeDefined();
    expect(inquiries.createInquiryWithItems).toHaveBeenCalledTimes(2);
  });

  it("reports success when the saved enquiry cannot be reloaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { service, inquiries } = setup();
    inquiries.findById.mockRejectedValueOnce(new Error("connection lost"));
    const outcome = await service.submitEnquiry(submission(), client);
    expect(outcome.inquiry.id).toBe("inq-1");
  });

  it("logs a failure instead of waiting for a provider that never answers", async () => {
    vi.useFakeTimers();
    const { service, inquiries, whatsapp } = setup();
    whatsapp.sendOwnerEnquiryNotification.mockReturnValueOnce(
      new Promise(() => undefined)
    );
    const pending = service.submitEnquiry(submission(), client);
    await vi.advanceTimersByTimeAsync(10_000);
    const outcome = await pending;
    expect(outcome.notifications.ownerWhatsApp.status).toBe("failed");
    expect(inquiries.insertNotificationLog).toHaveBeenCalledWith(
      expect.objectContaining({ channel: "whatsapp_owner", status: "failed" }),
      client
    );
  });

  it("retries only the channels that were not delivered", async () => {
    const { service, inquiries, email, whatsapp } = setup();
    inquiries.findById.mockResolvedValueOnce(
      savedInquiry({
        notificationLogs: [
          { channel: "email_owner", status: "failed", sentAt: null },
          {
            channel: "email_customer",
            status: "sent",
            sentAt: "2026-12-27T10:00:01Z",
          },
          { channel: "whatsapp_owner", status: "skipped", sentAt: null },
        ] as InquiryEntity["notificationLogs"],
      })
    );
    const result = await service.retryNotifications("inq-1", client);
    expect(email.sendCustomerAcknowledgement).not.toHaveBeenCalled();
    expect(email.sendOwnerEnquiryNotification).toHaveBeenCalledTimes(1);
    expect(whatsapp.sendOwnerEnquiryNotification).toHaveBeenCalledTimes(1);
    expect(inquiries.insertNotificationLog).toHaveBeenCalledTimes(2);
    expect(result.customerEmail).toEqual({
      status: "sent",
      sentAt: "2026-12-27T10:00:01Z",
    });
  });
});
