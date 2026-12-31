import { test, expect } from "@playwright/test";

/**
 * Class links are for paid learners only, and tests run signed out, so these
 * routes must send the request to sign-in without revealing the destination.
 */
const GATED_ROUTES = ["/zoom", "/whatsapp", "/sprint/whatsapp"];

test.describe("Class link gate", () => {
  for (const route of GATED_ROUTES) {
    test(`GET ${route} sends signed-out visitors to sign-in`, async ({
      request,
    }) => {
      const response = await request.get(route, { maxRedirects: 0 });
      expect(response.status()).toBe(302);

      const location = new URL(response.headers().location);
      expect(location.pathname).toBe("/sign-in");
      expect(location.searchParams.get("redirect_url")).toBe(route);
      expect(response.headers()["cache-control"]).toContain("no-store");
    });
  }

  test("access page explains who the links are for", async ({ page }) => {
    await page.goto("/cohort-access");
    await expect(
      page.getByRole("heading", { name: "This link is for enrolled learners" })
    ).toBeVisible();
  });

  test("public footer does not link to class access", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Live Zoom Session" })).toHaveCount(0);
    await expect(footer.getByRole("link", { name: "Join WhatsApp Group" })).toHaveCount(0);
  });
});

test.describe("robots.txt", () => {
  test("is served, points at the sitemap, and excludes class links", async ({
    request,
  }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain("Sitemap: https://upskill.intelliforge.tech/sitemap.xml");
    expect(body).toContain("Disallow: /zoom");
  });
});

test.describe("POST /api/contact validation", () => {
  const valid = { name: "Test", email: "test@example.com", message: "Hello" };

  const invalid: [string, Record<string, string>, string][] = [
    ["an email with no domain dot", { email: "a@b" }, "Invalid email"],
    ["letters in the phone", { phone: "abc!!" }, "Invalid phone"],
    ["an overlong name", { name: "x".repeat(121) }, "Name is too long"],
    ["an overlong message", { message: "x".repeat(2001) }, "Message is too long"],
  ];

  for (const [label, override, error] of invalid) {
    test(`rejects ${label}`, async ({ request }) => {
      const response = await request.post("/api/contact", {
        data: { ...valid, ...override },
      });
      expect(response.status()).toBe(400);
      expect((await response.json()).error).toContain(error);
    });
  }

  test("offers WhatsApp at the founder's number", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByRole("link", { name: "+91 85559 60837" })).toHaveAttribute(
      "href",
      "https://wa.me/918555960837"
    );
  });

  test("form inputs carry limits and autocomplete", async ({ page }) => {
    await page.goto("/contact");
    const name = page.getByLabel("Name *");
    await expect(name).toHaveAttribute("autocomplete", "name");
    await expect(name).toHaveAttribute("maxlength", "120");
    await expect(page.getByLabel("Email *")).toHaveAttribute("autocomplete", "email");
    await expect(page.getByLabel("Phone (optional)")).toHaveAttribute("autocomplete", "tel");
    await expect(page.getByLabel("Message *")).toHaveAttribute("maxlength", "2000");
  });
});
