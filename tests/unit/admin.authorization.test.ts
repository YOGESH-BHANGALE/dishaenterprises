import { describe, expect, it, vi, beforeEach } from "vitest";
import { AuthError, AuthService } from "@/services/auth.service";
import { createMockSupabaseClient } from "../helpers/supabaseMock";

vi.mock("@/config/env", () => ({
  isSupabasePublicConfigured: vi.fn(() => true),
  isSupabaseAdminConfigured: vi.fn(() => true),
  getPublicEnv: vi.fn(() => ({
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub-key",
  })),
  getServerEnv: vi.fn(() => ({
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub-key",
    SUPABASE_SERVICE_ROLE_KEY: "service-key",
  })),
}));

const mockServerClient = vi.fn();
const mockAdminClient = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: () => mockServerClient(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => mockAdminClient(),
}));

describe("Admin Authorization (AuthService)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws 401 when user is not authenticated", async () => {
    mockServerClient.mockResolvedValue(
      createMockSupabaseClient({}, { user: null })
    );
    const service = new AuthService();
    await expect(service.requireAdminApi()).rejects.toMatchObject({
      name: "AuthError",
      statusCode: 401,
    });
  });

  it("throws 403 when authenticated user does not exist in admin_profiles", async () => {
    mockServerClient.mockResolvedValue(
      createMockSupabaseClient({}, { user: { id: "user-1", email: "user@test.com" } })
    );
    mockAdminClient.mockReturnValue(
      createMockSupabaseClient({
        admin_profiles: () => ({ data: null, error: null }),
      })
    );

    const service = new AuthService();
    await expect(service.requireAdminApi()).rejects.toBeInstanceOf(AuthError);
    await expect(service.requireAdminApi()).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it("returns verified AdminUser when user is registered in admin_profiles", async () => {
    mockServerClient.mockResolvedValue(
      createMockSupabaseClient(
        {},
        { user: { id: "admin-1", email: "owner@dishaenterprises.com" } }
      )
    );
    mockAdminClient.mockReturnValue(
      createMockSupabaseClient({
        admin_profiles: () => ({
          data: { id: "admin-1", role: "super_admin" },
          error: null,
        }),
      })
    );

    const service = new AuthService();
    const admin = await service.requireAdminApi();
    expect(admin).toEqual({
      id: "admin-1",
      email: "owner@dishaenterprises.com",
      role: "super_admin",
    });
  });
});
