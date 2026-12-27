import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SITE_SETTINGS } from "@/config/site";
import { EnquiryController } from "@/controllers/enquiry.controller";
import { resetRateLimitStore } from "@/lib/utils/rate-limit";
import { inquiryRepository } from "@/repositories/inquiry.repository";
import { settingsRepository } from "@/repositories/settings.repository";
import { authService } from "@/services/auth.service";
import { enquiryService } from "@/services/enquiry.service";

vi.mock("@/config/env", () => ({
  isSupabasePublicConfigured: vi.fn(() => true),
  isSupabaseAdminConfigured: vi.fn(() => true),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: vi.fn(() => ({})),
}));

const validBody = {
  customerName: "Ramesh Patel",
  mobileNumber: "9876543210",
  items: [
    {
      productId: "550e8400-e29b-41d4-a716-446655440000",
      productName: "Barbed Tee",
      quantity: 5,
      unit: "Pieces",
    },
  ],
};

describe("EnquiryController", () => {
  const controller = new EnquiryController();

  beforeEach(() => {
    vi.restoreAllMocks();
    resetRateLimitStore();
    vi.spyOn(authService, "requireAdminApi").mockResolvedValue({
      id: "admin-1",
      email: "owner@example.com",
      role: "admin",
    });
  });

  it("exports every page once, even when a new enquiry shifts the pages", async () => {
    const inquiry = (n: number) => ({
      id: `inq-${n}`,
      referenceNumber: `DE-${n}`,
      createdAt: "2026-12-27T10:00:00Z",
      items: [],
    });
    const pages = [[1, 2], [2, 3], [4]];
    vi.spyOn(inquiryRepository, "findAllInquiries").mockImplementation(
      async ({ page = 1 } = {}) =>
        ({
          items: pages[page - 1].map(inquiry),
          totalPages: pages.length,
        }) as never
    );
    const lines = (await controller.exportEnquiriesCsv()).split("\r\n");
    expect(lines.slice(1).map((line) => line.split(",")[0])).toEqual([
      '"DE-1"',
      '"DE-2"',
      '"DE-3"',
      '"DE-4"',
    ]);
  });

  it("keeps the stored notes when a status update does not mention them", async () => {
    const update = vi
      .spyOn(inquiryRepository, "updateStatusAndNotes")
      .mockResolvedValue({} as never);
    await controller.updateEnquiry("inq-1", { status: "Closed" });
    expect(update.mock.calls[0][1]).toEqual({ status: "Closed" });
    await controller.updateEnquiry("inq-1", { status: "Closed", adminNotes: null });
    expect(update.mock.calls[1][1]).toEqual({
      status: "Closed",
      admin_notes: null,
    });
  });

  it("does not hand out the placeholder WhatsApp number", async () => {
    vi.spyOn(settingsRepository, "getSiteSettings").mockResolvedValue(
      DEFAULT_SITE_SETTINGS
    );
    const submit = vi
      .spyOn(enquiryService, "submitEnquiry")
      .mockResolvedValue({} as never);
    await controller.handlePublicSubmission(validBody, "203.0.113.7");
    expect(submit.mock.calls[0][2]).toBeNull();
  });
});
