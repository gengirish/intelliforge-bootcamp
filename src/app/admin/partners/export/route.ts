import { isAdminSession } from "@/lib/admin-session";
import { getPartnerSales } from "@/lib/partner-admin";
import { normalizePartnerSlug } from "@/lib/partner";

export const dynamic = "force-dynamic";

/** Quote a CSV cell, and neutralise leading =+-@ so spreadsheets don't run it as a formula. */
function cell(value: string | null | undefined): string {
  let v = value ?? "";
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  if (!(await isAdminSession())) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const partner = normalizePartnerSlug(searchParams.get("partner"));
  const sales = await getPartnerSales({ partner });

  const header = [
    "paid_at", "partner", "name", "email", "sprint", "amount_inr", "refunded", "attribution_source",
  ];
  const rows = sales.map((s) =>
    [
      s.paidAt?.toISOString(),
      s.partner,
      s.name,
      s.email,
      s.sprintNumber ? `Sprint ${s.sprintNumber}: ${s.sprintTitle}` : s.sprintTitle,
      (s.amountInPaise / 100).toString(),
      s.refunded ? "yes" : "no",
      s.attributionSource,
    ]
      .map(cell)
      .join(",")
  );

  const body = "﻿" + [header.join(","), ...rows].join("\r\n") + "\r\n";
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="partner-sales${partner ? `-${partner}` : ""}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
