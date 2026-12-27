import { NextRequest, NextResponse } from "next/server";
import { enquiryController } from "@/controllers/enquiry.controller";
import { handleApiError, readJsonBody } from "@/lib/utils/api-response";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const inquiry = await enquiryController.getAdminEnquiryById(id);
    if (!inquiry) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return NextResponse.json({ item: inquiry });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await readJsonBody(request);
    const updated = await enquiryController.updateEnquiry(id, body);
    return NextResponse.json({ item: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
