import { COHORT_2, SITE_CONFIG } from "@/lib/constants";

/**
 * Affiliate / referral partners. A partner is identified only by a slug in
 * their link (?partner=<slug>); there is no partner table, so a new partner
 * needs no deploy. Keep personal names out of slugs and out of this repo: it
 * is public. Commission is worked out and paid by hand from /admin/partners.
 */

/** Lowercase letters, digits and hyphens, 2–40 characters. */
export const PARTNER_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

/**
 * How long a partner click keeps its credit in the visitor's browser. A later
 * visit from another campaign does not take the credit away inside this window;
 * only another partner link does.
 */
export const PARTNER_ATTRIBUTION_DAYS = 60;

/** A valid slug in canonical form, or undefined. Accepts any casing and surrounding space. */
export function normalizePartnerSlug(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const slug = value.trim().toLowerCase();
  return slug.length >= 2 && PARTNER_SLUG_PATTERN.test(slug) ? slug : undefined;
}

/**
 * The link a partner shares. Tagged per the UTM convention in constants.ts so
 * partner traffic shows up as its own source in the waitlist admin too.
 */
export function partnerLink(slug: string, path: string = COHORT_2.waitlistHref): string {
  const params = new URLSearchParams({
    partner: slug,
    utm_source: "partner",
    utm_medium: "affiliate",
    utm_campaign: COHORT_2.slug,
  });
  return `${SITE_CONFIG.url}${path}?${params.toString()}`;
}

/** Where an enrolment's attribution came from. */
export type AttributionSource = "CHECKOUT" | "WAITLIST" | "ADMIN";
