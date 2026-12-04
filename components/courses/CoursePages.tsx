import { courseAnchorIds } from "../../lib/content/anchors";
import type { Locale } from "../../i18n/routing";
import type { CourseDocument } from "../../lib/courses/schema";
import type { CourseLabels } from "../../lib/courses/labels";
import Icon from "../Icon";
import Markdown from "../cv/Markdown";

function CourseGraphic() {
  return (
    <div className="course-art" aria-hidden="true">
      <svg width="320" height="230" viewBox="0 0 320 230" fill="none">
        <path d="M66 74 160 25l94 49-94 49L66 74ZM66 107l94 49 94-49M66 140l94 49 94-49M66 173l94 49 94-49" />
        <path d="M160 53v45m-46-21h92M66 74H33V34m221 106h33v47M160 25V5" />
        <path d="M153 75a7 7 0 1 1 14 0 7 7 0 1 1-14 0ZM29 29h8v8h-8zM283 183h8v8h-8z" />
      </svg>
    </div>
  );
}

function CourseProgress({
  course,
  labels,
}: {
  course: CourseDocument;
  labels: CourseLabels;
}) {
  const total = course.modules.length;
  const completed = course.modules.filter(
    (module) => module.progress.status === "completed",
  ).length;
  if (!total) return null;
  const summary = labels.progressSummary(completed, total);
  return (
    <div className="course-progress">
      <p>{summary}</p>
      <progress value={completed} max={total} aria-label={summary} />
    </div>
  );
}

function CourseFacts({
  course,
  locale,
  labels,
}: {
  course: CourseDocument;
  locale: Locale;
  labels: CourseLabels;
}) {
  // The approved English certificate evidence currently supplies the hours.
  const certificateHours =
    course.meta.sourceLocale === "en-US"
      ? course.meta.completionEvidence?.match(
          /\bshowing (\d+(?:\.\d+)?) hours\b/u,
        )?.[1]
      : undefined;
  return (
    <>
      <p className="course-status">{labels[course.meta.learningStatus]}</p>
      <dl className="course-facts">
        <div>
          <dt>{labels.provider}</dt>
          <dd>{course.meta.provider}</dd>
        </div>
        <div>
          <dt>{labels.instructor}</dt>
          <dd>{course.meta.instructor}</dd>
        </div>
        {certificateHours && (
          <div>
            <dt>{labels.duration}</dt>
            <dd>
              {new Intl.NumberFormat(locale, {
                style: "unit",
                unit: "hour",
                unitDisplay: "short",
              }).format(Number(certificateHours))}
            </dd>
          </div>
        )}
        <div>
          <dt>{labels.moduleCount}</dt>
          <dd>{course.modules.length}</dd>
        </div>
        {course.meta.completedAt && (
          <div>
            <dt>{labels.completedOn}</dt>
            <dd>
              <time dateTime={course.meta.completedAt}>
                {new Intl.DateTimeFormat(locale, {
                  dateStyle: "long",
                  timeZone: "UTC",
                }).format(new Date(`${course.meta.completedAt}T00:00:00Z`))}
              </time>
            </dd>
          </div>
        )}
      </dl>
    </>
  );
}
function External({
  href,
  children,
  labels,
  certificate = false,
}: {
  href: string;
  children: string;
  labels: CourseLabels;
  certificate?: boolean;
}) {
  return (
    <a
      className={
        certificate ? "button-secondary course-certificate" : "text-link"
      }
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {certificate && <Icon name="certificate" />}
      {children}
      <span aria-hidden="true"> ↗</span>
      <span className="sr-only"> ({labels.newTab})</span>
    </a>
  );
}
export function CourseListing({
  courses,
  locale,
  labels,
}: {
  courses: CourseDocument[];
  locale: Locale;
  labels: CourseLabels;
}) {
  return (
    <main id="main" tabIndex={-1} className="site-container course-page">
      <header className="course-intro">
        <h1>{labels.title}</h1>
        <p className="course-lead">{labels.intro}</p>
      </header>
      {courses.length ? (
        <div className="course-listings">
          {courses.map((course) => (
            <article
              key={course.meta.id}
              className="course-listing content-section"
            >
              <CourseGraphic />
              <div className="course-listing-content">
                <h2 lang={course.meta.sourceLocale}>
                  <a href={`/${locale}/courses/${course.meta.slug}`}>
                    {course.meta.title}
                  </a>
                </h2>
                <CourseFacts course={course} locale={locale} labels={labels} />
                <p className="course-language">
                  {labels.original(course.meta.sourceLocale)}
                </p>
                <div lang={course.meta.sourceLocale}>
                  <Markdown
                    text={
                      course.sections
                        .find((s) => s.id === "overview")!
                        .markdown.split(/\n\s*\n/)[0]
                    }
                  />
                </div>
                <CourseProgress course={course} labels={labels} />
                <div className="course-links">
                  <a
                    className="button-primary"
                    href={`/${locale}/courses/${course.meta.slug}`}
                  >
                    {labels.details}
                    <Icon name="arrow" />
                  </a>
                  {course.meta.certificateUrl && (
                    <External
                      href={course.meta.certificateUrl}
                      labels={labels}
                      certificate
                    >
                      {labels.certificate}
                    </External>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p>{labels.empty}</p>
      )}
    </main>
  );
}
export function CourseDetail({
  course,
  locale,
  labels,
}: {
  course: CourseDocument;
  locale: Locale;
  labels: CourseLabels;
}) {
  const section = (id: string) =>
    course.sections.find((item) => item.id === id)!;
  const hasExercises = course.exercises.length > 0;
  const ids = courseAnchorIds(course);
  const body = (id: string) => (
    <div lang={course.meta.sourceLocale}>
      <Markdown
        text={section(id).markdown}
        anchorIds={ids}
        newTabLabel={labels.newTab}
      />
    </div>
  );
  return (
    <main id="main" tabIndex={-1} className="site-container course-page">
      <header className="course-intro course-detail-intro">
        <a className="text-link" href={`/${locale}/courses`}>
          ← {labels.back}
        </a>
        <p className="eyebrow">
          {labels.title} / {course.meta.provider}
        </p>
        <h1 className="course-title" lang={course.meta.sourceLocale}>
          {course.meta.title}
        </h1>
        <CourseFacts course={course} locale={locale} labels={labels} />
        <CourseProgress course={course} labels={labels} />
        <div className="course-links">
          <External href={course.meta.url} labels={labels}>
            {labels.official}
          </External>
          {course.meta.certificateUrl && (
            <External
              href={course.meta.certificateUrl}
              labels={labels}
              certificate
            >
              {labels.certificate}
            </External>
          )}
        </div>
        <p className="course-language">
          {labels.original(course.meta.sourceLocale)}
        </p>
      </header>
      <div className="course-detail-grid">
        <aside className="course-nav">
          <nav aria-label={labels.modules}>
            <p className="eyebrow">{labels.syllabusNav}</p>
            <ol>
              {course.modules.map((module) => (
                <li key={module.id}>
                  <a href={`#${module.id}`} lang={course.meta.sourceLocale}>
                    {module.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
        <div className="course-body">
          <section id="overview" className="content-section">
            <h2>{labels.overview}</h2>
            {body("overview")}
          </section>
          <section id="syllabus" className="content-section">
            <h2>{labels.syllabus}</h2>
            {body("syllabus")}
            <ol className="course-timeline">
              {course.modules.map((module, index) => {
                const complete = module.progress.status === "completed";
                return (
                  <li
                    key={module.id}
                    className="course-module"
                    data-complete={complete}
                  >
                    <span className="module-step" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                      {complete && <Icon name="check" />}
                    </span>
                    <div className="module-content">
                      <h3 id={module.id} lang={course.meta.sourceLocale}>
                        {module.title}
                      </h3>
                      <p className={complete ? "sr-only" : "module-status"}>
                        {labels[module.progress.status]}
                      </p>
                      <div lang={course.meta.sourceLocale}>
                        <Markdown
                          text={module.markdown}
                          anchorIds={ids}
                          newTabLabel={labels.newTab}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
          <section id="progress" className="content-section">
            <h2>{labels.progress}</h2>
            <CourseProgress course={course} labels={labels} />
            <p className="course-lead">{labels.progressNote}</p>
          </section>
          {hasExercises && (
            <section id="exercises" className="content-section">
              <h2>{labels.exercises}</h2>
              <ul>
                {course.exercises.map((exercise) => (
                  <li key={exercise.id}>
                    <p lang={course.meta.sourceLocale}>
                      {exercise.description}
                    </p>
                    {exercise.evidenceUrl && (
                      <External href={exercise.evidenceUrl} labels={labels}>
                        {labels.exercises}
                      </External>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {section("notes").markdown.trim() && (
            <section id="notes" className="content-section">
              <h2>{labels.notes}</h2>
              {body("notes")}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
