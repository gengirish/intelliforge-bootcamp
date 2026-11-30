import { test, expect } from "@playwright/test";
import { envLocal } from "./helpers/env-local";

/**
 * Admin partner crediting. Validation paths only: nothing here may mark an
 * enrolment paid or change real attribution. Authorized cases need the same
 * ADMIN_SECRET the dev server was booted with, read from .env.local.
 */

const ADMIN_SECRET = envLocal("ADMIN_SECRET", "");
const HAS_DB = envLocal("DATABASE_URL", "") !== "";
const NEEDS_SECRET = "needs ADMIN_SECRET in .env.local";
const NEEDS_DB = "needs DATABASE_URL to look up an enrollment";

const auth = { authorization: `Bearer ${ADMIN_SECRET}` };

test.describe("POST /api/admin/sprint-attribution", () => {
  test("rejects a request with no token", async ({ request }) => {
    const response = await request.post("/api/admin/sprint-attribution", {
      data: { enrollmentId: "enr_e2e_test", partner: "e2e-partner" },
    });

    expect(response.status()).toBe(401);
    expect((await response.json()).error).toBe("Unauthorized");
  });

  test("rejects missing identifiers", async ({ request }) => {
    test.skip(!ADMIN_SECRET, NEEDS_SECRET);
    const response = await request.post("/api/admin/sprint-attribution", {
      headers: auth,
      data: { partner: "e2e-partner" },
    });

    expect(response.status()).toBe(400);
  });

  test("rejects an email without a sprint slug", async ({ request }) => {
    test.skip(!ADMIN_SECRET, NEEDS_SECRET);
    const response = await request.post("/api/admin/sprint-attribution", {
      headers: auth,
      data: { email: "nobody@example.com", partner: "e2e-partner" },
    });

    expect(response.status()).toBe(400);
  });

  test("rejects an invalid partner slug", async ({ request }) => {
    test.skip(!ADMIN_SECRET, NEEDS_SECRET);
    const response = await request.post("/api/admin/sprint-attribution", {
      headers: auth,
      data: { enrollmentId: "enr_e2e_missing", partner: "Bad Slug!" },
    });

    expect(response.status()).toBe(400);
    expect((await response.json()).error).toBe("Invalid partner slug");
  });

  test("returns 404 for an unknown enrollment", async ({ request }) => {
    test.skip(!ADMIN_SECRET, NEEDS_SECRET);
    test.skip(!HAS_DB, NEEDS_DB);
    const response = await request.post("/api/admin/sprint-attribution", {
      headers: auth,
      data: { enrollmentId: "enr_e2e_missing", partner: "e2e-partner" },
    });

    expect(response.status()).toBe(404);
  });
});

test.describe("POST /api/admin/mark-sprint-paid with partner", () => {
  test("rejects an invalid partner before marking anything paid", async ({
    request,
  }) => {
    test.skip(!ADMIN_SECRET, NEEDS_SECRET);
    const response = await request.post("/api/admin/mark-sprint-paid", {
      headers: auth,
      data: { enrollmentId: "enr_e2e_missing", partner: "Bad Slug!" },
    });

    expect(response.status()).toBe(400);
    expect((await response.json()).error).toBe("Invalid partner slug");
  });
});
