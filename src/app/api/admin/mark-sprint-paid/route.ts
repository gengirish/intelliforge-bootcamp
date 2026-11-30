import { NextResponse } from "next/server";
import { z } from "zod";
import { SPRINT_CONFIG } from "@/lib/constants";
import { normalizePartnerSlug } from "@/lib/partner";
import { creditEnrollmentToPartner } from "@/lib/partner-credit";
import { markSprintEnrollmentPaidManually } from "@/lib/sprint-payment";
import { getSprintSeatCounts } from "@/lib/sprint-seats";

function isAuthorized(req: Request): boolean {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : authHeader;

  const adminSecret = process.env.ADMIN_SECRET;
  if (adminSecret && token === adminSecret) return true;
  return false;
}

const schema = z.object({
  enrollmentId: z.string().min(1),
  note: z.string().optional(),
  partner: z.string().optional(),
});

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  // Validated before marking paid so a typo cannot leave a paid, uncredited sale.
  let partner: string | undefined;
  if (parsed.data.partner !== undefined) {
    partner = normalizePartnerSlug(parsed.data.partner);
    if (!partner) {
      return NextResponse.json({ error: "Invalid partner slug" }, { status: 400 });
    }
  }

  const result = await markSprintEnrollmentPaidManually(
    parsed.data.enrollmentId,
    parsed.data.note ?? "Manual payment"
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  // Payment already succeeded; a crediting failure is reported, not fatal.
  let partnerError: string | undefined;
  if (partner) {
    try {
      const credit = await creditEnrollmentToPartner({
        enrollmentId: parsed.data.enrollmentId,
        partner,
        note: "credited at manual payment",
      });
      if (!credit.ok) partnerError = credit.error;
    } catch (err) {
      partnerError = err instanceof Error ? err.message : "Crediting failed";
    }
  }

  const seats = await getSprintSeatCounts(SPRINT_CONFIG.slug);

  return NextResponse.json({
    ok: true,
    alreadyPaid: result.alreadyPaid ?? false,
    seats,
    ...(partnerError ? { partnerError } : {}),
  });
}
