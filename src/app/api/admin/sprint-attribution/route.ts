import { NextResponse } from "next/server";
import { z } from "zod";
import { creditEnrollmentToPartner } from "@/lib/partner-credit";

function isAuthorized(req: Request): boolean {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : authHeader;

  const adminSecret = process.env.ADMIN_SECRET;
  if (adminSecret && token === adminSecret) return true;
  return false;
}

const schema = z
  .object({
    enrollmentId: z.string().min(1).optional(),
    email: z.string().min(1).optional(),
    sprintSlug: z.string().min(1).optional(),
    partner: z.string().nullable(),
    note: z.string().max(500).optional(),
  })
  .refine((d) => d.enrollmentId || (d.email && d.sprintSlug), {
    message: "Provide enrollmentId, or email and sprintSlug",
  });

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const result = await creditEnrollmentToPartner(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, enrollment: result.enrollment });
}
