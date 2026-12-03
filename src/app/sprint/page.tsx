import { prisma } from "@/lib/prisma";
import { SPRINT_CONFIG, SPRINT_PRICE_IN_PAISE } from "@/lib/constants";
import { getSprintSeatCounts } from "@/lib/sprint-seats";
import { SprintLandingClient } from "@/components/sprint/SprintLandingClient";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbs, graph, sprintCourse } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "2-Week AI Sprint — Ship Live in 14 Days · IntelliForge AI",
  alternates: { canonical: "/sprint" },
  description:
    "Be the engineer on your team who has shipped an LLM feature. Two live AI products in 14 days — a Claude chatbot and a RAG system, deployed to production. ₹4,999 · Sprint 1 of 6, Cohort 2.",
  openGraph: {
    title: "Ship AI in the Job You Already Have",
    description:
      "Two live AI products in 14 days. Live Zoom on weekends, built for working engineers. Deployed code you can show your team and your manager.",
    images: ["/og-sprint.png"],
  },
};

export const revalidate = 30;

export default async function SprintPage() {
  let sprint = null;
  let seatCounts = null;

  try {
    [sprint, seatCounts] = await Promise.all([
      prisma.sprint.findUnique({
        where: { slug: SPRINT_CONFIG.slug },
        select: {
          priceInPaise: true,
          startDate: true,
          isActive: true,
        },
      }),
      getSprintSeatCounts(SPRINT_CONFIG.slug),
    ]);
  } catch {
    // DB unavailable at build time — use defaults
  }

  const rawSeats = seatCounts ?? {
    total: 30,
    filled: 0,
    remaining: 30,
    isActive: sprint?.isActive ?? false,
  };

  return (
    <>
      <JsonLd
        data={graph(
          sprintCourse(),
          breadcrumbs([
            { name: "Home", path: "/" },
            { name: "2-Week AI Sprint", path: "/sprint" },
          ]),
        )}
      />
      <SprintLandingClient
        remaining={rawSeats.remaining}
        seatsFilled={rawSeats.filled}
        seatsTotal={rawSeats.total}
        priceInPaise={sprint?.priceInPaise ?? SPRINT_PRICE_IN_PAISE}
        startDate={sprint?.startDate?.toISOString() ?? ""}
        isActive={seatCounts?.isActive ?? sprint?.isActive ?? false}
      />
    </>
  );
}
