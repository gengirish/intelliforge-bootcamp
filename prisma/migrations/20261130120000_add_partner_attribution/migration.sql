-- Affiliate partner attribution. Sprint orders now record where the buyer came
-- from, and waitlist entries record a partner slug. Additive only: code from
-- before this migration keeps working against it.
ALTER TABLE "SprintEnrollment"
  ADD COLUMN "partner" TEXT,
  ADD COLUMN "utmSource" TEXT,
  ADD COLUMN "utmMedium" TEXT,
  ADD COLUMN "utmCampaign" TEXT,
  ADD COLUMN "referrer" TEXT,
  ADD COLUMN "landingPath" TEXT,
  ADD COLUMN "referredBy" TEXT,
  ADD COLUMN "attributionSource" TEXT;

ALTER TABLE "WaitlistEntry"
  ADD COLUMN "partner" TEXT;

CREATE INDEX "SprintEnrollment_partner_idx" ON "SprintEnrollment"("partner");
CREATE INDEX "WaitlistEntry_partner_idx" ON "WaitlistEntry"("partner");
