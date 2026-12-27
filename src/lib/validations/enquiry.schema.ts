import { z } from "zod";

export const INDIAN_MOBILE_REGEX = /^(?:91|0)?[6-9]\d{9}$/;
export const INDIAN_PINCODE_REGEX = /^[1-9]\d{5}$/;

export function isValidIndianPhone(value: string): boolean {
  const digits = value.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  return INDIAN_MOBILE_REGEX.test(digits);
}

export const enquiryItemInputSchema = z
  .object({
    productId: z.guid("Product identifier is not valid"),
    productSlug: z.string().max(200).optional(),
    productName: z.string().min(1, "Product name is required").max(200),
    variantId: z.string().max(200).optional().default("default"),
    variantLabel: z.string().max(200).optional().default("Standard"),
    variantDetails: z
      .object({
        variantId: z.string().max(200).optional(),
        label: z.string().max(200).optional(),
        size: z.string().max(200).optional(),
        sku: z.string().max(200).optional(),
        diameter: z.string().max(200).optional(),
        roll_length: z.string().max(200).optional(),
        thickness: z.string().max(200).optional(),
        material: z.string().max(200).optional(),
        pressure_rating: z.string().max(200).optional(),
        colour: z.string().max(200).optional(),
      })
      .optional(),
    quantity: z.coerce
      .number()
      .positive("Quantity must be greater than zero")
      .max(1_000_000, "Quantity exceeds maximum allowed value"),
    unit: z.string().trim().min(1, "Please select a unit").max(100),
    moq: z.number().nullable().optional(),
    itemNote: z.string().max(400, "Item note must be under 400 characters").optional(),
  })
  .superRefine((item, ctx) => {
    if (
      typeof item.moq === "number" &&
      item.moq > 0 &&
      item.quantity < item.moq
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["quantity"],
        message: `Minimum order quantity is ${item.moq} ${item.unit}`,
      });
    }
  });

export const enquirySubmissionSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .min(2, "Please enter your full name (at least 2 characters)")
      .max(120, "Name cannot exceed 120 characters"),
    mobileNumber: z
      .string()
      .trim()
      .refine(
        isValidIndianPhone,
        "Enter a valid 10-digit Indian mobile number (starting with 6–9)"
      ),
    sameAsMobile: z.boolean().default(true),
    whatsappNumber: z.string().trim().optional().or(z.literal("")),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .max(254, "Email address is too long")
      .optional()
      .or(z.literal("")),
    village: z.string().trim().max(120, "Max 120 characters").optional().or(z.literal("")),
    district: z.string().trim().max(120, "Max 120 characters").optional().or(z.literal("")),
    state: z.string().trim().max(100, "Max 100 characters").optional().or(z.literal("")),
    pincode: z
      .string()
      .trim()
      .refine(
        (val) => !val || INDIAN_PINCODE_REGEX.test(val),
        "Enter a valid 6-digit Indian PIN code"
      )
      .optional()
      .or(z.literal("")),
    deliveryAddress: z
      .string()
      .trim()
      .max(500, "Delivery address cannot exceed 500 characters")
      .optional()
      .or(z.literal("")),
    message: z
      .string()
      .trim()
      .max(1500, "Message cannot exceed 1500 characters")
      .optional()
      .or(z.literal("")),
    items: z
      .array(enquiryItemInputSchema)
      .min(1, "Please add at least one product to your requirement list")
      .max(100, "One enquiry can hold up to 100 products. Please split larger lists."),
    // Honeypot anti-spam field — legitimate users never fill this
    website: z.string().max(0, "Spam detection triggered").optional().or(z.literal("")),
    turnstileToken: z.string().max(2048).optional(),
    idempotencyKey: z.string().max(80).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.sameAsMobile && data.whatsappNumber) {
      if (!isValidIndianPhone(data.whatsappNumber)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["whatsappNumber"],
          message: "Enter a valid 10-digit Indian WhatsApp number",
        });
      }
    }
  });

export type EnquirySubmissionInput = z.infer<typeof enquirySubmissionSchema>;
export type EnquiryItemInput = z.infer<typeof enquiryItemInputSchema>;
