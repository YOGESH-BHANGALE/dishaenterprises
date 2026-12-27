import { describe, expect, it } from "vitest";
import { enquirySubmissionSchema } from "@/lib/validations/enquiry.schema";

const validBase = {
  customerName: "Ramesh Patel",
  mobileNumber: "9876543210",
  sameAsMobile: true,
  whatsappNumber: "",
  email: "ramesh@example.com",
  village: "Kalol",
  district: "Gandhinagar",
  state: "Gujarat",
  pincode: "382721",
  deliveryAddress: "Near GIDC Gate 2",
  message: "Need dispatch quote",
  website: "",
  items: [
    {
      productId: "550e8400-e29b-41d4-a716-446655440000",
      productName: "Barbed Tee Connector",
      variantId: "tee-16mm",
      variantLabel: "16 mm",
      quantity: 200,
      unit: "Pieces",
      moq: 100,
    },
  ],
};

describe("Enquiry validation schema", () => {
  it("accepts a valid multi-product Indian farmer/dealer enquiry", () => {
    const res = enquirySubmissionSchema.safeParse(validBase);
    expect(res.success).toBe(true);
  });

  it("rejects invalid Indian mobile numbers and accepts +91 prefixed numbers", () => {
    const bad = enquirySubmissionSchema.safeParse({
      ...validBase,
      mobileNumber: "1234567890",
    });
    expect(bad.success).toBe(false);

    const prefixed = enquirySubmissionSchema.safeParse({
      ...validBase,
      mobileNumber: "+91 98765 43210",
    });
    expect(prefixed.success).toBe(true);
  });

  it("rejects invalid 6-digit Indian PIN codes", () => {
    const badPin = enquirySubmissionSchema.safeParse({
      ...validBase,
      pincode: "01234",
    });
    expect(badPin.success).toBe(false);
  });

  it("rejects quantities below product MOQ", () => {
    const belowMoq = enquirySubmissionSchema.safeParse({
      ...validBase,
      items: [
        {
          ...validBase.items[0],
          quantity: 50,
          moq: 100,
        },
      ],
    });
    expect(belowMoq.success).toBe(false);
  });

  it("rejects product ids that are not UUIDs and oversized submissions", () => {
    const [item] = validBase.items;
    const withItems = (items: unknown[]) =>
      enquirySubmissionSchema.safeParse({ ...validBase, items }).success;
    expect(withItems([{ ...item, productId: "abc" }])).toBe(false);
    expect(withItems([{ ...item, unit: "x".repeat(101) }])).toBe(false);
    expect(withItems(Array(100).fill(item))).toBe(true);
    expect(withItems(Array(101).fill(item))).toBe(false);
  });

  it("rejects empty items list and honeypot spam submissions", () => {
    const emptyItems = enquirySubmissionSchema.safeParse({
      ...validBase,
      items: [],
    });
    expect(emptyItems.success).toBe(false);

    const spam = enquirySubmissionSchema.safeParse({
      ...validBase,
      website: "https://spam.example.com",
    });
    expect(spam.success).toBe(false);
  });
});
