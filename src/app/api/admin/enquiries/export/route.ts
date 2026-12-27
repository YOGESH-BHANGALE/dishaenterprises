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

    const csv = await enquiryController.exportEnquiriesCsv({
      search,
      status,
      dateFrom,
      dateTo,
    });

    const filename = `dishaenterprises-enquiries-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    // Excel assumes a legacy code page unless a CSV starts with a byte order mark,
    // which garbles Hindi or Marathi names and the dashes in product labels.
    return new NextResponse(`\uFEFF${csv}`, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
