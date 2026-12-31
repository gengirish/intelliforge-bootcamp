import { LMS_PEEK, LMS_UPSKILL_ROADMAP_URL, SITE_CONFIG } from "@/lib/constants";

function duration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ");
}

/** A look inside the LMS course: three real modules, the first one open. */
export function LmsPeek() {
  return (
    <>
      <p className="mt-8 text-2xl leading-snug tracking-tight">{LMS_PEEK.title}</p>
      <p className="mt-4 text-muted">{LMS_PEEK.body}</p>

      <div className="mt-10 divide-y divide-border border-y border-border">
        {LMS_PEEK.modules.map((module, i) => (
          <details key={module.title} open={i === 0} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-medium [&::-webkit-details-marker]:hidden">
              {module.title}
              <span aria-hidden className="text-muted transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <ul className="mt-4 space-y-3 text-sm">
              {module.lessons.map((lesson) => (
                <li key={lesson.title} className="grid grid-cols-[3.5rem_1fr_auto] gap-x-3">
                  <span className={lesson.kind === "Build" ? "text-cta" : "text-muted"}>
                    {lesson.kind}
                  </span>
                  <span>{lesson.title}</span>
                  <span className="whitespace-nowrap text-muted">{duration(lesson.minutes)}</span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>

      <p className="mt-8 text-muted">
        <a
          href={LMS_UPSKILL_ROADMAP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground underline underline-offset-4"
        >
          {LMS_PEEK.linkLabel}
        </a>{" "}
        on {new URL(SITE_CONFIG.lms).host}
      </p>
    </>
  );
}
