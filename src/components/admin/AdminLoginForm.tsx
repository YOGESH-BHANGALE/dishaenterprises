"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Droplet, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  adminLoginSchema,
  type AdminLoginInput,
} from "@/lib/validations/admin.schema";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AdminLoginForm({
  supabaseConfigured,
  redirectTo = "/admin/dashboard",
}: {
  supabaseConfigured: boolean;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: AdminLoginInput) => {
    if (!supabaseConfigured) {
      setError(
        "Supabase environment variables are not configured in .env.local yet."
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      // Verify server-side admin role authorization before entering dashboard
      const verifyRes = await fetch("/api/admin/settings");
      if (!verifyRes.ok) {
        await supabase.auth.signOut({ scope: "local" });
        setError(
          verifyRes.status === 403
            ? "Signed in, but this user does not have an active admin profile in admin_profiles."
            : "Your password was accepted, but admin access could not be checked. Please try again in a moment."
        );
        return;
      }

      // This page stays mounted after navigation, so clear the typed password.
      form.reset();
      toast.success("Signed in to DishaEnterprises Admin");
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAF5] bg-agri-grid px-4 py-12">
      <div className="mb-8 text-center">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173F2B] text-[#B7D96B]">
            <Droplet className="h-5 w-5" />
          </div>
          <div className="text-left">
            <div className="text-xl font-extrabold text-[#173F2B]">
              DishaEnterprises
            </div>
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#2E7D50]">
              Admin Portal
            </div>
          </div>
        </Link>
      </div>

      <Card className="w-full max-w-md border-[#dce5d7]">
        <CardHeader className="space-y-1 border-b border-[#edf3e8]">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Lock className="h-5 w-5 text-[#2E7D50]" />
            Administrator Sign In
          </CardTitle>
          <p className="text-sm text-[#5b675d]">
            Authorized staff access for product catalogue, categories, and
            customer enquiries.
          </p>
        </CardHeader>

        <CardContent className="p-6 space-y-5">
          {!supabaseConfigured && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <strong>Setup Notice:</strong> Configure{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>, and{" "}
              <code>SUPABASE_SERVICE_ROLE_KEY</code> in <code>.env.local</code>,
              then register an admin user in <code>admin_profiles</code>.
            </div>
          )}

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                placeholder="admin@dishaenterprises.com"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs font-medium text-red-600">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                {...form.register("password")}
              />
              {form.formState.errors.password && (
                <p className="text-xs font-medium text-red-600">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                "Sign In to Dashboard"
              )}
            </Button>
          </form>

          <div className="border-t border-[#edf3e8] pt-4 text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-[#2E7D50] hover:underline"
            >
              &larr; Return to Public Storefront
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
