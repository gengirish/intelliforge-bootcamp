/**
 * Read-only launch check: is everything in place to sell Cohort 2 seats?
 *
 *   vercel env pull .env.production.local --environment=production
 *   npx dotenv -e .env.production.local -- tsx scripts/launch-preflight.ts
 *
 * Run it against the production env file, not .env.local, so it checks the
 * keys and database the live site uses. It changes nothing: it reads the
 * database, calls read-only endpoints on Razorpay, AgentMail and the WhatsApp
 * hub, and fetches public pages on the live site. Exits 1 if any check fails.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import Razorpay from "razorpay";
import { PrismaClient } from "@prisma/client";
import {
  COHORT_1_SPRINT_SLUG,
  COHORT_2,
  COHORT_2_SPRINTS,
  SITE_CONFIG,
  SPRINT_COHORT_WHATSAPP,
  SPRINT_CONFIG,
  SPRINT_PRICE_IN_PAISE,
} from "../src/lib/constants";
import { verifyConnection } from "../src/lib/email";
import { earlyAccessEndsAt, formatEarlyAccessEnd } from "../src/lib/early-access";
import { pingWhatsAppHub } from "../src/lib/whatsapp-hub";

type Status = "pass" | "warn" | "fail" | "info";
const results: { status: Status; area: string; message: string }[] = [];
const report = (status: Status, area: string, message: string) =>
  results.push({ status, area, message });

const prisma = new PrismaClient();
const env = (name: string) => process.env[name]?.trim() || undefined;

function checkEnv() {
  const required = [
    "DATABASE_URL",
    "DIRECT_URL",
    "CLERK_SECRET_KEY",
    "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "NEXT_PUBLIC_RAZORPAY_KEY_ID",
    "RAZORPAY_WEBHOOK_SECRET",
    "LMS_API_URL",
    "LMS_API_KEY",
    "AGENTMAIL_API_KEY",
    "ADMIN_SECRET",
    "CRON_SECRET",
    "ZOOM_JOIN_URL",
    "WHATSAPP_GROUP_INVITE_URL",
    "SPRINT_WHATSAPP_INVITE_URL",
  ];
  const missing = required.filter((n) => !env(n));
  if (missing.length) report("fail", "env", `Missing: ${missing.join(", ")}`);
  else report("pass", "env", `All ${required.length} required variables set`);

  for (const name of ["WHATSAPP_HUB_URL", "WHATSAPP_HUB_API_KEY", "AGENTMAIL_INBOX", "ADMIN_NOTIFY_EMAIL", "BLOB_READ_WRITE_TOKEN"]) {
    if (!env(name)) report("warn", "env", `${name} not set (optional, but that feature is off or uses a default)`);
  }

  for (const name of ["ZOOM_JOIN_URL", "WHATSAPP_GROUP_INVITE_URL", "SPRINT_WHATSAPP_INVITE_URL"]) {
    const v = env(name);
    if (v && !v.startsWith("https://")) report("fail", "env", `${name} is not an https URL`);
  }

  const keyId = env("RAZORPAY_KEY_ID");
  if (keyId && !keyId.startsWith("rzp_live_")) report("fail", "razorpay", "RAZORPAY_KEY_ID is not a live key (rzp_live_…)");
  if (keyId && env("NEXT_PUBLIC_RAZORPAY_KEY_ID") !== keyId) {
    report("fail", "razorpay", "NEXT_PUBLIC_RAZORPAY_KEY_ID differs from RAZORPAY_KEY_ID: checkout would open on the wrong account");
  }
  const clerkSk = env("CLERK_SECRET_KEY");
  if (clerkSk && !clerkSk.startsWith("sk_live_")) report("fail", "clerk", "CLERK_SECRET_KEY is not a live key (sk_live_…)");
  const clerkPk = env("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY");
  if (clerkPk && !clerkPk.startsWith("pk_live_")) report("fail", "clerk", "Clerk publishable key is not a live key (pk_live_…)");

  for (const name of ["E2E_BYPASS_CLERK", "NEXT_PUBLIC_E2E_BYPASS"]) {
    if (env(name)) report("fail", "env", `${name} is set: production would skip sign-in`);
  }
  if (!env("UNSUBSCRIBE_SECRET")) {
    report("info", "env", "UNSUBSCRIBE_SECRET not set; unsubscribe links are signed with ADMIN_SECRET");
  }
}

function checkConstants() {
  const now = new Date();
  report("info", "code", `SPRINT_ENROLLMENT_OPEN in this checkout: ${SPRINT_CONFIG.enrollmentOpen}`);

  if (/cohort[-_\s]?0?1\b/i.test(SPRINT_COHORT_WHATSAPP.name)) {
    report("fail", "code", `SPRINT_COHORT_WHATSAPP.name is still "${SPRINT_COHORT_WHATSAPP.name}"; point it at the Cohort 2 group`);
  } else {
    report("pass", "code", `Cohort WhatsApp group: ${SPRINT_COHORT_WHATSAPP.name}`);
  }

  const ends = earlyAccessEndsAt();
  if (!ends) report("info", "code", "Waitlist early access is off");
  else if (ends <= now) report("warn", "code", `Waitlist early access ended ${formatEarlyAccessEnd()}; checkout opens to everyone at once`);
  else report("pass", "code", `Waitlist early access until ${formatEarlyAccessEnd()}`);

  const first = new Date(COHORT_2_SPRINTS[0].startIso);
  if (first <= now) report("fail", "code", "Sprint 1's first class is in the past");
}

async function checkDatabase() {
  const dir = join(__dirname, "..", "prisma", "migrations");
  const local = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  const applied = await prisma.$queryRaw<{ migration_name: string }[]>`
    SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
  const appliedSet = new Set(applied.map((r) => r.migration_name));
  const pending = local.filter((m) => !appliedSet.has(m));
  if (pending.length) report("fail", "database", `Migrations not applied (run npm run db:deploy): ${pending.join(", ")}`);
  else report("pass", "database", `All ${local.length} migrations applied`);

  const rows = await prisma.sprint.findMany({
    where: { slug: { in: [...COHORT_2_SPRINTS.map((s) => s.slug), COHORT_1_SPRINT_SLUG] } },
  });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));

  for (const s of COHORT_2_SPRINTS) {
    const row = bySlug.get(s.slug);
    if (!row) {
      report("fail", "database", `No Sprint row for ${s.slug} (run npm run db:seed against production)`);
      continue;
    }
    const problems: string[] = [];
    if (row.priceInPaise !== SPRINT_PRICE_IN_PAISE) problems.push(`price ${row.priceInPaise} ≠ ${SPRINT_PRICE_IN_PAISE}`);
    if (row.startDate.toISOString() !== s.startIso) problems.push(`start ${row.startDate.toISOString()} ≠ ${s.startIso}`);
    if (row.endDate.toISOString() !== s.endIso) problems.push(`end ${row.endDate.toISOString()} ≠ ${s.endIso}`);
    if (row.seatsFilled >= row.seatsTotal) problems.push("no seats left");
    const isOnSale = s.slug === SPRINT_CONFIG.slug;
    if (isOnSale && !row.isActive) problems.push("isActive is false, so /sprint can't sell it");
    if (problems.length) report(isOnSale ? "fail" : "warn", "database", `Sprint ${s.number}: ${problems.join("; ")}`);
    else report("pass", "database", `Sprint ${s.number}: ${row.seatsTotal - row.seatsFilled}/${row.seatsTotal} seats, ${row.isActive ? "on sale" : "not on sale yet"}`);
  }

  const c1 = bySlug.get(COHORT_1_SPRINT_SLUG);
  if (c1?.isActive) report("warn", "database", "Cohort 1 sprint row is still isActive");

  const total = await prisma.waitlistEntry.count({ where: { cohort: COHORT_2.slug } });
  if (pending.length) {
    // The unsubscribe and launch-email columns arrive with a pending migration.
    report("info", "waitlist", `${total} entries`);
    return;
  }
  const [unsubscribed, launchSent] = await Promise.all([
    prisma.waitlistEntry.count({ where: { cohort: COHORT_2.slug, unsubscribedAt: { not: null } } }),
    prisma.waitlistEntry.count({ where: { cohort: COHORT_2.slug, launchEmailSentAt: { not: null } } }),
  ]);
  report("info", "waitlist", `${total} entries, ${unsubscribed} unsubscribed, ${launchSent} sent the launch email`);
}

async function checkServices() {
  const keyId = env("RAZORPAY_KEY_ID");
  const keySecret = env("RAZORPAY_KEY_SECRET");
  if (keyId && keySecret) {
    try {
      await new Razorpay({ key_id: keyId, key_secret: keySecret }).orders.all({ count: 1 });
      report("pass", "razorpay", "API keys accepted");
    } catch (err) {
      report("fail", "razorpay", `API rejected the keys: ${describe(err)}`);
    }
  }

  if (env("AGENTMAIL_API_KEY")) {
    try {
      await verifyConnection();
      report("pass", "email", `AgentMail inbox reachable`);
    } catch (err) {
      report("fail", "email", `AgentMail: ${describe(err)}`);
    }
  }

  if (env("WHATSAPP_HUB_URL")) {
    try {
      const { ok } = await pingWhatsAppHub();
      report(ok ? "pass" : "warn", "whatsapp", ok ? "Hub healthy" : "Hub health check failed (opt-ins are best-effort)");
    } catch (err) {
      report("warn", "whatsapp", `Hub unreachable: ${describe(err)}`);
    }
  }
}

async function checkLiveSite() {
  try {
    const page = await fetch(`${SITE_CONFIG.url}${SPRINT_CONFIG.href}`);
    report(page.ok ? "pass" : "fail", "site", `${SPRINT_CONFIG.href} returned ${page.status}`);

    const seats = await fetch(`${SITE_CONFIG.url}/api/sprint/seats?slug=${SPRINT_CONFIG.slug}`);
    const body = (await seats.json().catch(() => null)) as { success?: boolean; data?: { remaining: number } } | null;
    if (body?.success) report("pass", "site", `Live seats API: ${body.data?.remaining} remaining`);
    else report("fail", "site", `Live seats API has no row for ${SPRINT_CONFIG.slug} (status ${seats.status})`);

    // 409 = closed; 401 (anonymous caller got past the switch) = taking orders.
    const enroll = await fetch(`${SITE_CONFIG.url}/sprint/enroll`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (enroll.status !== 401 && enroll.status !== 409) {
      report("fail", "site", `POST /sprint/enroll returned ${enroll.status}; expected 409 (closed) or 401 (open)`);
      return;
    }
    const open = enroll.status === 401;
    report("info", "site", `Live checkout is ${open ? "OPEN" : "closed"} (POST /sprint/enroll → ${enroll.status})`);
    if (open !== SPRINT_CONFIG.enrollmentOpen) {
      report("info", "site", "The live site and this checkout disagree on SPRINT_ENROLLMENT_OPEN (expected before you deploy the switch)");
    }
  } catch (err) {
    report("fail", "site", `Couldn't reach ${SITE_CONFIG.url}: ${describe(err)}`);
  }
}

function describe(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "error" in err) return JSON.stringify((err as { error: unknown }).error);
  return String(err);
}

const MANUAL = [
  `Razorpay dashboard → Webhooks: ${SITE_CONFIG.url}/sprint/webhook (or /api/webhooks/razorpay), event payment.captured, secret = RAZORPAY_WEBHOOK_SECRET`,
  "SPRINT_WHATSAPP_INVITE_URL opens the Cohort 2 group, not Cohort 1's",
  "Something calls /api/admin/checkout-reminders hourly with Bearer CRON_SECRET",
  "Send yourself the launch email first: tsx scripts/send-launch-email.ts --test <you>",
];

async function main() {
  checkEnv();
  checkConstants();
  await Promise.all([
    checkDatabase().catch((err) => report("fail", "database", describe(err))),
    checkServices(),
    checkLiveSite(),
  ]);

  const icon: Record<Status, string> = { pass: "PASS", warn: "WARN", fail: "FAIL", info: "info" };
  const order: Status[] = ["fail", "warn", "pass", "info"];
  results.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  for (const r of results) console.log(`${icon[r.status]}  [${r.area}] ${r.message}`);

  console.log("\nCheck by hand:");
  for (const item of MANUAL) console.log(`  - ${item}`);

  const fails = results.filter((r) => r.status === "fail").length;
  const warns = results.filter((r) => r.status === "warn").length;
  console.log(`\n${fails} failed, ${warns} warnings.`);
  if (fails) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
