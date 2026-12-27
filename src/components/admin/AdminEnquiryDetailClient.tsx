"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import type { InquiryEntity } from "@/models/inquiry.model";
import type { InquiryStatus } from "@/types/database";
import { INQUIRY_STATUSES } from "@/lib/constants/irrigation";
import { formatDateTimeIN } from "@/lib/utils/format";
import {
  describeRetryOutcome,
  NETWORK_ERROR_MESSAGE,
  type RetryNotificationsResult,
} from "@/components/admin/admin-form-utils";
import {
  InquiryStatusBadge,
  NotificationStatusBadge,
} from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AdminEnquiryDetailClient({
  initialInquiry,
  waUrl,
}: {
  initialInquiry: InquiryEntity;
  waUrl: string;
}) {
  const router = useRouter();
  const [inquiry, setInquiry] = useState<InquiryEntity>(initialInquiry);
  const [status, setStatus] = useState<InquiryStatus>(initialInquiry.status);
  const [adminNotes, setAdminNotes] = useState(initialInquiry.adminNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // The page stays mounted between visits. Take newer data from the server, but
  // keep a status or note that has been changed here and not saved yet.
  const [syncedInquiry, setSyncedInquiry] = useState(initialInquiry);
  if (syncedInquiry !== initialInquiry) {
    setSyncedInquiry(initialInquiry);
    setInquiry(initialInquiry);
    if (status === inquiry.status) setStatus(initialInquiry.status);
    if (adminNotes.trim() === (inquiry.adminNotes ?? "").trim()) {
      setAdminNotes(initialInquiry.adminNotes ?? "");
    }
  }

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${inquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          adminNotes: adminNotes.trim() || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        item?: InquiryEntity;
        error?: string;
      };
      if (!res.ok || !data.item) {
        toast.error(data.error || "Failed to update enquiry");
        return;
      }
      setInquiry(data.item);
      toast.success("Enquiry status & notes updated");
      router.refresh();
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
    } finally {
      setSaving(false);
    }
  };

  const handleRetryNotifications = async () => {
    setRetrying(true);
    try {
      const res = await fetch(
        `/api/admin/enquiries/${inquiry.id}/retry-notifications`,
        { method: "POST" }
      );
      const data = (await res.json().catch(() => ({}))) as {
        notifications?: RetryNotificationsResult;
        error?: string;
      };
      if (!res.ok) {
        toast.error(data.error || "Failed to retry notifications");
        return;
      }
      const outcome = describeRetryOutcome(data.notifications ?? {});
      toast[outcome.tone](outcome.message);
      const reloadRes = await fetch(`/api/admin/enquiries/${inquiry.id}`);
      const reloadData = (await reloadRes.json().catch(() => ({}))) as {
        item?: InquiryEntity;
      };
      if (reloadData.item) {
        setInquiry(reloadData.item);
      }
      router.refresh();
    } catch {
      toast.error(NETWORK_ERROR_MESSAGE);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/enquiries"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E7D50] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Enquiries
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-extrabold text-[#173F2B]">
              {inquiry.referenceNumber}
            </h1>
            <InquiryStatusBadge status={inquiry.status} />
          </div>
          <p className="text-xs text-[#5b675d]">
            Submitted on {formatDateTimeIN(inquiry.createdAt)}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" asChild>
              <a href={waUrl} target="_blank" rel="noopener noreferrer">
                <MessageSquare className="h-4 w-4" />
                WhatsApp Customer
              </a>
            </Button>
            {inquiry.email && (
              <Button variant="outline" asChild>
                <a
                  href={`mailto:${inquiry.email}?subject=${encodeURIComponent(
                    `Quotation Regarding DishaEnterprises Enquiry ${inquiry.referenceNumber}`
                  )}`}
                >
                  <Mail className="h-4 w-4" />
                  Email Customer
                </a>
              </Button>
            )}
            <Button variant="outline" asChild>
              <a href={`tel:${inquiry.mobileNumber}`}>
                <Phone className="h-4 w-4" />
                Call Customer
              </a>
            </Button>
          </div>
          <p className="text-xs text-[#5b675d]">
            WhatsApp opens with a prefilled message. You must press Send in
            WhatsApp to deliver it.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader className="border-b border-[#edf3e8]">
              <CardTitle>Customer &amp; Delivery Location</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 text-sm">
              <div>
                <div className="text-xs font-semibold text-[#5b675d]">
                  Full Name
                </div>
                <div className="mt-0.5 font-bold text-[#173F2B]">
                  {inquiry.customerName}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-[#5b675d]">
                  Mobile Number
                </div>
                <div className="mt-0.5 font-semibold text-[#202820]">
                  {inquiry.mobileNumber}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-[#5b675d]">
                  WhatsApp Number
                </div>
                <div className="mt-0.5 text-[#202820]">
                  {inquiry.whatsappNumber || "—"}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-[#5b675d]">
                  Email Address
                </div>
                <div className="mt-0.5 text-[#202820]">
                  {inquiry.email || "—"}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-[#5b675d]">
                  Village / Town &amp; District
                </div>
                <div className="mt-0.5 text-[#202820]">
                  {[inquiry.village, inquiry.district]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-[#5b675d]">
                  State &amp; PIN Code
                </div>
                <div className="mt-0.5 text-[#202820]">
                  {[inquiry.state, inquiry.pincode].filter(Boolean).join(" — ") ||
                    "—"}
                </div>
              </div>
              {inquiry.deliveryAddress && (
                <div className="sm:col-span-2">
                  <div className="text-xs font-semibold text-[#5b675d]">
                    Delivery Address
                  </div>
                  <div className="mt-0.5 text-[#202820]">
                    {inquiry.deliveryAddress}
                  </div>
                </div>
              )}
              {inquiry.message && (
                <div className="sm:col-span-2 rounded-xl border border-[#dce5d7] bg-[#F8FAF5] p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#2E7D50]">
                    Customer Message
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-[#202820]">
                    {inquiry.message}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[#edf3e8]">
              <CardTitle>
                Selected Component Snapshots ({inquiry.items.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="border-b border-[#dce5d7] bg-[#F8FAF5] text-xs uppercase tracking-wider text-[#5b675d]">
                    <tr>
                      <th className="px-5 py-3">Product</th>
                      <th className="px-5 py-3">Variant / Size</th>
                      <th className="px-5 py-3">Quantity</th>
                      <th className="px-5 py-3">Item Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf3e8]">
                    {inquiry.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-[#173F2B]">
                            {item.productNameSnapshot}
                          </div>
                          {item.variantSnapshot?.sku && (
                            <div className="font-mono text-xs text-[#5b675d]">
                              SKU: {item.variantSnapshot.sku}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          <div className="font-semibold text-[#202820]">
                            {item.variantSnapshot?.label ||
                              item.variantSnapshot?.size ||
                              "Standard"}
                          </div>
                          {(item.variantSnapshot?.diameter ||
                            item.variantSnapshot?.roll_length ||
                            item.variantSnapshot?.thickness) && (
                            <div className="text-[#5b675d]">
                              {[
                                item.variantSnapshot.diameter,
                                item.variantSnapshot.roll_length,
                                item.variantSnapshot.thickness,
                              ]
                                .filter(Boolean)
                                .join(" • ")}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-[#173F2B]">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#5b675d]">
                          {item.specificationsSnapshot?.itemNote || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-[#edf3e8]">
              <CardTitle>Notification Delivery Logs</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={retrying}
                onClick={handleRetryNotifications}
              >
                {retrying ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Retry Notifications
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {inquiry.notificationLogs.length === 0 ? (
                <div className="p-6 text-sm text-[#5b675d]">
                  No notification dispatch attempts recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-[#edf3e8]">
                  {inquiry.notificationLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-bold uppercase tracking-wider text-[#173F2B]">
                          {log.channel.replace("_", " ")}
                        </div>
                        {log.errorMessage && (
                          <div className="text-[#5b675d]">
                            {log.errorMessage}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[#5b675d]">
                          {formatDateTimeIN(log.sentAt || log.createdAt)}
                        </span>
                        <NotificationStatusBadge status={log.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card className="sticky top-6">
            <CardHeader className="border-b border-[#edf3e8]">
              <CardTitle>Status &amp; Internal Notes</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSaveStatus} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Enquiry Status</Label>
                  <Select
                    value={status}
                    onValueChange={(v) => setStatus(v as InquiryStatus)}
                  >
                    <SelectTrigger aria-label="Enquiry Status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INQUIRY_STATUSES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {st}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="admin-notes">Admin Follow-up Notes</Label>
                  <Textarea
                    id="admin-notes"
                    rows={6}
                    placeholder="Record quoted prices, transport dispatch notes, follow-up dates..."
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                  />
                </div>

                <Button type="submit" disabled={saving} className="w-full">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Update
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
