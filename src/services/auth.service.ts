import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, isSupabasePublicConfigured } from "@/config/env";
import type { AdminUser } from "@/models/admin.model";
import type { AdminRole } from "@/types/database";

export class AuthError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 401) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
  }
}

export class AuthService {
  /**
   * Verifies cookie-based Supabase Auth session AND checks `admin_profiles` on the server.
   */
  async getAdminSession(): Promise<AdminUser | null> {
    if (!isSupabasePublicConfigured()) {
      return null;
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    // Verify role in admin_profiles using server-side client (or admin client if available)
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : supabase;

    const { data: profile, error: profileError } = await db
      .from("admin_profiles")
      .select("id, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return null;
    }

    if (profile.role !== "admin" && profile.role !== "super_admin") {
      return null;
    }

    return {
      id: user.id,
      email: user.email ?? "",
      role: profile.role as AdminRole,
    };
  }

  /**
   * For Server Components / Admin Pages: redirects unauthenticated or non-admin users to /admin/login.
   */
  async requireAdminPage(): Promise<AdminUser> {
    await connection();
    const admin = await this.getAdminSession();
    if (!admin) {
      redirect("/admin/login");
    }
    return admin;
  }

  /**
   * For Route Handlers / Server Actions: throws 401 or 403 AuthError.
   */
  async requireAdminApi(): Promise<AdminUser> {
    if (!isSupabasePublicConfigured()) {
      throw new AuthError("Supabase is not configured.", 503);
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      throw new AuthError("Authentication required.", 401);
    }

    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : supabase;

    const { data: profile } = await db
      .from("admin_profiles")
      .select("id, role")
      .eq("id", user.id)
      .maybeSingle();

    if (
      !profile ||
      (profile.role !== "admin" && profile.role !== "super_admin")
    ) {
      throw new AuthError("Forbidden: Admin access required.", 403);
    }

    return {
      id: user.id,
      email: user.email ?? "",
      role: profile.role as AdminRole,
    };
  }
}

export const authService = new AuthService();
