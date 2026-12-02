"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { COHORT_2 } from "@/lib/constants";
import { formatEarlyAccessEnd, isWaitlistEarlyAccess } from "@/lib/early-access";

/** Pages that sell seats; the banner stays off success and class-link pages. */
const SALES_PATHS = new Set(["/sprint", "/sprint/all"]);

const subscribe = () => () => {};

/**
 * Tells visitors that checkout is limited to the waitlist for now. It reads
 * the clock on the client only, so a cached page can't show a stale window.
 */
export function EarlyAccessBanner() {
  const pathname = usePathname();
  const active = useSyncExternalStore(
    subscribe,
    () => isWaitlistEarlyAccess(),
    () => false
  );

  if (!active || !SALES_PATHS.has(pathname)) return null;

  return (
    <div
      role="status"
      data-testid="early-access-banner"
      className="border-b border-primary/30 bg-primary/10 px-4 py-3 text-center text-sm text-foreground"
    >
      <strong>Waitlist early access</strong> until {formatEarlyAccessEnd()}: only people on the{" "}
      {COHORT_2.name} waitlist can enrol. Sign in with the email you joined with.{" "}
      <Link href={COHORT_2.waitlistHref} className="underline underline-offset-4">
        Not on it?
      </Link>
    </div>
  );
}
