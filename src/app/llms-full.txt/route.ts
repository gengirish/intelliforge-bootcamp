import { llmsFullTxt } from "@/lib/llms-txt";

/** Rebuilt on each deploy, like the pages it describes. */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
