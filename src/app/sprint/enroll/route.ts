import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { ApiResponse } from "@/lib/api-response";
import { COHORT_2, SPRINT_CONFIG } from "@/lib/constants";
import { getSprintSeatCounts } from "@/lib/sprint-seats";
import {
  resolveEnrollmentAttribution,
  type WaitlistAttribution,
} from "@/lib/enrollment-attribution";
import { normalizePartnerSlug } from "@/lib/partner";
import { REFERRAL_CODE_PATTERN } from "@/lib/waitlist-referral";
import { earlyAccessDeniedMessage, isWaitlistEarlyAccess } from "@/lib/early-access";

const attr = z.string().trim().max(200).optional().catch(undefined);

const schema = z.object({
  sprintSlug: z.string().default(SPRINT_CONFIG.slug),
  /** Best-effort, like the waitlist: a malformed value is dropped, never a 400. */
  attribution: z
    .object({
      utmSource: attr,
      utmMedium: attr,
      utmCampaign: attr,
      referrer: attr,
      landingPath: attr,
      ref: attr,
      partner: attr,
      partnerAt: attr,
    })
    .optional()
    .catch(undefined),
});

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return null;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

/** Razorpay receipt max length is 40; Clerk user IDs make longer strings fail validation. */
function createSprintReceipt() {
  return `spr_${Date.now().toString(36)}`;
}

export async function POST(req: Request) {
  // Stops new orders only. Payments on orders already open still confirm through
  // the webhook and confirm-payment routes.
  if (!SPRINT_CONFIG.enrollmentOpen) {
    return NextResponse.json<ApiResponse<null>>(
      {
        success: false,
        error: `Enrolment is closed. ${COHORT_2.name} opens ${COHORT_2.launchWeekend}.`,
      },
      { status: 409 }
    );
  }

  const userId =
    process.env.E2E_BYPASS_CLERK === "1"
      ? null
      : (await auth()).userId;

  if (!userId) {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: "Invalid input" },
      { status: 400 }
    );
  }

  const { sprintSlug } = parsed.data;
  const user =
    process.env.E2E_BYPASS_CLERK === "1" ? null : await currentUser();

  const sprint = await prisma.sprint.findFirst({
    where: { slug: sprintSlug, isActive: true },
  });
  if (!sprint) {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: "Sprint not found or inactive" },
      { status: 404 }
    );
  }

  const seats = await getSprintSeatCounts(sprintSlug);
  if (!seats || seats.remaining <= 0) {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: "No seats remaining" },
      { status: 400 }
    );
  }

  const existing = await prisma.sprintEnrollment.findFirst({
    where: { userId, sprintId: sprint.id, status: "PAID" },
  });
  if (existing) {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: "Already enrolled in this sprint" },
      { status: 400 }
    );
  }

  const rzp = getRazorpay();
  if (!rzp) {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: "Payment provider not configured" },
      { status: 500 }
    );
  }

  const email = user?.emailAddresses[0]?.emailAddress ?? "";
  // Every verified address on the account, so a waitlister who signs in with a
  // second email still matches their entry.
  const verifiedEmails = (user?.emailAddresses ?? [])
    .filter((a) => a.verification?.status === "verified")
    .map((a) => a.emailAddress.toLowerCase());
  const sent = parsed.data.attribution ?? {};
  // partnerAt is never stored; the server decides credit, not the browser's clock.
  const checkoutAttribution = {
    partner: normalizePartnerSlug(sent.partner),
    utmSource: sent.utmSource || undefined,
    utmMedium: sent.utmMedium || undefined,
    utmCampaign: sent.utmCampaign || undefined,
    referrer: sent.referrer || undefined,
    landingPath: sent.landingPath || undefined,
    referredBy:
      sent.ref && REFERRAL_CODE_PATTERN.test(sent.ref) ? sent.ref : undefined,
  };

  const lookupEmails = Array.from(
    new Set([email.toLowerCase(), ...verifiedEmails].filter(Boolean))
  );
  const earlyAccess = isWaitlistEarlyAccess();

  // Partner credit follows the buyer across devices through their waitlist
  // entry. Outside early access the lookup must never block an order.
  let waitlist: WaitlistAttribution | null = null;
  let waitlistLookupFailed = false;
  if (lookupEmails.length > 0) {
    try {
      waitlist = await prisma.waitlistEntry.findFirst({
        where: { cohort: COHORT_2.slug, email: { in: lookupEmails } },
        orderBy: { createdAt: "asc" },
        select: {
          partner: true,
          utmSource: true,
          utmMedium: true,
          utmCampaign: true,
          referrer: true,
          landingPath: true,
          referredBy: true,
        },
      });
    } catch (err) {
      waitlistLookupFailed = true;
      console.error("[Sprint enroll] Waitlist attribution lookup failed:", err);
    }
  }

  // Waitlist early access: until COHORT_2.earlyAccessEndsIso only waitlisters
  // can buy. A failed lookup lets the order through rather than turning a
  // waitlister away on a database blip.
  if (earlyAccess && !waitlist && !waitlistLookupFailed) {
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: earlyAccessDeniedMessage() },
      { status: 403 }
    );
  }

  const attribution = resolveEnrollmentAttribution(checkoutAttribution, waitlist);

  try {
    const order = await rzp.orders.create({
      amount: sprint.priceInPaise,
      currency: "INR",
      receipt: createSprintReceipt(),
      notes: {
        sprintId: sprint.id,
        userId,
        sprintSlug,
        ...(attribution.partner ? { partner: attribution.partner } : {}),
      },
    });

    await prisma.sprintEnrollment.create({
      data: {
        sprintId: sprint.id,
        userId,
        email,
        name: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
        phone: user?.phoneNumbers[0]?.phoneNumber ?? null,
        razorpayOrderId: order.id,
        amountInPaise: sprint.priceInPaise,
        status: "PENDING",
        ...attribution,
      },
    });

    return NextResponse.json<
      ApiResponse<{ orderId: string; amount: number; currency: string }>
    >({
      success: true,
      data: {
        orderId: order.id,
        amount: sprint.priceInPaise,
        currency: "INR",
      },
    });
  } catch (err) {
    console.error("[Sprint enroll] Order creation failed:", err);
    return NextResponse.json<ApiResponse<null>>(
      { success: false, error: "Failed to create payment order" },
      { status: 500 }
    );
  }
}
