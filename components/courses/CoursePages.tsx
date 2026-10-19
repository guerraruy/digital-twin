import type { Locale } from "../../i18n/routing";
import type { CourseDocument } from "../../lib/courses/schema";
import type { CourseLabels } from "../../lib/courses/labels";
import Markdown from "../cv/Markdown";

function CourseFacts({
  course,
  locale,
  labels,
}: {
  course: CourseDocument;
  locale: Locale;
  labels: CourseLabels;
}) {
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
}: {
  href: string;
  children: string;
  labels: CourseLabels;
}) {
  return (
    <a
      className="text-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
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
        <p className="eyebrow">{labels.title}</p>
        <h1>{labels.title}</h1>
        <p className="course-lead">{labels.intro}</p>
      </header>
      {courses.length ? (
        courses.map((course) => (
          <article
            key={course.meta.id}
            className="course-listing content-section"
          >
            <div>
              <CourseFacts course={course} locale={locale} labels={labels} />
            </div>
            <div>
              <h2 lang={course.meta.sourceLocale}>
                <a href={`/${locale}/courses/${course.meta.slug}`}>
                  {course.meta.title}
                </a>
              </h2>
              <p className="course-language">{labels.original}</p>
              <div lang={course.meta.sourceLocale}>
                <Markdown
                  text={
                    course.sections
                      .find((s) => s.id === "overview")!
                      .markdown.split(/\n\s*\n/)[0]
                  }
                />
              </div>
              <ul className="course-topics" lang={course.meta.sourceLocale}>
                {course.modules.map((module) => (
                  <li key={module.id}>
                    <a
                      href={`/${locale}/courses/${course.meta.slug}#${module.id}`}
                    >
                      {module.title}
                    </a>
                  </li>
                ))}
              </ul>
              <a
                className="text-link"
                href={`/${locale}/courses/${course.meta.slug}`}
              >
                {labels.details}
                <span aria-hidden="true"> →</span>
              </a>
            </div>
          </article>
        ))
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
  const completed = course.modules.filter(
    (item) => item.progress.status === "completed",
  ).length;
  const hasExercises = course.exercises.length > 0;
  const ids = course.sections
    .filter(
      (s) =>
        (s.id !== "notes" || s.markdown.trim()) &&
        (s.id !== "exercises" || hasExercises),
    )
    .map((s) => s.id);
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
      <header className="course-intro">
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
        <div className="course-links">
          <External href={course.meta.url} labels={labels}>
            {labels.official}
          </External>
          {course.meta.certificateUrl && (
            <External href={course.meta.certificateUrl} labels={labels}>
              {labels.certificate}
            </External>
          )}
        </div>
        <p className="course-language">{labels.original}</p>
      </header>
      <div className="course-detail-grid">
        <aside className="course-nav">
          <nav aria-label={labels.modules}>
            <p className="eyebrow">{labels.syllabus}</p>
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
            {course.modules.map((module) => (
              <section key={module.id} className="course-module">
                <h3 id={module.id} lang={course.meta.sourceLocale}>
                  {module.title}
                </h3>
                <p className="course-status">
                  {labels[module.progress.status]}
                </p>
                <div lang={course.meta.sourceLocale}>
                  <Markdown
                    text={module.markdown}
                    anchorIds={ids}
                    newTabLabel={labels.newTab}
                  />
                </div>
              </section>
            ))}
          </section>
          <section id="progress" className="content-section">
            <h2>{labels.progress}</h2>
            <p>{labels.progressSummary(completed, course.modules.length)}</p>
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
