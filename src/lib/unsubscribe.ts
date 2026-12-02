import { createHmac, timingSafeEqual } from "node:crypto";
import { SITE_CONFIG } from "@/lib/constants";

/**
 * Signed unsubscribe links for waitlist email. The token is an HMAC of the
 * entry id, so a link can't be forged for someone else's entry, and nothing
 * new needs storing. Server-only (node:crypto, and the secret).
 *
 * Signed with UNSUBSCRIBE_SECRET, falling back to ADMIN_SECRET so no new env
 * var is needed. Changing the secret breaks links in mail already sent.
 */

function secret(): string | null {
  return process.env.UNSUBSCRIBE_SECRET || process.env.ADMIN_SECRET || null;
}

export function isUnsubscribeConfigured(): boolean {
  return secret() !== null;
}

function sign(entryId: string, key: string): string {
  return createHmac("sha256", key)
    .update(`unsubscribe:${entryId}`)
    .digest("base64url")
    .slice(0, 32);
}

export function unsubscribeToken(entryId: string): string | null {
  const key = secret();
  return key ? sign(entryId, key) : null;
}

export function verifyUnsubscribeToken(entryId: string, token: string): boolean {
  const key = secret();
  if (!key || !entryId || !token) return false;
  const expected = Buffer.from(sign(entryId, key));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** The link for an email footer, or null when no secret is set. */
export function unsubscribeUrl(entryId: string): string | null {
  const token = unsubscribeToken(entryId);
  if (!token) return null;
  const params = new URLSearchParams({ e: entryId, t: token });
  return `${SITE_CONFIG.url}/unsubscribe?${params.toString()}`;
}
