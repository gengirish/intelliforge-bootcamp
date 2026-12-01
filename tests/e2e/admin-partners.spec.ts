import { test, expect } from "@playwright/test";
import { envLocal } from "./helpers/env-local";

/**
 * /admin/partners is gated by the ADMIN_SECRET cookie session. The sign-in and
 * link-builder assertions need no database; the table assertions do not exist
 * here because they would need seeded partner orders.
 */

const ADMIN_SECRET = envLocal("ADMIN_SECRET", "");

test.describe("/admin/partners without a session", () => {
  test("shows the admin sign-in", async ({ page }) => {
    await page.goto("/admin/partners");
    await expect(page.getByRole("heading", { name: "Admin sign-in" })).toBeVisible();
    await expect(page.getByText("Partner links")).toHaveCount(0);
  });

  test("CSV export is rejected", async ({ request }) => {
    const response = await request.get("/admin/partners/export");
    expect(response.status()).toBe(401);
    expect(await response.text()).toBe("Unauthorized");
  });
});

test.describe("/admin/partners with a session", () => {
  test.skip(!ADMIN_SECRET, "ADMIN_SECRET is not set in .env.local");

  test.beforeEach(async ({ page }) => {
    await page.goto("/admin/partners");
    await page.getByLabel("Admin secret").fill(ADMIN_SECRET);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Partner links" })).toBeVisible();
  });

  test("builds partner links from a valid slug", async ({ page }) => {
    await page.goto("/admin/partners?link=Fab-Test");
    const links = page.locator("input[readonly]");
    await expect(links).toHaveCount(2);
    await expect(links.first()).toHaveValue(/partner=fab-test/);
    await expect(links.last()).toHaveValue(/\/sprint\?.*partner=fab-test/);
  });

  test("explains what a valid slug is", async ({ page }) => {
    await page.goto("/admin/partners?link=bad%20slug");
    await expect(page.getByRole("alert").filter({ hasText: "lowercase letters" })).toBeVisible();
    await expect(page.locator("input[readonly]")).toHaveCount(0);
  });

  test("CSV export works with the session cookie", async ({ page }) => {
    // Without a database the export fails with a 500; the cookie is what is under test.
    test.skip(!envLocal("DATABASE_URL", ""), "DATABASE_URL is not set");
    const response = await page.request.get("/admin/partners/export");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/csv");
  });
});
