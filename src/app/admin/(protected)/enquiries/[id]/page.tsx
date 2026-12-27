import { notFound } from "next/navigation";
import { authService } from "@/services/auth.service";
import { enquiryController } from "@/controllers/enquiry.controller";
import { AdminEnquiryDetailClient } from "@/components/admin/AdminEnquiryDetailClient";

export default async function AdminEnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await authService.requireAdminPage();
  const { id } = await params;
  const inquiry = await enquiryController.getAdminEnquiryById(id);

  if (!inquiry) {
    notFound();
  }

  return <AdminEnquiryDetailClient initialInquiry={inquiry} />;
}
