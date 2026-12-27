import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabasePublicConfigured } from "@/config/env";
import { authService } from "@/services/auth.service";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { resolveAdminRedirect } from "@/components/admin/admin-form-utils";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  await connection();
  const configured = isSupabasePublicConfigured();
  if (configured) {
    const existing = await authService.getAdminSession();
    if (existing) {
      redirect("/admin/dashboard");
    }
  }

  const safeNext = resolveAdminRedirect((await searchParams).next);

  return (
    <AdminLoginForm supabaseConfigured={configured} redirectTo={safeNext} />
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAF5] text-sm text-[#5b675d]">
          Loading admin authentication...
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
