import { NextRequest, NextResponse } from "next/server";
import { enquiryController } from "@/controllers/enquiry.controller";
import { handleApiError } from "@/lib/utils/api-response";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await enquiryController.retryNotifications(id);
    return NextResponse.json({ notifications: result });
  } catch (error) {
    return handleApiError(error);
  }
}
