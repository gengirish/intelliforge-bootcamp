/**
 * schema.org JSON-LD for search engines and AI answer engines.
 *
 * Every value is read from constants, so prices, dates and copy here can't
 * drift from what the page shows. Nodes link to each other by @id, so a page
 * only needs to emit the nodes it adds; the Organization, WebSite and founder
 * nodes are emitted once, by the root layout.
 *
 * Google only honours FAQPage markup whose questions are visible on the page,
 * so pass faqPage() exactly the items the page renders.
 */
import {
  COHORT_2,
  COHORT_2_SPRINTS,
  FOUNDER,
  PRICING,
  SITE_CONFIG,
  SPRINT_CONFIG,
  SPRINT_PRICE_IN_PAISE,
} from "@/lib/constants";

type Node = Record<string, unknown>;

const SITE = SITE_CONFIG.url;

export const IDS = {
  organization: `${SITE}/#organization`,
  website: `${SITE}/#website`,
  founder: `${SITE}/#founder`,
  bootcamp: `${SITE}/#bootcamp`,
} as const;

const PRICE = (SPRINT_PRICE_IN_PAISE / 100).toFixed(2);

/** "2027-01-09T02:00:00.000Z" -> "2027-01-09" (IST date of a 7:30 AM class). */
const isoDate = (iso: string) => iso.slice(0, 10);

const ref = (id: string) => ({ "@id": id });

export function organization(): Node {
  return {
    "@type": "EducationalOrganization",
    "@id": IDS.organization,
    name: "IntelliForge AI",
    alternateName: SITE_CONFIG.name,
    url: SITE,
    logo: `${SITE}/icon-512.png`,
    image: `${SITE}/og-sprint.png`,
    description: SITE_CONFIG.description,
    email: SITE_CONFIG.contact.email,
    telephone: SITE_CONFIG.contact.phone,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Hyderabad",
      addressRegion: "Telangana",
      addressCountry: "IN",
    },
    founder: ref(IDS.founder),
    sameAs: [SITE_CONFIG.mainSite, SITE_CONFIG.social.linkedin],
  };
}

export function website(): Node {
  return {
    "@type": "WebSite",
    "@id": IDS.website,
    name: SITE_CONFIG.name,
    url: SITE,
    description: SITE_CONFIG.tagline,
    inLanguage: "en-IN",
    publisher: ref(IDS.organization),
  };
}

export function founder(): Node {
  return {
    "@type": "Person",
    "@id": IDS.founder,
    name: FOUNDER.fullName,
    jobTitle: FOUNDER.title,
    description: FOUNDER.bio,
    worksFor: ref(IDS.organization),
    homeLocation: { "@type": "Place", name: FOUNDER.location },
    knowsAbout: FOUNDER.skillBadges.flatMap((b) => b.split(" · ")),
  };
}

function offer(url: string): Node {
  return {
    "@type": "Offer",
    category: "Paid",
    price: PRICE,
    priceCurrency: "INR",
    url,
    availability: SPRINT_CONFIG.enrollmentOpen
      ? "https://schema.org/InStock"
      : "https://schema.org/PreOrder",
    seller: ref(IDS.organization),
  };
}

type Sprint = (typeof COHORT_2_SPRINTS)[number];

function sprintInstance(sprint: Sprint): Node {
  return {
    "@type": "CourseInstance",
    name: `Sprint ${sprint.number}: ${sprint.title} (${COHORT_2.name})`,
    description: sprint.ships,
    courseMode: "Online",
    location: { "@type": "VirtualLocation", url: SITE },
    startDate: isoDate(sprint.startIso),
    endDate: isoDate(sprint.endIso),
    inLanguage: "en",
    instructor: ref(IDS.founder),
    courseSchedule: {
      "@type": "Schedule",
      repeatFrequency: "P1W",
      byDay: ["https://schema.org/Saturday", "https://schema.org/Sunday"],
      startTime: "07:30",
      endTime: "10:00",
      scheduleTimezone: "Asia/Kolkata",
      duration: "PT2H30M",
      startDate: isoDate(sprint.startIso),
      endDate: isoDate(sprint.endIso),
    },
    offers: offer(`${SITE}${sprint.slug === SPRINT_CONFIG.slug ? SPRINT_CONFIG.href : "/sprint/all"}`),
  };
}

const COMMON_COURSE = {
  provider: ref(IDS.organization),
  inLanguage: "en",
  educationalLevel: "Intermediate",
  isAccessibleForFree: false,
  coursePrerequisites: "Comfortable with basic Python and calling APIs. No prior ML or AI experience needed.",
  audience: {
    "@type": "Audience",
    audienceType: "Working software engineers in India with 5–15 years of experience",
  },
};

/** The 12-week bootcamp: six sprints, each a CourseInstance with its own dates and offer. */
export function bootcampCourse(): Node {
  return {
    "@type": "Course",
    "@id": IDS.bootcamp,
    name: `${SITE_CONFIG.name} — 12 weeks, 6 sprints`,
    description: `${SITE_CONFIG.tagline} ${COHORT_2.format} ${PRICING.perSprint.price} per sprint, ${PRICING.fullProgramme.price} for all six, paid one sprint at a time.`,
    url: SITE,
    ...COMMON_COURSE,
    timeRequired: "P12W",
    teaches: COHORT_2_SPRINTS.map((s) => s.title),
    educationalCredentialAwarded: {
      "@type": "EducationalOccupationalCredential",
      name: "IntelliForge verifiable shipped-product credential",
      credentialCategory: "certificate",
      url: SITE_CONFIG.certs,
    },
    offers: offer(`${SITE}/sprint/all`),
    hasCourseInstance: COHORT_2_SPRINTS.map(sprintInstance),
  };
}

/** The sprint /sprint sells, as a course in its own right and part of the bootcamp. */
export function sprintCourse(sprint: Sprint = COHORT_2_SPRINTS[0]): Node {
  return {
    "@type": "Course",
    "@id": `${SITE}${SPRINT_CONFIG.href}#course`,
    name: `${SPRINT_CONFIG.name} — Sprint ${sprint.number}: ${sprint.title}`,
    description: `${sprint.ships} Two weeks, live on Zoom every Saturday and Sunday, 7:30–10 AM IST. ${SPRINT_CONFIG.priceDisplay}. ${SPRINT_CONFIG.seatsTotal} seats.`,
    url: `${SITE}${SPRINT_CONFIG.href}`,
    ...COMMON_COURSE,
    timeRequired: "P2W",
    isPartOf: ref(IDS.bootcamp),
    offers: offer(`${SITE}${SPRINT_CONFIG.href}`),
    hasCourseInstance: [sprintInstance(sprint)],
  };
}

export function faqPage(items: readonly { question: string; answer: string }[], path: string): Node {
  return {
    "@type": "FAQPage",
    "@id": `${SITE}${path}#faq`,
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function breadcrumbs(trail: { name: string; path: string }[]): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: `${SITE}${crumb.path}`,
    })),
  };
}

/**
 * A free study resource (the /claude prep pages). The description must carry
 * the "not affiliated" disclaimer so an AI summary can't present it as official.
 */
export function learningResource(opts: {
  path: string;
  name: string;
  description: string;
  type: "LearningResource" | "Quiz";
  about: string;
}): Node {
  return {
    "@type": opts.type,
    "@id": `${SITE}${opts.path}#resource`,
    name: opts.name,
    description: opts.description,
    url: `${SITE}${opts.path}`,
    about: { "@type": "Thing", name: opts.about },
    isAccessibleForFree: true,
    inLanguage: "en",
    learningResourceType: opts.type === "Quiz" ? "Practice exam" : "Study guide",
    educationalLevel: "Intermediate",
    author: ref(IDS.organization),
    publisher: ref(IDS.organization),
  };
}

/** Wraps nodes in one @graph document for a single <script> tag. */
export function graph(...nodes: Node[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
