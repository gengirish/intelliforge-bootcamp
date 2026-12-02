/**
 * Launch weekend: email every Cohort 2 waitlister that enrolment is open.
 *
 *   npx dotenv -e .env.local -- tsx scripts/send-launch-email.ts                    # dry run: who would get it
 *   npx dotenv -e .env.local -- tsx scripts/send-launch-email.ts --test you@x.com   # one copy to you, nothing recorded
 *   npx dotenv -e .env.local -- tsx scripts/send-launch-email.ts --send             # everyone
 *
 * Options: --tier A (only that tier, e.g. to send A first), --limit 20 (a batch).
 *
 * Skips unsubscribed entries and entries already sent to (launchEmailSentAt),
 * so an interrupted run can simply be started again. Before a real send it
 * checks that the live site is accepting orders, because "enrolment is open"
 * sent while checkout still returns 409 is worse than no email;
 * --skip-live-check overrides that. While COHORT_2.earlyAccessEndsIso is in the
 * future the email leads with waitlist early access.
 *
 * Point it at production with a pulled env file
 * (vercel env pull .env.production.local --environment=production), so the
 * database and the unsubscribe-link secret match what the site uses.
 */
import { PrismaClient } from "@prisma/client";
import { COHORT_2, COHORT_2_SPRINTS, SITE_CONFIG, SPRINT_CONFIG } from "../src/lib/constants";
import { sendCohortLaunchEmail } from "../src/lib/email";
import { earlyAccessEndsAt, formatEarlyAccessEnd } from "../src/lib/early-access";
import { isUnsubscribeConfigured, unsubscribeUrl } from "../src/lib/unsubscribe";

const prisma = new PrismaClient();
const PAUSE_MS = 400;

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i === -1 ? undefined : process.argv[i + 1];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** An unauthenticated POST gets 409 while enrolment is closed, 401 once it's open. */
async function liveSiteIsOpen(): Promise<boolean> {
  const res = await fetch(`${SITE_CONFIG.url}/sprint/enroll`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  // 401 is the only answer that means "open": a 5xx means the site is broken.
  return res.status === 401;
}

function enrolUrl(): string {
  const params = new URLSearchParams({
    utm_source: "newsletter",
    utm_medium: "email",
    utm_campaign: `${COHORT_2.slug}-launch`,
  });
  return `${SITE_CONFIG.url}${SPRINT_CONFIG.href}?${params.toString()}`;
}

async function main() {
  const send = process.argv.includes("--send");
  const testTo = arg("--test");
  const tier = arg("--tier");
  const limit = arg("--limit") ? Number(arg("--limit")) : undefined;

  if ((send || testTo) && !process.env.AGENTMAIL_API_KEY) {
    throw new Error("AGENTMAIL_API_KEY is not set.");
  }
  if (send && !isUnsubscribeConfigured()) {
    throw new Error("Set UNSUBSCRIBE_SECRET or ADMIN_SECRET: bulk mail needs an unsubscribe link.");
  }
  if (send && !process.argv.includes("--skip-live-check") && !(await liveSiteIsOpen())) {
    throw new Error(
      `${SITE_CONFIG.url} is not accepting orders yet. Deploy with SPRINT_ENROLLMENT_OPEN = true first, or pass --skip-live-check.`
    );
  }

  const sprint = COHORT_2_SPRINTS[0];
  const ends = earlyAccessEndsAt();
  const earlyAccessUntil = ends && ends > new Date() ? formatEarlyAccessEnd() ?? undefined : undefined;

  const base = {
    cohortName: COHORT_2.name,
    enrolUrl: enrolUrl(),
    sprintNumber: sprint.number,
    sprintTitle: sprint.title,
    sprintShips: sprint.ships,
    firstClass: COHORT_2.firstClass,
    schedule: SPRINT_CONFIG.liveScheduleSummary,
    priceDisplay: SPRINT_CONFIG.priceDisplay,
    seatsTotal: SPRINT_CONFIG.seatsTotal,
    earlyAccessUntil,
  };

  if (testTo) {
    await sendCohortLaunchEmail({ ...base, name: "Test", email: testTo });
    console.log(`Sent a test copy to ${testTo}${earlyAccessUntil ? " (early-access version)" : ""}.`);
    return;
  }

  const entries = await prisma.waitlistEntry.findMany({
    where: {
      cohort: COHORT_2.slug,
      unsubscribedAt: null,
      launchEmailSentAt: null,
      ...(tier ? { tier } : {}),
    },
    // Best leads first, so a --limit batch reaches them before anyone else.
    orderBy: [{ tier: "asc" }, { createdAt: "asc" }],
    take: limit,
    select: { id: true, name: true, email: true, tier: true },
  });

  const [unsubscribed, alreadySent] = await Promise.all([
    prisma.waitlistEntry.count({ where: { cohort: COHORT_2.slug, unsubscribedAt: { not: null } } }),
    prisma.waitlistEntry.count({ where: { cohort: COHORT_2.slug, launchEmailSentAt: { not: null } } }),
  ]);
  console.log(
    `${entries.length} to email${tier ? ` (tier ${tier})` : ""}; skipping ${unsubscribed} unsubscribed and ${alreadySent} already sent.`
  );
  console.log(earlyAccessUntil ? `Early-access version, until ${earlyAccessUntil}.` : "Open-to-all version.");

  if (!send) {
    for (const e of entries) console.log(`  [${e.tier ?? "-"}] ${e.email}`);
    console.log("\nDry run. Add --send to email them, or --test <address> to see it first.");
    return;
  }

  let sent = 0;
  let failed = 0;
  for (const e of entries) {
    try {
      await sendCohortLaunchEmail({
        ...base,
        name: e.name,
        email: e.email,
        unsubscribeUrl: unsubscribeUrl(e.id) ?? undefined,
      });
      await prisma.waitlistEntry.update({
        where: { id: e.id },
        data: { launchEmailSentAt: new Date() },
      });
      sent++;
      console.log(`  sent ${e.email}`);
    } catch (err) {
      failed++;
      console.error(`  FAILED ${e.email}:`, err instanceof Error ? err.message : err);
    }
    await sleep(PAUSE_MS);
  }
  console.log(`\nDone: ${sent} sent, ${failed} failed. Re-run to retry failures.`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
