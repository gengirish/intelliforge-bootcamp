import { createHmac } from "crypto";
import { test, expect } from "@playwright/test";
import { envLocal } from "./helpers/env-local";
import { COHORT_2 } from "../../src/lib/constants";
import {
  earlyAccessDeniedMessage,
  earlyAccessEndsAt,
  formatEarlyAccessEnd,
  isWaitlistEarlyAccess,
} from "../../src/lib/early-access";

/** Mirrors src/lib/unsubscribe.ts, signed with the secret the dev server gets. */
function token(entryId: string): string {
  const secret = envLocal("UNSUBSCRIBE_SECRET", "e2e_unsubscribe_secret");
  return createHmac("sha256", secret)
    .update(`unsubscribe:${entryId}`)
    .digest("base64url")
    .slice(0, 32);
}

test.describe("Unsubscribe page", () => {
  test("rejects a link with a bad token", async ({ page }) => {
    await page.goto("/unsubscribe?e=entry_e2e&t=not-the-right-token");
    await expect(page.getByRole("heading", { name: "This link doesn't work" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Unsubscribe" })).toHaveCount(0);
  });

  test("rejects a link with no parameters", async ({ page }) => {
    await page.goto("/unsubscribe");
    await expect(page.getByRole("heading", { name: "This link doesn't work" })).toBeVisible();
  });

  test("a valid link asks before changing anything", async ({ page }) => {
    // Opening the link must not unsubscribe: mail scanners fetch links.
    await page.goto(`/unsubscribe?e=entry_e2e&t=${token("entry_e2e")}`);
    await expect(
      page.getByRole("heading", { name: `Stop ${COHORT_2.name} emails?` })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Unsubscribe" })).toBeVisible();
  });

  test("a token for one entry doesn't work for another", async ({ page }) => {
    await page.goto(`/unsubscribe?e=entry_other&t=${token("entry_e2e")}`);
    await expect(page.getByRole("heading", { name: "This link doesn't work" })).toBeVisible();
  });

  test("is not indexed", async ({ page }) => {
    await page.goto("/unsubscribe");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test.describe("Waitlist early access", () => {
  test("the end time is a valid instant before the first class", () => {
    const ends = earlyAccessEndsAt();
    test.skip(ends === null, "early access is turned off");
    expect(ends!.getTime()).toBeLessThan(new Date(COHORT_2.firstClassIso).getTime());
  });

  test("is formatted in IST whatever the machine's zone", () => {
    test.skip(earlyAccessEndsAt() === null, "early access is turned off");
    expect(formatEarlyAccessEnd()).toMatch(/IST/);
    expect(earlyAccessDeniedMessage()).toContain(formatEarlyAccessEnd()!);
  });

  test("never applies after the window closes", () => {
    const ends = earlyAccessEndsAt();
    test.skip(ends === null, "early access is turned off");
    expect(isWaitlistEarlyAccess(new Date(ends!.getTime() + 1))).toBe(false);
  });

  test("shows no banner while enrolment is closed", async ({ page }) => {
    test.skip(isWaitlistEarlyAccess(), "enrolment is open in early access");
    await page.goto("/sprint");
    await expect(page.getByTestId("early-access-banner")).toHaveCount(0);
  });
});

test.describe("/api/admin/checkout-reminders", () => {
  for (const method of ["GET", "POST"] as const) {
    test(`${method} rejects a request with no token`, async ({ request }) => {
      const response = await request.fetch("/api/admin/checkout-reminders", { method });
      expect(response.status()).toBe(401);
    });

    test(`${method} rejects a wrong bearer token`, async ({ request }) => {
      const response = await request.fetch("/api/admin/checkout-reminders?dryRun=1", {
        method,
        headers: { authorization: "Bearer definitely-not-the-cron-secret" },
      });
      expect(response.status()).toBe(401);
    });
  }
});
