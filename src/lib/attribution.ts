/**
 * Lead attribution, kept in the visitor's own browser until they join the
 * waitlist or start checkout. A visit with UTM tags, a referral code or a
 * partner slug replaces what was stored, so the campaign that brought someone
 * back gets the credit; a plain visit only records itself when nothing is
 * stored yet. A partner's credit is sticky for PARTNER_ATTRIBUTION_DAYS: a
 * later non-partner campaign keeps the stored partner, and only another partner
 * link replaces it. Storage can be unavailable (private windows, blocked site
 * data), so every access is guarded and callers fall back to the current page.
 */

import { normalizePartnerSlug, PARTNER_ATTRIBUTION_DAYS } from "@/lib/partner";

export type Attribution = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
  landingPath?: string;
  /** Referral code from a waitlister's "Share your spot" link (?ref=). */
  ref?: string;
  /** Affiliate partner slug from a partner link (?partner=). */
  partner?: string;
  /** ISO time the partner link was clicked; drives the attribution window. */
  partnerAt?: string;
};

const KEY = "if_lead_attribution";
const MAX = 200;
const DAY_MS = 24 * 60 * 60 * 1000;

function clip(v: string | null | undefined): string | undefined {
  const t = v?.trim();
  return t ? t.slice(0, MAX) : undefined;
}

/** External referrers only: an internal page linking to the form isn't a source. */
function externalReferrer(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const ref = new URL(document.referrer);
    return ref.host === window.location.host ? undefined : clip(ref.host);
  } catch {
    return undefined;
  }
}

export function attributionFromPage(): Attribution {
  const p = new URLSearchParams(window.location.search);
  const partner = normalizePartnerSlug(p.get("partner"));
  return {
    utmSource: clip(p.get("utm_source")),
    utmMedium: clip(p.get("utm_medium")),
    utmCampaign: clip(p.get("utm_campaign")),
    referrer: externalReferrer(),
    landingPath: clip(window.location.pathname),
    ref: clip(p.get("ref")),
    partner,
    partnerAt: partner ? new Date().toISOString() : undefined,
  };
}

/** True while a stored partner click is inside the attribution window. */
function partnerIsLive(a: Attribution, now = Date.now()): boolean {
  if (!a.partner || !a.partnerAt) return false;
  const at = Date.parse(a.partnerAt);
  return Number.isFinite(at) && now - at <= PARTNER_ATTRIBUTION_DAYS * DAY_MS;
}

/** What was stored, with an expired partner credit dropped. */
export function readAttribution(): Attribution | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const a = JSON.parse(raw) as Attribution;
    if (a.partner && !partnerIsLive(a)) {
      delete a.partner;
      delete a.partnerAt;
    }
    return a;
  } catch {
    return null;
  }
}

export function recordAttribution(): void {
  const here = attributionFromPage();
  const stored = readAttribution();
  if (stored && !here.utmSource && !here.ref && !here.partner) return;
  // A new non-partner campaign keeps a live partner's credit.
  const next: Attribution =
    !here.partner && stored?.partner
      ? { ...here, partner: stored.partner, partnerAt: stored.partnerAt }
      : here;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: callers fall back to the current page.
  }
}
