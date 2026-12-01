import { SPRINT_CONFIG } from "../src/lib/constants";
import { PrismaClient } from "@prisma/client";
import { normalizePartnerSlug } from "../src/lib/partner";
import { creditEnrollmentToPartner } from "../src/lib/partner-credit";
import { markSprintEnrollmentPaidManually } from "../src/lib/sprint-payment";
import { getSprintSeatCounts } from "../src/lib/sprint-seats";

const prisma = new PrismaClient();

/** Defaults to the sprint on sale. Set SPRINT_SLUG to work on another run. */
const SPRINT_SLUG = process.env.SPRINT_SLUG ?? SPRINT_CONFIG.slug;

const USAGE =
  "Usage: npx tsx scripts/mark-sprint-manual-paid.ts <email> [note] [--partner=<slug>]";

// --partner is pulled out first so the positional email and note keep working.
const rawArgs = process.argv.slice(2);
const partnerFlag = rawArgs.find((a) => a.startsWith("--partner="));
const positional = rawArgs.filter((a) => !a.startsWith("--partner="));

const email = positional[0];
const note = positional[1] ?? "Manual payment";
const partner = partnerFlag
  ? normalizePartnerSlug(partnerFlag.slice("--partner=".length))
  : undefined;

if (!email) {
  console.error(USAGE);
  process.exit(1);
}

if (partnerFlag && !partner) {
  console.error(`Invalid --partner slug. ${USAGE}`);
  process.exit(1);
}

async function main() {
  const enrollment = await prisma.sprintEnrollment.findFirst({
    where: {
      email: { equals: email, mode: "insensitive" },
      sprint: { slug: SPRINT_SLUG },
      status: { not: "PAID" },
    },
    orderBy: { enrolledAt: "asc" },
    select: { id: true, email: true, name: true, status: true },
  });

  if (!enrollment) {
    const paid = await prisma.sprintEnrollment.findFirst({
      where: {
        email: { equals: email, mode: "insensitive" },
        sprint: { slug: SPRINT_SLUG },
        status: "PAID",
      },
      select: { id: true, email: true, name: true },
    });

    if (paid) {
      console.log(JSON.stringify({ message: "Already paid", enrollment: paid }, null, 2));
      return;
    }

    throw new Error(`No pending enrollment found for ${email}`);
  }

  const result = await markSprintEnrollmentPaidManually(enrollment.id, note);
  const credit = partner
    ? await creditEnrollmentToPartner({
        enrollmentId: enrollment.id,
        partner,
        note: "credited at manual payment",
      })
    : undefined;
  const seats = await getSprintSeatCounts(SPRINT_SLUG);

  console.log(
    JSON.stringify(
      {
        enrollment,
        result,
        ...(credit ? { credit } : {}),
        seats,
      },
      null,
      2
    )
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
