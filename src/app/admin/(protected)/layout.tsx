import { Suspense } from "react";
import type { Metadata } from "next";
import { authService } from "@/services/auth.service";
import { AdminSidebarShell } from "@/components/admin/AdminSidebar";
import { AdminDashboardSkeleton } from "@/components/skeletons/CatalogueSkeletons";

export const metadata: Metadata = {
  title: {
    default: "Admin Dashboard | DishaEnterprises",
    template: "%s | Admin | DishaEnterprises",
  },
  robots: { index: false, follow: false },
};

async function ProtectedAdminContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await authService.requireAdminPage();
  return <AdminSidebarShell admin={admin}>{children}</AdminSidebarShell>;
}

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAF5] p-8">
          <AdminDashboardSkeleton />
        </div>
      }
    >
      <ProtectedAdminContent>{children}</ProtectedAdminContent>
    </Suspense>
  );
}
