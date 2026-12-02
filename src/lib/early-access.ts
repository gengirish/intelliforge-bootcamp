import { COHORT_2, SPRINT_CONFIG } from "@/lib/constants";

/**
 * Waitlist early access. When enrolment opens, checkout is limited to people on
 * the Cohort 2 waitlist until COHORT_2.earlyAccessEndsIso, then opens to all.
 * Pure and client-safe: POST /sprint/enroll enforces it, the banner displays it.
 */

export function earlyAccessEndsAt(): Date | null {
  if (!COHORT_2.earlyAccessEndsIso) return null;
  const at = new Date(COHORT_2.earlyAccessEndsIso);
  return Number.isNaN(at.getTime()) ? null : at;
}

/** True while enrolment is open but limited to waitlisters. */
export function isWaitlistEarlyAccess(now: Date = new Date()): boolean {
  const ends = earlyAccessEndsAt();
  return SPRINT_CONFIG.enrollmentOpen && ends !== null && now < ends;
}

/** "9:00 am IST, Sunday 6 December", always in IST whatever the viewer's zone. */
export function formatEarlyAccessEnd(): string | null {
  const ends = earlyAccessEndsAt();
  if (!ends) return null;
  const time = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  }).format(ends);
  const day = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(ends);
  return `${time} IST, ${day}`;
}

export function earlyAccessDeniedMessage(): string {
  const until = formatEarlyAccessEnd();
  return (
    `Until ${until}, enrolment is open only to the ${COHORT_2.name} waitlist. ` +
    "If you joined it, sign in with the email you joined with. Otherwise, come back then."
  );
}
