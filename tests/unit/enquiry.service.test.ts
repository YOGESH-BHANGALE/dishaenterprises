import { describe, expect, it, vi } from "vitest";
import { InquiryRepository } from "@/repositories/inquiry.repository";
import { ProductRepository } from "@/repositories/product.repository";
import { EmailService } from "@/services/email.service";
import { WhatsAppService } from "@/services/whatsapp.service";
import {
  EnquiryService,
  EnquiryValidationError,
} from "@/services/enquiry.service";
import { createMockSupabaseClient } from "../helpers/supabaseMock";

describe("EnquiryService submission & notification failure resilience", () => {
  it("persists enquiry + item snapshots BEFORE notifications and retains record if email & WhatsApp both fail", async () => {
    const insertedLogs: Array<Record<string, unknown>> = [];
    let savedInquiryRow: Record<string, unknown> | null = null;
    let savedItemsRows: Array<Record<string, unknown>> = [];

    const client = createMockSupabaseClient({
      products: () => ({
        data: [
          {
            id: "prod-ghadi",
            category_id: "cat-ghadi",
            name: "Black Ghadi Pipe",
            slug: "black-ghadi-pipe-lay-flat",
            sku: "DE-GHADI-BLK",
            short_description: "Black lay-flat pipe",
            description: null,
            brand: "DishaEnterprises",
            images: [],
            specifications: [{ label: "Colour", value: "Black Only" }],
            variants: [
              {
                id: "ghadi-2in",
                label: "2 Inch (63 mm) — Black",
                diameter: "63 mm",
                roll_length: "100 m",
                moq: 5,
                is_active: true,
              },
            ],
            available_units: ["Rolls"],
            minimum_order_quantity: 5,
            colour: "Black",
            is_featured: true,
            is_active: true,
            sort_order: 1,
            seo_title: null,
            seo_description: null,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
            categories: {
              id: "cat-ghadi",
              name: "Black Ghadi Pipe",
              slug: "black-ghadi-pipe",
            },
          },
        ],
        error: null,
      }),
      inquiries: ({ action, payload }) => {
        if (action === "insert") {
          const p = payload as Record<string, unknown>;
          savedInquiryRow = {
            id: "inq-123",
            ...p,
            status: "New",
            admin_notes: null,
            created_at: "2026-12-03T10:00:00Z",
            updated_at: "2026-12-03T10:00:00Z",
          };
          return { data: savedInquiryRow, error: null };
        }
        return { data: savedInquiryRow, error: null };
      },
      inquiry_items: ({ action, payload }) => {
        if (action === "insert") {
          savedItemsRows = (payload as Array<Record<string, unknown>>).map(
            (item, i) => ({
              id: `item-${i}`,
              ...item,
              created_at: "2026-12-03T10:00:00Z",
            })
          );
          return { data: savedItemsRows, error: null };
        }
        return { data: savedItemsRows, error: null };
      },
      notification_logs: ({ action, payload }) => {
        if (action === "insert") {
          const row = {
            id: `log-${insertedLogs.length + 1}`,
            ...(payload as Record<string, unknown>),
            created_at: "2026-12-03T10:00:01Z",
          };
          insertedLogs.push(row);
          return { data: row, error: null };
        }
        return { data: insertedLogs, error: null };
      },
    });

    const failingEmailSvc = new EmailService();
    vi.spyOn(
      failingEmailSvc,
      "sendOwnerEnquiryNotification"
    ).mockRejectedValueOnce(new Error("Resend API timeout"));
    vi.spyOn(
      failingEmailSvc,
      "sendCustomerAcknowledgement"
    ).mockResolvedValueOnce({
      status: "failed",
      errorMessage: "SMTP bounce",
    });

    const failingWaSvc = new WhatsAppService();
    vi.spyOn(failingWaSvc, "sendOwnerEnquiryNotification").mockResolvedValueOnce({
      status: "failed",
      errorMessage: "Meta token expired",
    });

    const service = new EnquiryService(
      new InquiryRepository(),
      new ProductRepository(),
      failingEmailSvc,
      failingWaSvc
    );

    const outcome = await service.submitEnquiry(
      {
        customerName: "Mahesh Kulkarni",
        mobileNumber: "9876543210",
        sameAsMobile: true,
        email: "mahesh@example.com",
        village: "Baramati",
        district: "Pune",
        state: "Maharashtra",
        pincode: "413102",
        items: [
          {
            productId: "prod-ghadi",
            productName: "Black Ghadi Pipe",
            variantId: "ghadi-2in",
            variantLabel: "2 Inch (63 mm) — Black",
            quantity: 10,
            unit: "Rolls",
            moq: 5,
            itemNote: "100m roll length preferred",
          },
        ],
      },
      client,
      "+91 98000 00000"
    );

    expect(outcome.inquiry.id).toBe("inq-123");
    expect(outcome.inquiry.referenceNumber).toMatch(/^DE-\d{8}-[A-Z0-9]{4}$/);
    expect(outcome.inquiry.items[0].productNameSnapshot).toBe(
      "Black Ghadi Pipe"
    );
    expect(outcome.notifications.ownerEmail.status).toBe("failed");
    expect(outcome.notifications.ownerWhatsApp.status).toBe("failed");
    expect(insertedLogs).toHaveLength(3);
    expect(outcome.fallbackWhatsAppUrl).toContain("https://wa.me/919800000000");
  });

  it("enforces server-side MOQ from live product record even if tampered in request", async () => {
    const client = createMockSupabaseClient({
      products: () => ({
        data: [
          {
            id: "prod-grommet",
            category_id: "cat-1",
            name: "Top-Hat Rubber Grommet",
            slug: "top-hat-rubber-grommet",
            sku: "DE-GRM",
            short_description: null,
            description: null,
            brand: "DishaEnterprises",
            images: [],
            specifications: [],
            variants: [],
            available_units: ["Pieces"],
            minimum_order_quantity: 200,
            colour: "Black",
            is_featured: false,
            is_active: true,
            sort_order: 1,
            seo_title: null,
            seo_description: null,
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
          },
        ],
        error: null,
      }),
    });

    const service = new EnquiryService();
    await expect(
      service.submitEnquiry(
        {
          customerName: "Suresh",
          mobileNumber: "9876543210",
          sameAsMobile: true,
          items: [
            {
              productId: "prod-grommet",
              productName: "Top-Hat Rubber Grommet",
              variantId: "default",
              variantLabel: "Standard",
              quantity: 10,
              unit: "Pieces",
            },
          ],
        },
        client
      )
    ).rejects.toThrow(EnquiryValidationError);
  });
});
