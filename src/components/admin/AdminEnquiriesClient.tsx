"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, Search, ExternalLink } from "lucide-react";
import type { InquiryEntity } from "@/models/inquiry.model";
import { INQUIRY_STATUSES } from "@/lib/constants/irrigation";
import { formatDateTimeIN } from "@/lib/utils/format";
import {
  InquiryStatusBadge,
  NotificationStatusBadge,
} from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AdminEnquiriesClient({
  inquiries,
  total,
  page,
  totalPages,
  initialSearch,
  initialStatus,
  initialDateFrom,
  initialDateTo,
}: {
  inquiries: InquiryEntity[];
  total: number;
  page: number;
  totalPages: number;
  initialSearch: string;
  initialStatus: string;
  initialDateFrom: string;
  initialDateTo: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState(initialStatus);
  const [dateFrom, setDateFrom] = useState(initialDateFrom);
  const [dateTo, setDateTo] = useState(initialDateTo);

  // State survives a change of search params, so follow the URL when it changes.
  const urlFilters = JSON.stringify([
    initialSearch,
    initialStatus,
    initialDateFrom,
    initialDateTo,
  ]);
  const [appliedFilters, setAppliedFilters] = useState(urlFilters);
  if (urlFilters !== appliedFilters) {
    setAppliedFilters(urlFilters);
    setSearch(initialSearch);
    setStatus(initialStatus);
    setDateFrom(initialDateFrom);
    setDateTo(initialDateTo);
  }

  const applyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (status && status !== "all") params.set("status", status);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    const qs = params.toString();
    router.push(qs ? `/admin/enquiries?${qs}` : "/admin/enquiries");
  };

  const pageHref = (target: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (target > 1) params.set("page", String(target));
    else params.delete("page");
    const qs = params.toString();
    return qs ? `/admin/enquiries?${qs}` : "/admin/enquiries";
  };

  const exportUrl = (() => {
    const params = new URLSearchParams(searchParams.toString());
    const qs = params.toString();
    return qs
      ? `/api/admin/enquiries/export?${qs}`
      : "/api/admin/enquiries/export";
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#173F2B] sm:text-3xl">
            Enquiry Management
          </h1>
          <p className="mt-1 text-sm text-[#5b675d]">
            Review multi-product requirements, update lead statuses, track
            notifications, and export enquiries.
          </p>
        </div>
        <Button variant="outline" asChild>
          <a href={exportUrl}>
            <Download className="h-4 w-4" />
            Export CSV
          </a>
        </Button>
      </div>

      <form
        onSubmit={applyFilters}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#dce5d7] bg-white p-4 sm:grid-cols-2 lg:grid-cols-12"
      >
        <div className="relative lg:col-span-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c897d]" />
          <Input
            aria-label="Search enquiries"
            placeholder="Search customer name, mobile, or ref ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="lg:col-span-3">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger aria-label="Filter by status">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {INQUIRY_STATUSES.map((st) => (
                <SelectItem key={st} value={st}>
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="lg:col-span-2">
          <Input
            type="date"
            aria-label="Date from"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>

        <div className="lg:col-span-2">
          <Input
            type="date"
            aria-label="Date to"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>

        <div className="lg:col-span-1 flex gap-2">
          <Button type="submit" className="w-full">
            Filter
          </Button>
        </div>
      </form>

      <div className="text-xs font-semibold text-[#5b675d]">
        Showing {inquiries.length} of {total} enquir
        {total === 1 ? "y" : "ies"}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#dce5d7] bg-white">
        {inquiries.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5b675d]">
            No enquiries matched your filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[#dce5d7] bg-[#F8FAF5] text-xs uppercase tracking-wider text-[#5b675d]">
                <tr>
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Location</th>
                  <th className="px-5 py-3.5">Items</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Notifications</th>
                  <th className="px-5 py-3.5">Submitted</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf3e8]">
                {inquiries.map((inq) => {
                  const latestEmail = inq.notificationLogs.find(
                    (l) => l.channel === "email_owner"
                  );
                  const latestWa = inq.notificationLogs.find(
                    (l) => l.channel === "whatsapp_owner"
                  );

                  return (
                    <tr key={inq.id} className="hover:bg-[#F8FAF5]/50">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#173F2B]">
                        {inq.referenceNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-[#202820]">
                          {inq.customerName}
                        </div>
                        <div className="text-xs text-[#5b675d]">
                          {inq.mobileNumber}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5b675d]">
                        {[inq.village, inq.district, inq.state]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-[#173F2B]">
                        {inq.items.length} product
                        {inq.items.length === 1 ? "" : "s"}
                      </td>
                      <td className="px-5 py-3.5">
                        <InquiryStatusBadge status={inq.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {latestEmail && (
                            <span title="Owner Email">
                              <NotificationStatusBadge
                                status={latestEmail.status}
                              />
                            </span>
                          )}
                          {latestWa && (
                            <span title="WhatsApp Cloud API">
                              <NotificationStatusBadge
                                status={latestWa.status}
                              />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5b675d]">
                        {formatDateTimeIN(inq.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/admin/enquiries/${inq.id}`}>
                            View
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Enquiry pages"
          className="flex items-center justify-between gap-3 text-xs font-semibold text-[#5b675d]"
        >
          {page > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={pageHref(page - 1)}>Previous</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          <span>
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={pageHref(page + 1)}>Next</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
