import { NextRequest, NextResponse } from "next/server";
import { enquiryController } from "@/controllers/enquiry.controller";
import { handleApiError } from "@/lib/utils/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    // A proxy appends the address it saw, so only the last entry can be trusted.
    // Earlier entries come from the client and would let it dodge the rate limit.
    const forwarded = request.headers.get("x-forwarded-for");
    const clientIp =
      forwarded?.split(",").at(-1)?.trim() ||
      request.headers.get("x-real-ip") ||
      "anonymous";

    const outcome = await enquiryController.handlePublicSubmission(
      body,
      clientIp
    );

    return NextResponse.json(
      {
        success: true,
        inquiryId: outcome.inquiry.id,
        referenceNumber: outcome.inquiry.referenceNumber,
        submittedAt: outcome.inquiry.createdAt,
        notifications: {
          ownerEmail: outcome.notifications.ownerEmail.status,
          customerEmail: outcome.notifications.customerEmail.status,
          ownerWhatsApp: outcome.notifications.ownerWhatsApp.status,
        },
        fallbackWhatsAppUrl: outcome.fallbackWhatsAppUrl,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
