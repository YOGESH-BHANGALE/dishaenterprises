import { NextRequest, NextResponse } from "next/server";
import { adminController } from "@/controllers/admin.controller";
import { handleApiError, readJsonBody } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const settings = await adminController.getAdminSiteSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await readJsonBody(request);
    const settings = await adminController.updateSiteSettings(body);
    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}
