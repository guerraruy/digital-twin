import type { CvContent } from "../../lib/cv/schema";
import type { Locale } from "../../i18n/routing";
import Markdown from "./Markdown";

export function EmploymentDates({
  start,
  end,
  locale,
  present,
}: {
  start: string;
  end: string;
  locale: Locale;
  present: string;
}) {
  const format = (month: string) =>
    new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${month}-01T00:00:00Z`));
  return (
    <span className="dates">
      <time dateTime={start}>{format(start)}</time>
      <span aria-hidden="true"> — </span>
      {end === "Present" ? present : <time dateTime={end}>{format(end)}</time>}
    </span>
  );
}

export default function Experience({
  cv,
  locale,
  present,
  compact = false,
}: {
  cv: CvContent;
  locale: Locale;
  present: string;
  compact?: boolean;
}) {
  return (
    <div className="experience-list">
      {(compact ? cv.experiences.slice(0, 2) : cv.experiences).map((item) => (
        <article className="employment" id={item.id} key={item.id}>
          <div className="employment-meta">
            <EmploymentDates
              start={item.start}
              end={item.end}
              locale={locale}
              present={present}
            />
            {item.location ? <p>{item.location}</p> : null}
          </div>
          <div className="min-w-0">
            <h3>{item.company}</h3>
            <p className="role">{item.role}</p>
            <Markdown
              text={compact ? item.markdown.split(/\n\s*\n/)[0] : item.markdown}
            />
          </div>
        </article>
      ))}
    </div>
  );
}
