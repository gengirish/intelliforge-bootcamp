# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev              # Next.js dev server (Turbopack) on :3000
npm run build            # prisma generate && next build
npm run lint             # eslint (flat config, next/core-web-vitals + next/typescript)

npm run test:e2e         # Playwright — boots its own dev server on :3100
npm run test:e2e:ui      # Playwright UI mode
npx playwright test tests/e2e/sprint.spec.ts            # single file
npx playwright test -g "rejects invalid plan"           # single test by name

npm run db:migrate       # prisma migrate dev   (all db:* load .env.local via dotenv-cli)
npm run db:deploy        # prisma migrate deploy
npm run db:seed          # seeds the active Sprint row (prisma/seed.ts)
```

Env vars live in `.env.local` (not `.env`) — every `db:*` script and the Playwright config read that file explicitly. `.env.example` only documents the WhatsApp/OTP block; the full set also includes `DATABASE_URL`, `DIRECT_URL`, Clerk keys, `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `NEXT_PUBLIC_RAZORPAY_KEY_ID` / `RAZORPAY_WEBHOOK_SECRET`, `LMS_API_URL` / `LMS_API_KEY`, `BLOB_READ_WRITE_TOKEN` (testimonial media), `AGENTMAIL_API_KEY` / `AGENTMAIL_INBOX` / `ADMIN_NOTIFY_EMAIL`, `ADMIN_SECRET`, `CRON_SECRET`, `ZOOM_JOIN_URL` / `WHATSAPP_GROUP_INVITE_URL` / `SPRINT_WHATSAPP_INVITE_URL`.

Deployed on **Vercel** at `https://upskill.intelliforge.tech`, from the project named **`learning-bootcamp`** (not `intelliforge-bootcamp`). There is no `vercel.json`/`.vercel` in the repo — the project is linked on Vercel's side, so deploy config and env vars change in the dashboard, not here. Pushing to `master` deploys production.

Tests that need a real dependency are skipped rather than failed when it is absent — `DATABASE_URL` for anything asserting the live-cohort sprint UI or the seats API, `AGENTMAIL_API_KEY` for the email round-trips. A seeded DB turns the skips into real coverage. Note that `.env.local`'s `DATABASE_URL` is the production database, so tests that hit the DB fail whenever the schema is ahead of what's deployed there. Run the suite with `--workers=2` on this machine: under the default worker count, cold Turbopack compiles time out. If the dev server hangs on its first compile, delete `.next`. `tests/e2e/helpers/env-local.ts` reads `.env.local` the way `playwright.config.ts` does, because test workers do not inherit the webServer env.

## Architecture

Next.js 16 App Router marketing + enrolment site for the IntelliForge AI Bootcamp. Two products (12-week **bootcamp**, 2-week **sprint**) share one payment/fulfilment spine.

### Enrolment → payment → fulfilment

1. `POST /sprint/enroll` — Clerk-authenticated, validates seats, creates a Razorpay order plus a `PENDING` enrollment row keyed by `razorpayOrderId`.
2. Razorpay checkout runs client-side in `Sprint/BootcampCheckoutButtonClerk`.
3. Payment is confirmed by **two independent paths** that must stay idempotent:
   - webhook `POST /sprint/webhook` (and `/api/webhooks/razorpay`) → `src/lib/razorpay-webhook.ts`, HMAC-verified against `RAZORPAY_WEBHOOK_SECRET`, dispatches on `order_id` to the sprint or bootcamp table;
   - client fallback `POST /api/sprint/confirm-payment` → `confirmSprintPayment()`, which verifies the `order|payment` signature or re-fetches the payment from Razorpay.
   Both funnel into `markSprintEnrollmentPaid()` in [src/lib/sprint-payment.ts](src/lib/sprint-payment.ts), which short-circuits when `status === "PAID"`. Preserve that guard when editing.
4. `fulfillSprintEnrollment()` then does the side effects: LMS enrolment → confirmation email → WhatsApp opt-in. Each is best-effort — LMS failures are persisted to `lmsEnrollmentError` (retryable via `POST /api/admin/retry-lms-enrollments`), email and WhatsApp failures are logged and swallowed so they never roll back a paid enrolment.

`markSprintEnrollmentPaidManually()` is the same path for offline/UPI payments, invoked by `POST /api/admin/mark-sprint-paid` or `scripts/mark-sprint-manual-paid.ts`.

### Six sprints, one price

The 12-week bootcamp is six 2-week sprints at ₹4,999 each; there is no upfront plan. `COHORT_2_SPRINTS` in [src/lib/constants.ts](src/lib/constants.ts) holds their slugs and dates, `prisma/seed.ts` creates a `Sprint` row for each, and `/sprint/all` lists them. `/sprint` is the Sprint 1 landing page. A sprint is on sale when its row has `isActive: true`, which is set by hand as each opens; re-seeding does not change it on an existing row. Seat counts come only from the database. All sprints unlock the same LMS course, so a sprint buys its live sessions and mentorship, not its material.

`BootcampEnrollment`, its webhook branch, and the retry job remain only for orders placed under the old plans. The `/bootcamp/enroll` and `/api/razorpay` checkouts are gone.

### External services

The app holds no Meta secrets of its own; for WhatsApp it is a tenant (`WHATSAPP_TENANT_ID`, default `bootcamp`) of a hosted hub on Fly.io, reached through a thin bearer-auth client:

- [src/lib/whatsapp-hub.ts](src/lib/whatsapp-hub.ts) — opt-in and template sends against the central hub; `/api/whatsapp/inbound` receives forwarded messages and rejects tenant mismatches. WhatsApp is a **notification channel only** — it is not an auth factor.
- [src/lib/lms-client.ts](src/lib/lms-client.ts) — course enrolment on learning.intelliforge.tech, 3 attempts with backoff, retrying only 5xx.
- [src/lib/email.ts](src/lib/email.ts) — transactional email via AgentMail.

WhatsApp OTP login was **retired** (2026-08-31): `src/lib/otp.ts`, `src/lib/otp-clerk.ts`, `/api/auth/otp/*`, and the `/login` OTP UI are gone, and `/login` now just redirects to `/sign-in`. Clerk's hosted sign-in is the only login. Don't reintroduce a phone/OTP identity path without revisiting that decision; the shared design notes still live in `.cursor/skills/otp-whatsapp-tenant-integration/`. `OTP_SERVICE_URL` / `OTP_API_KEY` / `OTP_TENANT_ID` are no longer read — remove them from the Vercel project when convenient.

Each client exposes an `isXConfigured()` guard and return null config rather than throwing at import time, so the app boots with these unset — check the guard before calling.

`src/lib/product-catalog.ts` maps sprint slugs to LMS course slugs. A new sprint slug goes in `COHORT_2_SPRINTS`; the catalog and seed read it from there.

### Auth boundaries

Clerk middleware only matches `/sign-in`, `/sprint/enroll` and the class links `/zoom`, `/whatsapp`, `/sprint/whatsapp` ([src/middleware.ts](src/middleware.ts)); everything else is public. Admin routes are not Clerk-guarded — they check a bearer token against `ADMIN_SECRET` (`CRON_SECRET` for the retry job) inside each handler.

### E2E bypass

Playwright can't drive Clerk, so tests run the dev server with `E2E_BYPASS_CLERK=1` / `NEXT_PUBLIC_E2E_BYPASS=1`. That flag swaps the middleware for a pass-through, makes server routes skip `auth()`/`currentUser()`, and picks the `*Stub` variant in the `X` / `XClerk` / `XStub` checkout-button triple (`SprintCheckoutButton.tsx` is just the selector). When adding a Clerk-dependent component, follow that three-file pattern or the suite will hang on Clerk's UI.

### CCAR-F prep hub (`/claude`)

A free-content funnel entry, independent of the payment spine: `/claude` (hub), `/claude/quiz`
(mock exam), `/claude/review` (full bank), `/claude/foundations` (exam guide).

The question bank is authored in-repo as TypeScript under [src/lib/ccarf/bank/](src/lib/ccarf/bank/),
one file per exam domain. `bank/index.ts` runs invariants at module load — unique ids, four options,
`answer` present in `options`, a docs link on every item — so a malformed bank fails the build rather
than shipping an unscoreable exam. Keep it weight-proportional to the blueprint (27/18/20/20/15);
`tests/e2e/ccarf.spec.ts` asserts the mix stays within 3 points.

Everything the bank says about the exam itself — domains, weights, scenarios, pass analogue — lives in
[src/lib/ccarf/blueprint.ts](src/lib/ccarf/blueprint.ts), ported from the IntelliForge CCA-F course in
`~/code-reviewer-course`. That course's `module-06` bank is **transcribed verbatim from Anthropic's exam
guide**; it is a private calibration reference only and must never be published here. Published items are
original, written from the blueprint and the public Claude documentation, and every page carries the
`DISCLAIMER` string.

The bank is served to the browser by a static route handler at `/claude/quiz/questions.json`, so it stays
out of the client bundle; `/claude/review` imports it directly and server-renders. `/claude/*` pages use
their own chrome in `src/app/claude/layout.tsx` — not the site `Header`, whose nav is landing-page hash
anchors that do not resolve off the home page.

Placeholders to fill before announcing: `CREDENTIALS` badge URLs and `BOOKING_URL` in `blueprint.ts`.
Both degrade gracefully when unset.

### Cohort 2 waitlist

`/waitlist` posts to `/api/waitlist`, which upserts a `WaitlistEntry` keyed on cohort and email, then notifies the admin by email on a best-effort basis. Launch details live in `COHORT_2` in `src/lib/constants.ts`. Deploying this needs `npm run db:deploy`, because the build does not run migrations.

- **Form.** Role, experience and payer are asked up front, because the lead score needs them. Motivation is asked after signup and saved by `PATCH /api/waitlist` using the entry id the POST returns, so `motivation` is nullable. The score in the admin email is computed before that answer.
- **Share your spot.** Each entry gets a `referralCode`. The success screen offers LinkedIn (prefilled post), WhatsApp and copy-link shares of `/waitlist?ref=<code>`, and a new signup stores its referrer's code in `referredBy`. The share copy is in `WAITLIST_SHARE`, and links are built by `src/lib/waitlist-referral.ts`.
- **Attribution.** UTMs, referrer, landing path and `ref` are captured first-touch in `src/lib/attribution.ts`. Tag every inbound link per `UTM_SOURCES` in constants (`linkedin|whatsapp|newsletter|ifres`).
- **Employer payers** are B2B leads. They're tagged `[Employer]` in the admin email, and both the success screen and the welcome email link `/sponsor`, a one-pager built only from constants. `/admin/waitlist` filters on them.
- **Social proof** on `/waitlist` is the same approved testimonials as the homepage. The section stays hidden until one is approved.

### Affiliate partners

Partners are identified only by a slug in their link, `?partner=<slug>`, built by `partnerLink()` in [src/lib/partner.ts](src/lib/partner.ts). There is no partner table, so adding a partner needs no deploy. The repo is public, so keep personal names out of slugs and out of source.

- **Capture.** The global `LeadAttribution` component stores the slug in the visitor's browser. A partner's credit survives other campaigns for `PARTNER_ATTRIBUTION_DAYS` (60), and only another partner link replaces it. The waitlist stores `partner` on first signup.
- **Credit.** `POST /sprint/enroll` writes attribution onto the `SprintEnrollment` row when the order is created. It uses the buyer's browser first (`CHECKOUT`), then their Cohort 2 waitlist entry (`WAITLIST`), so a waitlister referred by a partner keeps that credit on another device. Admins can set or clear credit with `POST /api/admin/sprint-attribution`, with `partner` on `mark-sprint-paid`, or with `--partner=` on `scripts/mark-sprint-manual-paid.ts` (`ADMIN`). Each change is appended to `notes`.
- **Report.** `/admin/partners` shows signups, paid enrolments and revenue per partner, excludes refunds, and has a CSV export and a link builder. Commission is worked out and paid by hand.
- Deploying this needs `npm run db:deploy`.

Checkout is closed by `SPRINT_ENROLLMENT_OPEN` in `src/lib/constants.ts`. While false it strips `/sprint` of its price, seats and buy buttons, points every sprint CTA at the waitlist, and makes `POST /sprint/enroll` return 409; orders already open still confirm. Before turning it on: run the seed against production and point `SPRINT_COHORT_WHATSAPP` at the Cohort 2 group.

### Launch tooling

- **Preflight.** `scripts/launch-preflight.ts` is a read-only check of everything opening checkout depends on: env vars and live keys, applied migrations, Sprint rows against `COHORT_2_SPRINTS`, Razorpay/AgentMail/hub reachability, and whether the live site is taking orders. Run it against a pulled production env file (`vercel env pull .env.production.local --environment=production`), not `.env.local`. An anonymous `POST /sprint/enroll` returning 409 means closed and 401 means open; both scripts use that to read the live state.
- **Waitlist early access.** Once enrolment opens, `POST /sprint/enroll` returns 403 until `COHORT_2.earlyAccessEndsIso` unless one of the buyer's verified Clerk emails has a Cohort 2 `WaitlistEntry`. Set it to `null` to open to everyone at once. `src/lib/early-access.ts` holds the logic, and `EarlyAccessBanner` (mounted in the sprint layout) shows the window on `/sprint` and `/sprint/all`. Joining the waitlist during the window grants access straight away; that's intended.
- **Launch email.** `scripts/send-launch-email.ts` defaults to a dry run; `--test <addr>` sends one copy and `--send` sends to everyone. It skips `unsubscribedAt` and `launchEmailSentAt` entries, so a re-run is safe, and it refuses to send while the live site is still closed.
- **Unsubscribe.** Waitlist email footers carry `/unsubscribe?e=<id>&t=<hmac>` (`src/lib/unsubscribe.ts`, signed with `UNSUBSCRIBE_SECRET`, else `ADMIN_SECRET`; changing it breaks sent links). Opening the link changes nothing; only the button's POST sets `unsubscribedAt`. Rejoining the waitlist clears it.
- **Abandoned checkout.** `GET|POST /api/admin/checkout-reminders` (`CRON_SECRET` or `ADMIN_SECRET`, `?dryRun=1`) sends one reminder per buyer per sprint for orders PENDING 1–48 h, only while enrolment is open, and only after Razorpay confirms the order has no captured or authorised payment. It needs something to call it hourly.
- Deploying this needs `npm run db:deploy` **before** the code goes out: Prisma's `create` returns every column, so new code on an old schema breaks order creation.

### Learner testimonials

Learners submit their own testimonials at `/testimonials/submit` (Clerk-gated, `noindex`); approved ones appear on the homepage section and `/testimonials`. Nothing is hand-entered: the old `LEARNER_TESTIMONIALS` constant is gone, and quotes must never be written on a learner's behalf.

- **What "verified" means.** Name and photo are copied server-side from a *verified* Google or LinkedIn external account on the Clerk user ([src/lib/testimonials-server.ts](src/lib/testimonials-server.ts)); users signed in any other way are asked to switch. "Verified learner" means the Clerk id or a verified email matched a `PAID` enrolment at submit time, or, for learners who paid by UPI or bank transfer and so have no enrolment row, that an admin checked the payment and recorded it under "Confirm the payment" in `/admin/testimonials`. `learnerVerifiedVia` (`ENROLMENT` / `PAYMENT_RECORD`) says which; the UTR/reference note in `learnerEvidence` is private and never selected for public pages. A resubmit keeps an admin's payment check. Don't backfill these learners with `mark-sprint-manual-paid`: it takes a seat on the sprint on sale and re-runs fulfilment. LinkedIn's OIDC sign-in does not expose the profile URL, so `linkedinUrl` is typed by the learner and labelled as theirs. LinkedIn must be enabled as a social connection in the Clerk dashboard for that option to appear.
- **Media.** Audio/video is recorded in the browser (`MediaRecorder`) or uploaded, then sent straight to Vercel Blob using tokens from `POST /api/testimonials/upload`, which only allows paths under `testimonials/<clerkUserId>/`. The submit action re-checks the blob with `head()` before saving. Blobs are public with random-suffix URLs, because a function cannot proxy video past the 4.5 MB response limit; replaced or deleted media is removed with `del()`. Media needs `BLOB_READ_WRITE_TOKEN` (connect a Blob store to the Vercel project); without it the form accepts text only.
- **Review.** Every submission or edit lands as `PENDING` and comes off the site until re-approved. `/admin/testimonials` (same `ADMIN_SECRET` cookie as the waitlist admin) approves, rejects, features, edits transcripts, and deletes. Each row stores the `CONSENT_VERSION` the learner agreed to; bump it in [src/lib/testimonials.ts](src/lib/testimonials.ts) whenever `CONSENT_TEXT` changes.
- Deploying the table needs `npm run db:deploy`.

### SEO and AI discoverability

- **Structured data.** [src/lib/structured-data.ts](src/lib/structured-data.ts) builds schema.org JSON-LD from constants, and `<JsonLd>` renders it. The root layout emits Organization, WebSite and the founder; `/` and `/sprint/all` add the bootcamp `Course` with one `CourseInstance` per sprint; `/sprint` adds Sprint 1; `/claude` adds a `LearningResource`. Offers read `PreOrder` while enrolment is closed. FAQ markup must list exactly the questions the page shows, or Google ignores it; `tests/e2e/seo.spec.ts` checks that.
- **llms.txt.** `/llms.txt` and `/llms-full.txt` are static route handlers built by [src/lib/llms-txt.ts](src/lib/llms-txt.ts) from the same constants, for AI assistants and answer engines. The `/claude` entries carry `DISCLAIMER`.
- **Answer-first FAQs.** `FACT_FAQ_ITEMS` in constants answers cost, dates and audience in sentences that make sense when quoted alone. They lead the home FAQ.
- **Crawlers.** `robots.ts` names the AI crawlers explicitly and gives them the same rules as everyone else. Every public page sets `alternates.canonical`; never set it in the root layout, because children would inherit the home URL.

### Content

Marketing copy, pricing, curriculum, FAQs, testimonials, and cohort dates are centralised as exported constants in [src/lib/constants.ts](src/lib/constants.ts) rather than inlined in components — copy changes belong there. Prices appear both as display strings there and as `SPRINT_PRICE_IN_PAISE`, which the seed copies to each `Sprint` row.

`/zoom`, `/whatsapp`, and `/sprint/whatsapp` are the class links for paid learners. [src/lib/cohort-links.ts](src/lib/cohort-links.ts) sends signed-out visitors to sign-in and anyone without a `PAID` enrolment (matched on Clerk id or verified email) to `/cohort-access`. The real invite URLs live in `ZOOM_JOIN_URL`, `WHATSAPP_GROUP_INVITE_URL` and `SPRINT_WHATSAPP_INVITE_URL`, never in source, because this repo is public. Don't link these routes from public pages or the contact auto-reply.
