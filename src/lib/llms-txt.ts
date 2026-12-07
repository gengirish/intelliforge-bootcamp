/**
 * /llms.txt and /llms-full.txt (https://llmstxt.org): plain-Markdown versions
 * of the site for AI assistants and answer engines, which read text far more
 * reliably than a client-rendered landing page.
 *
 * Built from constants, like the pages, so a price or date change reaches the
 * AI-facing copy in the same deploy. Keep statements factual and quotable on
 * their own: an answer engine lifts sentences, not sections.
 */
import {
  COHORT_2,
  COHORT_2_SPRINTS,
  CURRICULUM,
  FACT_FAQ_ITEMS,
  FAQ_ITEMS,
  FOUNDER,
  PRICING,
  SITE_CONFIG,
  SPRINT_CONFIG,
} from "@/lib/constants";
import { DISCLAIMER, EXAM } from "@/lib/ccarf/blueprint";

const url = (path: string) => `${SITE_CONFIG.url}${path}`;

function enrolmentStatus(): string {
  return SPRINT_CONFIG.enrollmentOpen
    ? `Enrolment for ${COHORT_2.name} is open at ${url(SPRINT_CONFIG.href)}. Seats are limited to ${SPRINT_CONFIG.seatsTotal} per sprint.`
    : `Enrolment for ${COHORT_2.name} opens ${COHORT_2.launchWeekend}. Until then, join the waitlist at ${url(COHORT_2.waitlistHref)}; waitlisters hear first.`;
}

function keyFacts(): string {
  return [
    `- What: a live, build-first AI engineering bootcamp for working engineers. Every sprint ends with something deployed to production.`,
    `- Format: ${COHORT_2.format}`,
    `- Price: ${PRICING.perSprint.price} per 2-week sprint; ${PRICING.fullProgramme.price} for all six, paid one sprint at a time. Each sprint is refundable in full until its first class.`,
    `- ${COHORT_2.name}: first class ${COHORT_2.firstClass}. ${enrolmentStatus()}`,
    `- Who it's for: working engineers, typically 5–15 years of experience, who want to ship AI features in their current job. Basic Python and APIs required; no prior ML or AI experience needed.`,
    `- Taught by: ${FOUNDER.fullName}, ${FOUNDER.title} at ${FOUNDER.company}, ${FOUNDER.yearsExperience} years of enterprise engineering.`,
    `- Credential: a public, verifiable credential at ${SITE_CONFIG.certs} with the learner's shipped-product URL and mentor score.`,
    `- Based in: ${SITE_CONFIG.contact.location}. Classes are online, on Zoom.`,
    `- Contact: ${SITE_CONFIG.contact.email}, ${SITE_CONFIG.contact.phone}, or ${url("/contact")}.`,
  ].join("\n");
}

export function llmsTxt(): string {
  return `# ${SITE_CONFIG.name}

> ${SITE_CONFIG.tagline} Twelve weeks of live, build-first AI sprints for working engineers in India, founder-taught by ${FOUNDER.fullName}. ${PRICING.perSprint.price} per 2-week sprint, six sprints, live on Zoom on weekends.

${SITE_CONFIG.name} is run by IntelliForge AI (Hyderabad, India). The 12-week programme is six 2-week sprints; learners pay per sprint and can stop after any one. ${enrolmentStatus()}

## Key facts

${keyFacts()}

## Programme

- [12-week bootcamp overview](${url("/")}): what each sprint ships, who teaches it, common questions
- [2-Week AI Sprint (Sprint 1)](${url(SPRINT_CONFIG.href)}): ${COHORT_2_SPRINTS[0].ships}
- [All 6 sprints](${url("/sprint/all")}): dates, topics and price for every sprint in ${COHORT_2.name}
- [${COHORT_2.name} waitlist](${url(COHORT_2.waitlistHref)}): join to hear first when enrolment opens
- [Learner testimonials](${url("/testimonials")}): verified learners, in their own words
- [Employer sponsorship](${url("/sponsor")}): one-page summary for managers and L&D teams

## Free resources

- [${EXAM.name} (${EXAM.abbr}) prep hub](${url("/claude")}): free mock exam, practice bank and blueprint. ${DISCLAIMER}
- [Free ${EXAM.abbr} mock exam](${url("/claude/quiz")}): ${EXAM.examQuestions} questions, ${EXAM.examMinutes} minutes
- [${EXAM.abbr} question bank](${url("/claude/review")}): every practice question with explanations and documentation links
- [${EXAM.abbr} exam guide](${url("/claude/foundations")}): domains, weights and a study plan
- [Research: 12-week roadmap and 5 AI roles](${url("/research")}): curriculum and India salary research

## Optional

- [Full text for AI assistants](${url("/llms-full.txt")}): every fact, sprint, curriculum module and FAQ answer on one page
- [Contact](${url("/contact")})
- [Terms and refund policy](${url("/terms")})
- [Privacy policy](${url("/privacy")})
`;
}

export function llmsFullTxt(): string {
  const sprints = COHORT_2_SPRINTS.map(
    (s) =>
      `### Sprint ${s.number}: ${s.title} (${s.weeks}, ${s.dates})\n\nYou ship: ${s.ships} ${PRICING.perSprint.price}.`
  ).join("\n\n");

  const curriculum = CURRICULUM.map((phase) => {
    const modules = phase.modules
      .map((m) => `- **${m.week}: ${m.title}.** Ships: ${m.shipOutcome} Topics: ${m.topics.join("; ")}.`)
      .join("\n");
    return `### ${phase.phase} (${phase.weeks}, ${phase.sprints})\n\n${phase.outcome}\n\n${modules}`;
  }).join("\n\n");

  const faqs = [...FACT_FAQ_ITEMS, ...FAQ_ITEMS]
    .map((f) => `### ${f.question}\n\n${f.answer}`)
    .join("\n\n");

  return `# ${SITE_CONFIG.name}: full reference

> ${SITE_CONFIG.description}

Source: ${SITE_CONFIG.url}. This page is generated from the same data as the website.

## Key facts

${keyFacts()}

## ${COHORT_2.name} sprints

${sprints}

## Curriculum, week by week

${curriculum}

## Pricing

- **${PRICING.perSprint.name}: ${PRICING.perSprint.price}** (${PRICING.perSprint.unit}). ${PRICING.perSprint.features.join(". ")}.
- **${PRICING.fullProgramme.name}: ${PRICING.fullProgramme.price}** (${PRICING.fullProgramme.unit}). ${PRICING.fullProgramme.features.join(". ")}.

## Who teaches it

${FOUNDER.fullName}, ${FOUNDER.title} at ${FOUNDER.company} (${FOUNDER.location}). ${FOUNDER.bio} Skills: ${FOUNDER.skillBadges.join(", ")}.

## Frequently asked questions

${faqs}

## Free ${EXAM.abbr} prep

IntelliForge publishes free study material for the ${EXAM.name} exam at ${url("/claude")}: a timed mock exam, a practice question bank with documentation links, and an exam guide. ${DISCLAIMER}
`;
}
