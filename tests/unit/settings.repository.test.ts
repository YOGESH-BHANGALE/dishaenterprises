import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_SETTINGS } from "@/config/site";
import { SettingsRepository } from "@/repositories/settings.repository";
import { createMockSupabaseClient } from "../helpers/supabaseMock";

describe("SettingsRepository", () => {
  const repo = new SettingsRepository();
  const failing = createMockSupabaseClient({
    site_settings: () => ({ data: null, error: { message: "timeout" } }),
  });
  const empty = createMockSupabaseClient({
    site_settings: () => ({ data: null, error: null }),
  });

  it("fails the admin read on a database error instead of returning placeholders", async () => {
    await expect(repo.getSiteSettingsOrThrow(failing)).rejects.toThrow("timeout");
  });

  it("gives the admin read the defaults when nothing has been saved yet", async () => {
    await expect(repo.getSiteSettingsOrThrow(empty)).resolves.toBe(
      DEFAULT_SITE_SETTINGS
    );
  });

  it("keeps the public read falling back to the defaults on an error", async () => {
    await expect(repo.getSiteSettings(failing)).resolves.toBe(
      DEFAULT_SITE_SETTINGS
    );
  });
});
