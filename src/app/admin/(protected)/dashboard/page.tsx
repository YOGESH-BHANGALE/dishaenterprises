import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FolderTree,
  Package,
  PhoneCall,
  Send,
  Sparkles,
} from "lucide-react";
import { adminController } from "@/controllers/admin.controller";
import { formatDateTimeIN } from "@/lib/utils/format";
import { InquiryStatusBadge } from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminDashboardPage() {
  const { stats, recentEnquiries } =
    await adminController.getDashboardOverview();

  const metricCards = [
    {
      label: "Total Products",
      value: stats.totalProducts,
      sub: `${stats.activeProducts} active in public catalogue`,
      icon: Package,
      href: "/admin/products",
    },
    {
      label: "Categories",
      value: stats.totalCategories,
      sub: "Managed dynamically from admin",
      icon: FolderTree,
      href: "/admin/categories",
    },
    {
      label: "New Enquiries",
      value: stats.newEnquiries,
      sub: "Awaiting first follow-up",
      icon: Sparkles,
      href: "/admin/enquiries?status=New",
    },
    {
      label: "Contacted",
      value: stats.contactedEnquiries,
      sub: `${stats.quotationSentEnquiries} quotation sent • ${stats.closedEnquiries} closed`,
      icon: PhoneCall,
      href: "/admin/enquiries?status=Contacted",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#173F2B] sm:text-3xl">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-[#5b675d]">
            Monitor active catalogue coverage and incoming multi-product
            requirement enquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" asChild>
            <Link href="/admin/products">Manage Products</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/enquiries">
              View All Enquiries
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="group">
              <Card className="h-full transition-all group-hover:border-[#2E7D50]/50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5b675d]">
                      {card.label}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#edf3e8] text-[#173F2B]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-3 text-3xl font-extrabold text-[#173F2B]">
                    {card.value}
                  </div>
                  <div className="mt-1 text-xs text-[#5b675d]">{card.sub}</div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="bg-white">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <div className="text-xs font-semibold text-[#5b675d]">
                Active Products
              </div>
              <div className="text-2xl font-extrabold text-[#173F2B]">
                {stats.activeProducts}
              </div>
            </div>
            <CheckCircle2 className="h-6 w-6 text-[#2E7D50]" />
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <div className="text-xs font-semibold text-[#5b675d]">
                Quotation Sent
              </div>
              <div className="text-2xl font-extrabold text-[#173F2B]">
                {stats.quotationSentEnquiries}
              </div>
            </div>
            <Send className="h-6 w-6 text-[#2E7D50]" />
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <div className="text-xs font-semibold text-[#5b675d]">
                Closed Enquiries
              </div>
              <div className="text-2xl font-extrabold text-[#173F2B]">
                {stats.closedEnquiries}
              </div>
            </div>
            <ClipboardList className="h-6 w-6 text-[#173F2B]" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#edf3e8]">
          <CardTitle>Recent Customer Enquiries</CardTitle>
          <Button variant="link" asChild className="px-0">
            <Link href="/admin/enquiries">See all &rarr;</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {recentEnquiries.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5b675d]">
              No enquiries recorded yet. Submitted customer requirements will
              appear here immediately.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[#dce5d7] bg-[#F8FAF5] text-xs uppercase tracking-wider text-[#5b675d]">
                  <tr>
                    <th className="px-5 py-3.5">Reference</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Mobile</th>
                    <th className="px-5 py-3.5">Items</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Submitted</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf3e8]">
                  {recentEnquiries.map((inq) => (
                    <tr key={inq.id} className="hover:bg-[#F8FAF5]/60">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#173F2B]">
                        {inq.referenceNumber}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#202820]">
                        {inq.customerName}
                      </td>
                      <td className="px-5 py-3.5 text-[#5b675d]">
                        {inq.mobileNumber}
                      </td>
                      <td className="px-5 py-3.5 text-[#5b675d]">
                        {inq.items.length} item
                        {inq.items.length === 1 ? "" : "s"}
                      </td>
                      <td className="px-5 py-3.5">
                        <InquiryStatusBadge status={inq.status} />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5b675d]">
                        {formatDateTimeIN(inq.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/admin/enquiries/${inq.id}`}>
                            Open
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
