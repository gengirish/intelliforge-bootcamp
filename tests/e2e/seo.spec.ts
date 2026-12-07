import { expect, test, type Page } from "@playwright/test";

/** Every JSON-LD block on the page, parsed; a malformed block fails here. */
async function jsonLdTypes(page: Page): Promise<string[]> {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.flatMap((b) => (JSON.parse(b)["@graph"] as { "@type": string }[]).map((n) => n["@type"]));
}

test.describe("SEO and AI-engine discoverability", () => {
  test("home carries organisation, course and FAQ markup with a canonical URL", async ({ page }) => {
    await page.goto("/");
    const types = await jsonLdTypes(page);
    expect(types).toEqual(
      expect.arrayContaining(["EducationalOrganization", "WebSite", "Person", "Course", "FAQPage"])
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /upskill\.intelliforge\.tech\/?$/);
  });

  test("FAQ markup matches the questions shown on the page", async ({ page }) => {
    await page.goto("/");
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const faq = blocks
      .flatMap((b) => JSON.parse(b)["@graph"])
      .find((n: { "@type": string }) => n["@type"] === "FAQPage");
    const marked = faq.mainEntity.map((q: { name: string }) => q.name);
    const shown = await page.locator("#faq summary").allTextContents();
    expect(shown.map((s) => s.replace(/\+$/, "").trim())).toEqual(marked);
  });

  test("sprint pages carry course markup and their own canonical", async ({ page }) => {
    for (const path of ["/sprint", "/sprint/all"]) {
      await page.goto(path);
      expect(await jsonLdTypes(page)).toEqual(expect.arrayContaining(["Course", "BreadcrumbList"]));
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
    }
  });

  test("llms.txt and llms-full.txt are plain text built from constants", async ({ request }) => {
    const short = await request.get("/llms.txt");
    expect(short.status()).toBe(200);
    expect(short.headers()["content-type"]).toContain("text/plain");
    const body = await short.text();
    expect(body).toMatch(/^# IntelliForge AI Bootcamp/);
    expect(body).toContain("₹4,999");
    expect(body).toContain("/llms-full.txt");

    const full = await (await request.get("/llms-full.txt")).text();
    expect(full).toContain("## Curriculum, week by week");
    expect(full).toContain("Sprint 6: Launch & Demo Day");
    expect(full).toContain("not affiliated with");
  });

  test("robots.txt welcomes AI crawlers and keeps private paths out", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    for (const bot of ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
      expect(robots).toContain(`User-Agent: ${bot}`);
    }
    for (const path of ["/admin/", "/unsubscribe", "/testimonials/submit", "/zoom"]) {
      expect(robots).toContain(`Disallow: ${path}`);
    }
  });
});
