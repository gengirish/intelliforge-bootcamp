import { prisma } from "@/lib/prisma";
import { normalizePartnerSlug } from "@/lib/partner";

export type CreditResult =
  | {
      ok: true;
      enrollment: {
        id: string;
        email: string;
        sprintSlug: string;
        status: string;
        partner: string | null;
        previousPartner: string | null;
      };
    }
  | { ok: false; error: string; status: 400 | 404 };

/**
 * Credit (or un-credit, with partner null) an enrolment to a partner by hand.
 * Needed for UPI/bank-transfer sales, which never pass through checkout
 * attribution, and for disputes. Touches only attribution fields and notes;
 * payment, status and seats are left alone.
 */
export async function creditEnrollmentToPartner(input: {
  enrollmentId?: string;
  email?: string;
  sprintSlug?: string;
  partner: string | null;
  note?: string;
}): Promise<CreditResult> {
  let slug: string | null = null;
  if (input.partner !== null) {
    const normalized = normalizePartnerSlug(input.partner);
    if (!normalized) return { ok: false, error: "Invalid partner slug", status: 400 };
    slug = normalized;
  }

  const select = {
    id: true,
    email: true,
    status: true,
    partner: true,
    notes: true,
    sprint: { select: { slug: true } },
  } as const;

  let enrollment;
  if (input.enrollmentId) {
    enrollment = await prisma.sprintEnrollment.findUnique({
      where: { id: input.enrollmentId },
      select,
    });
  } else if (input.email && input.sprintSlug) {
    const candidates = await prisma.sprintEnrollment.findMany({
      where: {
        email: { equals: input.email.trim().toLowerCase(), mode: "insensitive" },
        sprint: { slug: input.sprintSlug },
      },
      orderBy: { enrolledAt: "desc" },
      select,
    });
    // A paid row is the sale being credited; fall back to the latest attempt.
    enrollment = candidates.find((c) => c.status === "PAID") ?? candidates[0];
  } else {
    return {
      ok: false,
      error: "Provide enrollmentId, or email and sprintSlug",
      status: 400,
    };
  }

  if (!enrollment) return { ok: false, error: "Enrollment not found", status: 404 };

  const previous = enrollment.partner;
  const date = new Date().toISOString().slice(0, 10);
  const line =
    `[partner] ${previous ?? "none"} -> ${slug ?? "none"} (${date}, admin)` +
    (input.note?.trim() ? `: ${input.note.trim()}` : "");
  // Appended, never replaced: the notes are the history of who was credited.
  const notes = enrollment.notes ? `${enrollment.notes}\n${line}` : line;

  await prisma.sprintEnrollment.update({
    where: { id: enrollment.id },
    data: { partner: slug, attributionSource: "ADMIN", notes },
  });

  return {
    ok: true,
    enrollment: {
      id: enrollment.id,
      email: enrollment.email,
      sprintSlug: enrollment.sprint.slug,
      status: enrollment.status,
      partner: slug,
      previousPartner: previous,
    },
  };
}
