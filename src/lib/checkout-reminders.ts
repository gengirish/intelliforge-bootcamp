import Razorpay from "razorpay";
import { prisma } from "@/lib/prisma";
import { SPRINT_CONFIG, findCohort2Sprint, SITE_CONFIG } from "@/lib/constants";
import { sendCheckoutReminder } from "@/lib/email";

/**
 * One reminder email to buyers whose sprint checkout didn't complete.
 *
 * An order qualifies when it has been PENDING for at least MIN_AGE (time for
 * the webhook and client confirm to land) and at most MAX_AGE (older than that
 * and a reminder is noise), its sprint is still on sale, and nobody has been
 * reminded about it yet. Before emailing, Razorpay is asked whether the order
 * has a captured or authorised payment, so a buyer whose confirmation is just
 * late is never told they didn't pay. Each buyer gets at most one reminder per
 * sprint, however many orders they opened.
 */

const MIN_AGE_MS = 60 * 60 * 1000; // 1 hour
const MAX_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours
/** Caps one run, so a cron call stays well inside a function's time limit. */
const MAX_PER_RUN = 50;

export type ReminderOutcome =
  | { orderId: string; result: "sent" }
  | { orderId: string; result: "skipped"; reason: string }
  | { orderId: string; result: "error"; error: string };

export type ReminderRun = {
  dryRun: boolean;
  considered: number;
  outcomes: ReminderOutcome[];
};

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

export async function sendCheckoutReminders(
  options: { dryRun?: boolean; now?: Date } = {}
): Promise<ReminderRun> {
  const dryRun = options.dryRun ?? false;
  const now = options.now ?? new Date();

  if (!SPRINT_CONFIG.enrollmentOpen) {
    return { dryRun, considered: 0, outcomes: [] };
  }

  const rzp = getRazorpay();
  if (!rzp) {
    throw new Error("Razorpay is not configured; can't check orders before reminding.");
  }

  const candidates = await prisma.sprintEnrollment.findMany({
    where: {
      status: "PENDING",
      reminderSentAt: null,
      email: { not: "" },
      enrolledAt: {
        lte: new Date(now.getTime() - MIN_AGE_MS),
        gte: new Date(now.getTime() - MAX_AGE_MS),
      },
      sprint: { isActive: true },
    },
    orderBy: { enrolledAt: "desc" },
    take: MAX_PER_RUN,
    include: { sprint: { select: { id: true, slug: true } } },
  });

  const outcomes: ReminderOutcome[] = [];
  // userId+sprint pairs handled this run, so retried orders send one email.
  const handled = new Set<string>();

  for (const order of candidates) {
    const orderId = order.razorpayOrderId;
    const buyerKey = `${order.userId}:${order.sprintId}`;
    const sprint = findCohort2Sprint(order.sprint.slug);

    if (!sprint) {
      outcomes.push({ orderId, result: "skipped", reason: "not a Cohort 2 sprint" });
      continue;
    }
    if (handled.has(buyerKey)) {
      outcomes.push({ orderId, result: "skipped", reason: "buyer already handled this run" });
      continue;
    }
    handled.add(buyerKey);

    try {
      // Paid since (on another order), or already reminded on another order.
      const sibling = await prisma.sprintEnrollment.findFirst({
        where: {
          sprintId: order.sprintId,
          OR: [{ userId: order.userId }, { email: order.email }],
          AND: [{ OR: [{ status: "PAID" }, { reminderSentAt: { not: null } }] }],
        },
        select: { status: true },
      });
      if (sibling) {
        outcomes.push({
          orderId,
          result: "skipped",
          reason: sibling.status === "PAID" ? "buyer has paid" : "buyer already reminded",
        });
        continue;
      }

      const payments = await rzp.orders.fetchPayments(orderId);
      const inFlight = payments.items.find(
        (p) => p.status === "captured" || p.status === "authorized"
      );
      if (inFlight) {
        // Money moved but our row hasn't caught up: leave it to the webhook or
        // scripts/reconcile-sprint-payments.ts, and never send "you didn't pay".
        outcomes.push({ orderId, result: "skipped", reason: `payment ${inFlight.status}` });
        continue;
      }

      if (dryRun) {
        outcomes.push({ orderId, result: "skipped", reason: "dry run: would send" });
        continue;
      }

      // Claim the order first, so an overlapping run can't double-send.
      const claimed = await prisma.sprintEnrollment.updateMany({
        where: { id: order.id, reminderSentAt: null, status: "PENDING" },
        data: { reminderSentAt: now },
      });
      if (claimed.count === 0) {
        outcomes.push({ orderId, result: "skipped", reason: "claimed by another run" });
        continue;
      }

      try {
        await sendCheckoutReminder({
          name: order.name,
          email: order.email,
          sprintNumber: sprint.number,
          sprintTitle: sprint.title,
          firstClass: sprint.firstClass,
          resumeUrl:
            sprint.slug === SPRINT_CONFIG.slug
              ? `${SITE_CONFIG.url}${SPRINT_CONFIG.href}`
              : `${SITE_CONFIG.url}/sprint/all`,
        });
      } catch (err) {
        // Release the claim so the next run retries this buyer.
        await prisma.sprintEnrollment.update({
          where: { id: order.id },
          data: { reminderSentAt: null },
        });
        throw err;
      }
      outcomes.push({ orderId, result: "sent" });
    } catch (err) {
      outcomes.push({
        orderId,
        result: "error",
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { dryRun, considered: candidates.length, outcomes };
}
