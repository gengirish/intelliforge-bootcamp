import { test, expect, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { envLocal } from "./helpers/env-local";
import { SPRINT_CONFIG, COHORT_2 } from "../../src/lib/constants";
import {
  resolveEnrollmentAttribution,
  type WaitlistAttribution,
} from "../../src/lib/enrollment-attribution";

const KEY = "if_lead_attribution";
const DAY_MS = 24 * 60 * 60 * 1000;

const DATABASE_URL = envLocal("DATABASE_URL", "");
const HAS_DB = DATABASE_URL !== "";
const NEEDS_DB = "needs DATABASE_URL — the waitlist entry is written to the database";

async function stored(page: Page) {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, string | undefined>) : null;
  }, KEY);
}

test.describe("Partner attribution capture", () => {
  test("?partner= is stored lowercased with a timestamp", async ({ page }) => {
    await page.goto("/?partner=Fab-Test");
    await expect.poll(() => stored(page)).not.toBeNull();
    const a = (await stored(page))!;
    expect(a.partner).toBe("fab-test");
    expect(Number.isFinite(Date.parse(a.partnerAt ?? ""))).toBe(true);
  });

  test("a later campaign visit keeps the partner and updates the source", async ({
    page,
  }) => {
    await page.goto("/?partner=fab-test");
    await expect.poll(async () => (await stored(page))?.partner).toBe("fab-test");
    await page.goto("/?utm_source=linkedin");
    await expect.poll(async () => (await stored(page))?.utmSource).toBe("linkedin");
    expect((await stored(page))?.partner).toBe("fab-test");
  });

  test("an invalid slug stores no partner", async ({ page }) => {
    await page.goto("/?partner=bad%20slug!!");
    await expect.poll(() => stored(page)).not.toBeNull();
    const a = (await stored(page))!;
    expect(a.partner).toBeUndefined();
    expect(a.partnerAt).toBeUndefined();
  });

  test("a partner click older than 60 days no longer carries over", async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(
      ([key, at]) =>
        window.localStorage.setItem(
          key,
          JSON.stringify({ partner: "fab-test", partnerAt: at, utmSource: "x" })
        ),
      [KEY, new Date(Date.now() - 61 * DAY_MS).toISOString()]
    );
    await page.goto("/?utm_source=newsletter");
    await expect.poll(async () => (await stored(page))?.utmSource).toBe("newsletter");
    expect((await stored(page))?.partner).toBeUndefined();
  });
});

test.describe("Partner attribution at checkout", () => {
  test("POST /sprint/enroll with attribution is still refused while enrolment is closed", async ({
    request,
  }) => {
    test.skip(SPRINT_CONFIG.enrollmentOpen, "enrolment is open");
    const response = await request.post("/sprint/enroll", {
      data: {
        sprintSlug: "ai-sprint-c2-s1",
        attribution: {
          partner: "fab-test",
          partnerAt: "not a date",
          utmSource: 42,
          ref: { nested: true },
          landingPath: "x".repeat(500),
        },
      },
    });
    expect(response.status()).toBe(409);
  });
});

test.describe("Waitlist partner credit", () => {
  test("stores the normalised partner slug on a new entry", async ({ request }) => {
    test.skip(!HAS_DB, NEEDS_DB);
    const email = `e2e-partner-${Date.now()}@example.com`;
    const prisma = new PrismaClient({ datasourceUrl: DATABASE_URL });
    try {
      const res = await request.post("/api/waitlist", {
        data: {
          name: "E2E Partner",
          email,
          consent: true,
          attribution: {
            partner: "E2E-Partner",
            partnerAt: new Date().toISOString(),
            utmSource: "partner",
          },
        },
      });
      expect(res.status()).toBe(200);
      const entry = await prisma.waitlistEntry.findUnique({
        where: { cohort_email: { cohort: COHORT_2.slug, email } },
        select: { partner: true, utmSource: true },
      });
      expect(entry).toEqual({ partner: "e2e-partner", utmSource: "partner" });
    } finally {
      // The suite has no shared cleanup for waitlist rows, so remove ours.
      await prisma.waitlistEntry
        .deleteMany({ where: { cohort: COHORT_2.slug, email } })
        .catch(() => undefined);
      await prisma.$disconnect();
    }
  });
});

test.describe("resolveEnrollmentAttribution", () => {
  const none: WaitlistAttribution = {
    partner: null,
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    referrer: null,
    landingPath: null,
    referredBy: null,
  };
  const waitlist: WaitlistAttribution = {
    ...none,
    utmSource: "newsletter",
    utmMedium: "email",
    landingPath: "/waitlist",
  };

  test("nothing anywhere resolves to all null", () => {
    expect(resolveEnrollmentAttribution({}, null)).toEqual({
      ...none,
      attributionSource: null,
    });
  });

  test("a checkout signal wins over the waitlist campaign", () => {
    const r = resolveEnrollmentAttribution({ utmSource: "linkedin" }, waitlist);
    expect(r.utmSource).toBe("linkedin");
    expect(r.utmMedium).toBeNull();
    expect(r.attributionSource).toBe("CHECKOUT");
  });

  test("a referral code counts as a checkout signal", () => {
    const r = resolveEnrollmentAttribution({ referredBy: "abcd2345" }, waitlist);
    expect(r.referredBy).toBe("abcd2345");
    expect(r.utmSource).toBeNull();
    expect(r.attributionSource).toBe("CHECKOUT");
  });

  test("without a checkout signal the waitlist campaign is used", () => {
    const r = resolveEnrollmentAttribution(
      { referrer: "google.com", landingPath: "/sprint" },
      waitlist
    );
    expect(r).toMatchObject({
      utmSource: "newsletter",
      utmMedium: "email",
      referrer: null,
      landingPath: "/waitlist",
      partner: null,
      attributionSource: "WAITLIST",
    });
  });

  test("without a waitlist entry a bare referrer is kept", () => {
    const r = resolveEnrollmentAttribution({ referrer: "google.com" }, null);
    expect(r.referrer).toBe("google.com");
    expect(r.attributionSource).toBe("CHECKOUT");
  });

  test("partner from checkout is credited to CHECKOUT", () => {
    const r = resolveEnrollmentAttribution(
      { partner: "fab-test" },
      { ...waitlist, partner: "other" }
    );
    expect(r.partner).toBe("fab-test");
    expect(r.attributionSource).toBe("CHECKOUT");
  });

  test("a waitlist partner sticks when checkout has none", () => {
    const r = resolveEnrollmentAttribution(
      { landingPath: "/sprint" },
      { ...waitlist, partner: "fab-test" }
    );
    expect(r.partner).toBe("fab-test");
    expect(r.attributionSource).toBe("WAITLIST");
    expect(r.utmSource).toBe("newsletter");
  });

  test("a checkout campaign with a waitlist partner credits the partner to WAITLIST", () => {
    const r = resolveEnrollmentAttribution(
      { utmSource: "linkedin" },
      { ...none, partner: "fab-test" }
    );
    expect(r.partner).toBe("fab-test");
    expect(r.utmSource).toBe("linkedin");
    expect(r.attributionSource).toBe("WAITLIST");
  });
});
