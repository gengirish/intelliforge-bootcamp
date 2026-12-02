import { NextResponse } from "next/server";
import { sendCheckoutReminders } from "@/lib/checkout-reminders";

/**
 * Sends the one abandoned-checkout reminder (src/lib/checkout-reminders.ts).
 * Meant to run hourly. GET is for a scheduler that sends
 * `Authorization: Bearer $CRON_SECRET` (Vercel cron does); POST is for an admin
 * with ADMIN_SECRET. `?dryRun=1` reports what would be sent without sending.
 */

function isAuthorized(req: Request): boolean {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : header;
  const adminSecret = process.env.ADMIN_SECRET;
  const cronSecret = process.env.CRON_SECRET;
  if (adminSecret && token === adminSecret) return true;
  if (cronSecret && token === cronSecret) return true;
  return false;
}

async function handle(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const dryRun = new URL(req.url).searchParams.get("dryRun") === "1";
  try {
    const run = await sendCheckoutReminders({ dryRun });
    const sent = run.outcomes.filter((o) => o.result === "sent").length;
    const errors = run.outcomes.filter((o) => o.result === "error").length;
    if (errors > 0) {
      console.error("[Checkout reminders] Errors:", run.outcomes.filter((o) => o.result === "error"));
    }
    return NextResponse.json({ ok: true, sent, errors, ...run });
  } catch (err) {
    console.error("[Checkout reminders] Run failed:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Run failed" },
      { status: 500 }
    );
  }
}

export const GET = handle;
export const POST = handle;
