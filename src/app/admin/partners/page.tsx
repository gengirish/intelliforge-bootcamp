import Link from "next/link";
import { isAdminSecretConfigured, isAdminSession } from "@/lib/admin-session";
import { PARTNER_ATTRIBUTION_DAYS, normalizePartnerSlug, partnerLink } from "@/lib/partner";
import {
  getPartnerReport,
  getPartnerSales,
  type PartnerReport,
  type PartnerSale,
} from "@/lib/partner-admin";
import { adminSignOut } from "../actions";
import { AdminSignIn } from "../admin-sign-in";

export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const money = (paise: number) => inr.format(paise / 100);

type SearchParams = Promise<Record<string, string | undefined>>;

export default async function AdminPartnersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  if (!(await isAdminSession())) {
    return (
      <AdminSignIn
        next="/admin/partners"
        error={params.error === "1"}
        configured={isAdminSecretConfigured()}
      />
    );
  }

  const partner = normalizePartnerSlug(params.partner);
  const linkInput = params.link?.trim() ?? "";
  const linkSlug = normalizePartnerSlug(linkInput);

  let loadError: string | null = null;
  let report: PartnerReport = {
    rows: [],
    totals: { signups: 0, paid: 0, learners: 0, revenueInPaise: 0, refunded: 0, pending: 0 },
  };
  let sales: PartnerSale[] = [];

  try {
    [report, sales] = await Promise.all([getPartnerReport(), getPartnerSales({ partner })]);
  } catch (err) {
    console.error("[Admin] Failed to load partner report:", err);
    loadError =
      "Couldn't read partner data. Check DATABASE_URL and that migrations have been deployed (npm run db:deploy).";
  }

  const exportHref = partner
    ? `/admin/partners/export?partner=${encodeURIComponent(partner)}`
    : "/admin/partners/export";

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Partner sales</h1>
          <p className="mt-1 max-w-2xl text-muted">
            Commission is paid by hand from this report. Revenue excludes refunded orders. A sale is
            credited at order creation to the partner link in the buyer&apos;s browser (within{" "}
            {PARTNER_ATTRIBUTION_DAYS} days) or the partner on their Cohort 2 waitlist entry, and
            admins can correct it.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={exportHref}
            className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium transition-colors hover:border-primary/40"
          >
            Download CSV
          </a>
          <form action={adminSignOut}>
            <button
              type="submit"
              className="rounded-lg px-4 py-2 text-sm font-medium text-muted transition-colors hover:text-foreground"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>

      <section className="mt-8 rounded-lg border border-border bg-surface p-4 sm:p-6">
        <h2 className="text-lg font-semibold">Partner links</h2>
        <p className="mt-1 text-sm text-muted">
          Slugs are public in the link, so don&apos;t put personal names in them.
        </p>
        <form method="get" className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          {partner && <input type="hidden" name="partner" value={partner} />}
          <input
            type="text"
            name="link"
            defaultValue={linkInput}
            placeholder="partner-slug"
            aria-label="Partner slug"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-lg border border-border bg-background px-4 py-2 text-foreground outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="rounded-lg bg-cta px-5 py-2 font-semibold text-background transition-colors hover:bg-cta-hover"
          >
            Build links
          </button>
        </form>
        {linkInput && !linkSlug && (
          <p role="alert" className="mt-3 text-sm text-red-500">
            Not a valid slug. Use lowercase letters, digits and hyphens, 2–40 characters, starting
            and ending with a letter or digit.
          </p>
        )}
        {linkSlug && (
          <div className="mt-4 space-y-3">
            <LinkField label="Waitlist link" value={partnerLink(linkSlug)} />
            <LinkField label="Sprint link" value={partnerLink(linkSlug, "/sprint")} />
          </div>
        )}
      </section>

      {loadError ? (
        <p role="alert" className="mt-8 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm">
          {loadError}
        </p>
      ) : report.rows.length === 0 && sales.length === 0 ? (
        <p className="mt-8 rounded-lg border border-border bg-surface p-8 text-center text-muted">
          No partner traffic yet. Build a link above and share it.
        </p>
      ) : (
        <>
          <h2 className="mt-10 text-lg font-semibold">By partner</h2>
          <div className="mt-3 overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-surface text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Partner</th>
                  <th className="px-4 py-3 text-right font-medium">Signups</th>
                  <th className="px-4 py-3 text-right font-medium">Paid enrolments</th>
                  <th className="px-4 py-3 text-right font-medium">Learners</th>
                  <th className="px-4 py-3 text-right font-medium">Revenue</th>
                  <th className="px-4 py-3 text-right font-medium">Refunded</th>
                  <th className="px-4 py-3 text-right font-medium">Pending</th>
                  <th className="px-4 py-3 font-medium">Last sale (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {report.rows.map((r) => (
                  <tr
                    key={r.partner}
                    className={`hover:bg-surface/60 ${partner === r.partner ? "bg-primary/10" : ""}`}
                  >
                    <td className="px-4 py-3 font-medium">
                      <Link
                        href={`/admin/partners?partner=${encodeURIComponent(r.partner)}`}
                        className="hover:underline"
                      >
                        {r.partner}
                      </Link>
                    </td>
                    <Num value={r.signups} />
                    <Num value={r.paid} />
                    <Num value={r.learners} />
                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                      {money(r.revenueInPaise)}
                    </td>
                    <Num value={r.refunded} />
                    <Num value={r.pending} />
                    <td className="whitespace-nowrap px-4 py-3 text-muted">
                      {r.lastSaleAt ? dateFmt.format(r.lastSaleAt) : <Dash />}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-border bg-surface font-semibold">
                <tr>
                  <td className="px-4 py-3">Total</td>
                  <Num value={report.totals.signups} />
                  <Num value={report.totals.paid} />
                  <Num value={report.totals.learners} />
                  <td className="px-4 py-3 text-right tabular-nums">
                    {money(report.totals.revenueInPaise)}
                  </td>
                  <Num value={report.totals.refunded} />
                  <Num value={report.totals.pending} />
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="mt-10 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">
              Sales{partner ? ` credited to ${partner}` : ""}
            </h2>
            {partner && (
              <Link href="/admin/partners" className="text-sm text-muted hover:text-foreground">
                Show all partners
              </Link>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            Showing {sales.length}
            {sales.length === 500 ? " (latest 500; CSV has the same cap)" : ""}. Refunded orders are
            flagged and not counted in revenue.
          </p>

          {sales.length === 0 ? (
            <p className="mt-4 rounded-lg border border-border bg-surface p-8 text-center text-muted">
              No paid orders credited{partner ? " to this partner" : ""} yet.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-surface text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Paid (IST)</th>
                    <th className="px-4 py-3 font-medium">Partner</th>
                    <th className="px-4 py-3 font-medium">Learner</th>
                    <th className="px-4 py-3 font-medium">Sprint</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Credited via</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sales.map((s) => (
                    <tr key={s.id} className="align-top hover:bg-surface/60">
                      <td className="whitespace-nowrap px-4 py-3 text-muted">
                        {s.paidAt ? dateFmt.format(s.paidAt) : <Dash />}
                      </td>
                      <td className="px-4 py-3">{s.partner}</td>
                      <td className="px-4 py-3">
                        <span className="block font-medium">{s.name}</span>
                        <a href={`mailto:${s.email}`} className="block text-muted hover:underline">
                          {s.email}
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        {s.sprintNumber ? `Sprint ${s.sprintNumber}: ` : ""}
                        {s.sprintTitle}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{money(s.amountInPaise)}</td>
                      <td className="px-4 py-3">
                        {s.refunded ? (
                          <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-0.5 text-xs font-semibold text-red-400">
                            Refunded
                          </span>
                        ) : (
                          <span className="text-xs text-green-400">Paid</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted">
                        {s.attributionSource?.toLowerCase() ?? <Dash />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </main>
  );
}

function Dash() {
  return <span className="text-muted">—</span>;
}

function Num({ value }: { value: number }) {
  return <td className="px-4 py-3 text-right tabular-nums">{value}</td>;
}

function LinkField({ label, value }: { label: string; value: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input
        readOnly
        value={value}
        className="w-full rounded-lg border border-border bg-background px-4 py-2 font-mono text-xs text-foreground"
      />
    </label>
  );
}
