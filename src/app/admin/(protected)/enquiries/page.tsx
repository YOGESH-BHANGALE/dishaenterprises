import { authService } from "@/services/auth.service";
import { enquiryController } from "@/controllers/enquiry.controller";
import type { InquiryStatus } from "@/types/database";
import { AdminEnquiriesClient } from "@/components/admin/AdminEnquiriesClient";

const VALID_STATUSES = new Set<InquiryStatus>([
  "New",
  "Contacted",
  "Quotation Sent",
  "Closed",
]);

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  }>;
}) {
  await authService.requireAdminPage();
  const params = await searchParams;
  const search = params.search?.trim() || "";
  const statusParam = params.status || "all";
  const status = VALID_STATUSES.has(statusParam as InquiryStatus)
    ? (statusParam as InquiryStatus)
    : "all";
  const dateFrom = params.dateFrom || "";
  const dateTo = params.dateTo || "";
  const page = Math.max(1, Number(params.page || "1") || 1);

  const result = await enquiryController.getAdminEnquiries({
    search: search || undefined,
    status,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    page,
    pageSize: 30,
  });

  return (
    <AdminEnquiriesClient
      inquiries={result.items}
      total={result.total}
      page={page}
      totalPages={result.totalPages}
      initialSearch={search}
      initialStatus={status}
      initialDateFrom={dateFrom}
      initialDateTo={dateTo}
    />
  );
}
