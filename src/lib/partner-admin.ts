import "server-only";
import type { Prisma } from "@prisma/client";
import { COHORT_2, COHORT_2_SPRINTS } from "@/lib/constants";
import type { AttributionSource } from "@/lib/partner";
import { prisma } from "@/lib/prisma";

const SALES_LIMIT = 500;
const SPRINT_SLUGS: string[] = COHORT_2_SPRINTS.map((s) => s.slug);

export type PartnerRow = {
  partner: string;
  signups: number;
  paid: number;
  learners: number;
  revenueInPaise: number;
  refunded: number;
  pending: number;
  lastSaleAt: Date | null;
};

export type PartnerReport = {
  rows: PartnerRow[];
  totals: Omit<PartnerRow, "partner" | "lastSaleAt">;
};

/** An order that bought a Cohort 2 sprint and was never refunded. */
const countedSale: Prisma.SprintEnrollmentWhereInput = {
  status: "PAID",
  refundedAt: null,
  sprint: { slug: { in: SPRINT_SLUGS } },
};

export async function getPartnerReport(cohortSlug: string = COHORT_2.slug): Promise<PartnerReport> {
  const [signupRows, paidRows, paidEmails, refundedRows, pendingRows] = await Promise.all([
    prisma.waitlistEntry.groupBy({
      by: ["partner"],
      where: { cohort: cohortSlug, partner: { not: null } },
      _count: { _all: true },
    }),
    prisma.sprintEnrollment.groupBy({
      by: ["partner"],
      where: { ...countedSale, partner: { not: null } },
      _count: { _all: true },
      _sum: { amountInPaise: true },
      _max: { paidAt: true },
    }),
    // Prisma cannot count distinct per group, so distinct learners are folded in JS.
    prisma.sprintEnrollment.findMany({
      where: { ...countedSale, partner: { not: null } },
      select: { partner: true, email: true },
    }),
    prisma.sprintEnrollment.groupBy({
      by: ["partner"],
      where: {
        partner: { not: null },
        sprint: { slug: { in: SPRINT_SLUGS } },
        OR: [{ status: "REFUNDED" }, { refundedAt: { not: null } }],
      },
      _count: { _all: true },
    }),
    prisma.sprintEnrollment.groupBy({
      by: ["partner"],
      where: { partner: { not: null }, status: "PENDING", sprint: { slug: { in: SPRINT_SLUGS } } },
      _count: { _all: true },
    }),
  ]);

  const rows = new Map<string, PartnerRow>();
  const row = (partner: string): PartnerRow => {
    let r = rows.get(partner);
    if (!r) {
      r = {
        partner,
        signups: 0,
        paid: 0,
        learners: 0,
        revenueInPaise: 0,
        refunded: 0,
        pending: 0,
        lastSaleAt: null,
      };
      rows.set(partner, r);
    }
    return r;
  };

  for (const g of signupRows) row(g.partner!).signups = g._count._all;
  for (const g of paidRows) {
    const r = row(g.partner!);
    r.paid = g._count._all;
    r.revenueInPaise = g._sum.amountInPaise ?? 0;
    r.lastSaleAt = g._max.paidAt;
  }
  for (const g of refundedRows) row(g.partner!).refunded = g._count._all;
  for (const g of pendingRows) row(g.partner!).pending = g._count._all;

  const emails = new Map<string, Set<string>>();
  for (const e of paidEmails) {
    const set = emails.get(e.partner!) ?? new Set<string>();
    set.add(e.email.toLowerCase());
    emails.set(e.partner!, set);
  }
  for (const [partner, set] of emails) row(partner).learners = set.size;

  const sorted = [...rows.values()].sort(
    (a, b) =>
      b.revenueInPaise - a.revenueInPaise || b.signups - a.signups || a.partner.localeCompare(b.partner)
  );

  // A learner credited to two partners counts once in the total.
  const allLearners = new Set(paidEmails.map((e) => e.email.toLowerCase()));
  const totals = sorted.reduce(
    (t, r) => ({
      signups: t.signups + r.signups,
      paid: t.paid + r.paid,
      learners: t.learners,
      revenueInPaise: t.revenueInPaise + r.revenueInPaise,
      refunded: t.refunded + r.refunded,
      pending: t.pending + r.pending,
    }),
    { signups: 0, paid: 0, learners: allLearners.size, revenueInPaise: 0, refunded: 0, pending: 0 }
  );

  return { rows: sorted, totals };
}

export type PartnerSale = {
  id: string;
  partner: string;
  paidAt: Date | null;
  name: string;
  email: string;
  sprintNumber: number | null;
  sprintTitle: string;
  amountInPaise: number;
  refunded: boolean;
  attributionSource: AttributionSource | null;
};

export async function getPartnerSales({ partner }: { partner?: string } = {}): Promise<PartnerSale[]> {
  const rows = await prisma.sprintEnrollment.findMany({
    where: {
      partner: partner ?? { not: null },
      OR: [{ status: "PAID" }, { status: "REFUNDED" }, { refundedAt: { not: null } }],
    },
    orderBy: [{ paidAt: { sort: "desc", nulls: "last" } }, { enrolledAt: "desc" }],
    take: SALES_LIMIT,
    include: { sprint: { select: { slug: true, title: true } } },
  });

  return rows.map((r) => ({
    id: r.id,
    partner: r.partner!,
    paidAt: r.paidAt,
    name: r.name,
    email: r.email,
    sprintNumber: COHORT_2_SPRINTS.find((s) => s.slug === r.sprint.slug)?.number ?? null,
    sprintTitle: r.sprint.title,
    amountInPaise: r.amountInPaise,
    refunded: r.status === "REFUNDED" || r.refundedAt !== null,
    attributionSource: r.attributionSource as AttributionSource | null,
  }));
}
