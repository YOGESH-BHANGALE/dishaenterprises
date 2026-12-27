import { NextRequest, NextResponse } from "next/server";
import { enquiryController } from "@/controllers/enquiry.controller";
import { handleApiError } from "@/lib/utils/api-response";
import type { InquiryStatus } from "@/types/database";

const VALID_STATUSES = new Set<InquiryStatus>([
  "New",
  "Contacted",
  "Quotation Sent",
  "Closed",
]);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const statusParam = searchParams.get("status") ?? "all";
    const status = VALID_STATUSES.has(statusParam as InquiryStatus)
      ? (statusParam as InquiryStatus)
      : "all";
    const dateFrom = searchParams.get("dateFrom") ?? undefined;
    const dateTo = searchParams.get("dateTo") ?? undefined;
    const page = Number(searchParams.get("page") || "1");
    const pageSize = Number(searchParams.get("pageSize") || "25");

    const result = await enquiryController.getAdminEnquiries({
      search,
      status,
      dateFrom,
      dateTo,
      page: Number.isFinite(page) ? page : 1,
      pageSize: Number.isFinite(pageSize) ? pageSize : 25,
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
