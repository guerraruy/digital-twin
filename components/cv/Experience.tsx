import type { CvContent } from "../../lib/cv/schema";
import type { Locale } from "../../i18n/routing";
import { employmentLocation } from "../../i18n/presentation-location";
import Icon from "../Icon";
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
  print = false,
}: {
  cv: CvContent;
  locale: Locale;
  present: string;
  compact?: boolean;
  print?: boolean;
}) {
  return (
    <div className={`experience-list${compact ? " experience-compact" : ""}`}>
      {(compact ? cv.experiences.slice(0, 2) : cv.experiences).map((item) => {
        const location =
          item.location && !print
            ? employmentLocation(item.location, locale)
            : null;
        const stack = print
          ? null
          : item.markdown.match(
              /\n\n\*\*(Tech|Tecnologie|Tecnologias):\*\* ([^\n]+)\.$/u,
            );
        const description = stack
          ? item.markdown.slice(0, stack.index)
          : item.markdown;
        return (
          <article className="employment" id={item.id} key={item.id}>
            <div className="employment-meta">
              <EmploymentDates
                start={item.start}
                end={item.end}
                locale={locale}
                present={present}
              />
              {location ? (
                <>
                  {location.remote && (
                    <span className="work-mode">{location.remote}</span>
                  )}
                  <p className="work-location">
                    <Icon name="pin" />
                    <span>
                      <span className="work-location-label">
                        {location.employer}
                      </span>
                      {location.place}
                    </span>
                  </p>
                </>
              ) : item.location ? (
                <p>{item.location}</p>
              ) : null}
            </div>
            <div className="min-w-0">
              <h3>{item.company}</h3>
              <p className="role">{item.role}</p>
              <Markdown
                text={compact ? description.split(/\n\s*\n/)[0] : description}
              />
              {stack && (
                <div className="employment-stack">
                  <p className="sr-only">
                    {stack[1]}: {stack[2]}.
                  </p>
                  <ul aria-hidden="true" className="technology-tags">
                    {stack[2].split(", ").map((tech) => (
                      <li key={tech}>{tech}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
