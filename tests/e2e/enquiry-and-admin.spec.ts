import { test, expect } from "@playwright/test";

test.describe("DishaEnterprises Public & Admin Flows", () => {
  test("renders homepage, navigation, SEO endpoints, and protects /admin routes", async ({
    page,
    request,
  }) => {
    // 1. Homepage renders brand & key CTAs
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Reliable Irrigation Components\. Better Farming\./i,
      })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Explore Products/i }).first()
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Send Your Requirement/i }).first()
    ).toBeVisible();

    // 2. Public pages resolve cleanly
    for (const path of [
      "/products",
      "/enquiry",
      "/about",
      "/contact",
      "/privacy-policy",
    ]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
    }

    // 3. SEO & health endpoints respond cleanly
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);

    // 4. Protected admin routes redirect unauthenticated users to /admin/login
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(
      page.getByRole("heading", { name: /Administrator Sign In/i })
    ).toBeVisible();

    // 5. Protected admin APIs reject unauthenticated requests
    const apiRes = await request.get("/api/admin/enquiries");
    expect([401, 503]).toContain(apiRes.status());
  });

  test("validates enquiry form fields when submitting invalid inputs", async ({
    page,
  }) => {
    await page.goto("/enquiry");

    // Attempt empty submission -> inline validation errors should appear
    await page.getByRole("button", { name: /Submit Enquiry/i }).click();
    await expect(
      page.getByText(/Please enter your full name/i)
    ).toBeVisible();
    await expect(
      page.getByText(/Enter a valid 10-digit Indian mobile number/i)
    ).toBeVisible();
  });

  test("full live Supabase multi-product selection -> enquiry -> admin status workflow", async ({
    page,
  }) => {
    test.skip(
      process.env.E2E_LIVE_SUPABASE !== "1",
      "Set E2E_LIVE_SUPABASE=1 with seeded Supabase + E2E_ADMIN_EMAIL & E2E_ADMIN_PASSWORD to run live DB E2E."
    );

    const adminEmail = process.env.E2E_ADMIN_EMAIL!;
    const adminPassword = process.env.E2E_ADMIN_PASSWORD!;

    // 1. Browse products & select two distinct products
    await page.goto("/products");
    const selectButtons = page.getByRole("button", {
      name: /Select for Enquiry/i,
    });
    await expect(selectButtons.first()).toBeVisible();

    await selectButtons.nth(0).click();
    await page.getByRole("button", { name: /Add to Requirement/i }).click();

    await selectButtons.nth(1).click();
    await page.getByRole("button", { name: /Add to Requirement/i }).click();

    // Verify requirement counter persisted
    await expect(page.getByTestId("requirements-count")).toHaveText("2");

    // 2. Navigate to /enquiry and submit complete form
    await page.goto("/enquiry");
    const uniqueName = `E2E Farmer ${Date.now()}`;
    await page.getByLabel(/Full Name/i).fill(uniqueName);
    await page.getByRole("textbox", { name: /^Mobile Number/i }).fill("9876543210");
    await page.getByLabel(/Village/i).fill("Nashik Road");
    await page.getByLabel(/District/i).fill("Nashik");
    await page.getByLabel(/PIN Code/i).fill("422101");
    await page.getByRole("button", { name: /Submit Enquiry/i }).click();

    // 3. Verify saved reference on success page
    await expect(page).toHaveURL(/\/enquiry\/success\?ref=DE-/);
    const refText = await page.getByText(/Reference ID: DE-/i).textContent();
    const reference = refText?.replace("Reference ID:", "").trim() ?? "";
    expect(reference).toMatch(/^DE-\d{8}-[A-Z0-9]{4}$/);

    // 4. Admin login
    await page.goto("/admin/login");
    await page.getByLabel(/Admin Email/i).fill(adminEmail);
    await page.getByLabel(/Password/i).fill(adminPassword);
    await page.getByRole("button", { name: /Sign In to Dashboard/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard/);

    // 5. Admin views saved enquiry and changes status
    await page.goto(`/admin/enquiries?search=${encodeURIComponent(reference)}`);
    await page
      .locator("table")
      .getByRole("link", { name: /^View$/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/admin\/enquiries\/[0-9a-f-]+/i);
    await expect(page.getByText(uniqueName).first()).toBeVisible();

    await page.getByRole("combobox", { name: "Enquiry Status" }).click();
    await page.getByRole("option", { name: "Contacted" }).click();
    await page.getByRole("button", { name: /Save Update/i }).click();
    await expect(page.getByText(/Enquiry status & notes updated/i)).toBeVisible();

    // Verify status persisted across reload
    await page.reload();
    await expect(
      page.getByRole("combobox", { name: "Enquiry Status" })
    ).toContainText("Contacted");
  });
});
