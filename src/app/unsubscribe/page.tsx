import type { Metadata } from "next";
import Link from "next/link";
import { COHORT_2 } from "@/lib/constants";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import { resubscribe, unsubscribe } from "./actions";

export const metadata: Metadata = {
  title: "Email preferences · IntelliForge AI",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ e?: string; t?: string; done?: string; invalid?: string }>;
};

const primaryButton =
  "w-full rounded-lg bg-cta px-8 py-4 font-semibold text-background transition-colors hover:bg-cta-hover";
const secondaryButton =
  "w-full rounded-lg border border-border bg-surface px-8 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/30";

/**
 * The footer link in waitlist email. Opening it changes nothing: mail scanners
 * fetch links, so the change happens only on the button's POST.
 */
export default async function UnsubscribePage({ searchParams }: Props) {
  const { e = "", t = "", done, invalid } = await searchParams;
  const valid = !invalid && verifyUnsubscribeToken(e, t);

  let heading: string;
  let body: string;
  let form: { action: (fd: FormData) => Promise<void>; label: string; primary: boolean } | null = null;

  if (!valid) {
    heading = "This link doesn't work";
    body = "It may have been copied incompletely. Reply to any of our emails and we'll remove you by hand.";
  } else if (done === "unsubscribed") {
    heading = "You're unsubscribed";
    body = `You won't get any more ${COHORT_2.name} emails from us. Your place on the waitlist is kept, in case you change your mind.`;
    form = { action: resubscribe, label: "Resubscribe", primary: false };
  } else if (done === "resubscribed") {
    heading = "You're subscribed again";
    body = `We'll email you about ${COHORT_2.name}.`;
  } else {
    heading = `Stop ${COHORT_2.name} emails?`;
    body = "You'll stop getting launch and cohort updates. Emails about a sprint you've paid for still reach you.";
    form = { action: unsubscribe, label: "Unsubscribe", primary: true };
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-lg text-center">
        <h1 className="text-3xl font-bold text-foreground">{heading}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">{body}</p>
        <div className="mt-8 flex flex-col gap-3">
          {form && (
            <form action={form.action}>
              <input type="hidden" name="e" value={e} />
              <input type="hidden" name="t" value={t} />
              <button type="submit" className={form.primary ? primaryButton : secondaryButton}>
                {form.label}
              </button>
            </form>
          )}
          <Link href="/" className="text-sm text-muted underline-offset-4 hover:underline">
            Back to the site
          </Link>
        </div>
      </div>
    </main>
  );
}
