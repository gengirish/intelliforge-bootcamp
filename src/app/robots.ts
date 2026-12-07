import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/constants";

/** Private, per-learner or transactional paths: nothing here should be indexed or quoted. */
const DISALLOW = [
  "/admin/",
  "/api/",
  "/cohort-access",
  "/enrollment/",
  "/login",
  "/sign-in",
  "/sprint/enroll",
  "/sprint/success",
  "/sprint/whatsapp",
  "/testimonials/submit",
  "/unsubscribe",
  "/whatsapp",
  "/zoom",
];

/**
 * AI search and answer-engine crawlers, named so the welcome is explicit: being
 * quoted by ChatGPT, Claude, Perplexity and Gemini answers is the point of the
 * public pages and /llms.txt. They get the same rules as everyone else.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOW },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: DISALLOW },
    ],
    sitemap: `${SITE_CONFIG.url}/sitemap.xml`,
    host: SITE_CONFIG.url,
  };
}
