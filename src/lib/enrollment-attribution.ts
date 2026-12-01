import type { AttributionSource } from "@/lib/partner";

/** The campaign half of attribution: what brought the buyer, apart from any partner. */
export type CampaignFields = {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  referrer: string | null;
  landingPath: string | null;
  referredBy: string | null;
};

/** Already sanitised values sent with the checkout request. */
export type CheckoutAttribution = {
  partner?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
  landingPath?: string;
  referredBy?: string;
};

/** The buyer's Cohort 2 waitlist entry, as stored. */
export type WaitlistAttribution = CampaignFields & {
  partner: string | null;
};

export type EnrollmentAttribution = CampaignFields & {
  partner: string | null;
  attributionSource: AttributionSource | null;
};

const CAMPAIGN_KEYS = [
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "referrer",
  "landingPath",
  "referredBy",
] as const;

function fromCheckout(c: CheckoutAttribution): CampaignFields {
  return {
    utmSource: c.utmSource ?? null,
    utmMedium: c.utmMedium ?? null,
    utmCampaign: c.utmCampaign ?? null,
    referrer: c.referrer ?? null,
    landingPath: c.landingPath ?? null,
    referredBy: c.referredBy ?? null,
  };
}

function fromWaitlist(w: WaitlistAttribution): CampaignFields {
  return {
    utmSource: w.utmSource,
    utmMedium: w.utmMedium,
    utmCampaign: w.utmCampaign,
    referrer: w.referrer,
    landingPath: w.landingPath,
    referredBy: w.referredBy,
  };
}

/**
 * Decides which attribution an enrolment is stored with.
 *
 * Campaign fields: a checkout that carries a real signal (partner, utm_source or
 * a referral code) wins, because the buyer came back through that link. Without
 * one, the waitlist entry's first touch is a better record than a bare
 * referrer/landing path. Without either, whatever the checkout had.
 *
 * Partner credit is separate and sticks across devices: a buyer who clicked a
 * partner link on their phone and bought on a laptop is still credited through
 * their waitlist entry.
 */
export function resolveEnrollmentAttribution(
  checkout: CheckoutAttribution,
  waitlist: WaitlistAttribution | null
): EnrollmentAttribution {
  const checkoutHasSignal = Boolean(
    checkout.partner || checkout.utmSource || checkout.referredBy
  );

  let campaign: CampaignFields;
  let campaignFrom: AttributionSource;
  if (checkoutHasSignal || !waitlist) {
    campaign = fromCheckout(checkout);
    campaignFrom = "CHECKOUT";
  } else {
    campaign = fromWaitlist(waitlist);
    campaignFrom = "WAITLIST";
  }

  const partner = checkout.partner ?? waitlist?.partner ?? null;
  const partnerFrom: AttributionSource | null = checkout.partner
    ? "CHECKOUT"
    : waitlist?.partner
      ? "WAITLIST"
      : null;

  const anySet =
    partner !== null || CAMPAIGN_KEYS.some((k) => campaign[k] !== null);

  return {
    ...campaign,
    partner,
    attributionSource: anySet ? (partnerFrom ?? campaignFrom) : null,
  };
}
