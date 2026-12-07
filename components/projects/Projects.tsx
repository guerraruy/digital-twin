import type { Locale } from "../../i18n/routing";
import { projectLabels } from "../../lib/projects/labels";
import type { LocalizedProject } from "../../lib/projects/parse";
import Icon from "../Icon";
import Markdown from "../cv/Markdown";
import RevealTechnicalSection from "./RevealTechnicalSection";
import Screenshot from "./Screenshot";
import styles from "./Projects.module.css";

export function projectHref(locale: Locale, slug: string) {
  return `/${locale}/projects/${slug}`;
}

function mediaHref(slug: string, file: string) {
  return `/project-media/${slug}/${file}`;
}

function Stack({ items, label }: { items: string[]; label: string }) {
  return (
    <ul className={styles.stack} role="list" aria-label={label}>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

export function ProjectCards({
  locale,
  projects,
}: {
  locale: Locale;
  projects: LocalizedProject[];
}) {
  const text = projectLabels(locale);
  if (!projects.length) return null;
  return (
    <section
      id="projects"
      className="content-section"
      aria-labelledby="projects-title"
    >
      <div className="section-heading">
        <h2 id="projects-title">{text.selected}</h2>
      </div>
      <div className={styles.cards}>
        {projects.map(({ meta, sections }) => (
          <article className={styles.card} key={meta.id}>
            {meta.screenshots[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className={styles.thumbnail}
                src={mediaHref(meta.slug, meta.screenshots[0].file)}
                alt={meta.screenshots[0].alt}
                loading="lazy"
                decoding="async"
              />
            )}
            <div className={styles.cardBody}>
              <h3>{meta.title}</h3>
              <Markdown text={sections[0].markdown} />
              <Stack items={meta.stack} label={text.stack} />
              <a
                className="text-link"
                href={projectHref(locale, meta.slug)}
                aria-label={`${text.open} — ${meta.title}`}
              >
                {text.open}
                <Icon name="arrow" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ProjectDetail({
  locale,
  project,
}: {
  locale: Locale;
  project: LocalizedProject;
}) {
  const text = projectLabels(locale);
  const { meta, sections } = project;
  const [overview, problem, functionality, decision, challenge, ...technical] =
    sections;
  const screenshot = (image: (typeof meta.screenshots)[number]) => (
    <Screenshot
      key={image.file}
      src={mediaHref(meta.slug, image.file)}
      alt={image.alt}
      enlarge={text.enlarge}
      close={text.close}
    />
  );
  return (
    <main id="main" tabIndex={-1} className={`site-container ${styles.detail}`}>
      <header className={styles.detailIntro}>
        <a className="text-link" href={`/${locale}#projects`}>
          ← {text.selected}
        </a>
        <h1>{meta.title}</h1>
        <Markdown text={overview.markdown} />
        <Stack items={meta.stack} label={text.stack} />
        {(meta.demoUrl || meta.sourceCodeUrl) && (
          <div className={styles.actions}>
            {meta.demoUrl && (
              <a className="button-primary" href={meta.demoUrl}>
                {text.demo}
                <Icon name="arrow" />
              </a>
            )}
            {meta.sourceCodeUrl && (
              <a className="button-secondary" href={meta.sourceCodeUrl}>
                {text.source}
                <Icon name="code" />
              </a>
            )}
          </div>
        )}
      </header>
      {meta.screenshots[0] && screenshot(meta.screenshots[0])}
      <div className={styles.detailGrid}>
        {[problem, functionality].map((section) => (
          <ProjectSection key={section.id} section={section} />
        ))}
      </div>
      <section
        id="architecture"
        className="content-section"
        aria-labelledby="architecture-title"
      >
        <h2 id="architecture-title">{text.architecture}</h2>
        <ol className={styles.flow}>
          {meta.architecture.map((step, index) => (
            <li key={index}>
              {index > 0 && (
                <span className={styles.connector}>
                  <Icon name="arrow" />
                </span>
              )}
              <Icon
                name={
                  index === 0
                    ? "document"
                    : index === meta.architecture.length - 1
                      ? "system"
                      : "layers"
                }
              />
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
      <div className={styles.detailGrid}>
        {[decision, challenge].map((section) => (
          <ProjectSection key={section.id} section={section} />
        ))}
      </div>
      {meta.screenshots.slice(1).map(screenshot)}
      <section className="content-section" aria-labelledby="technical-title">
        <h2 id="technical-title">{text.technical}</h2>
        <RevealTechnicalSection />
        {technical.map((section) => (
          <details
            key={section.id}
            id={section.id}
            data-project-technical
            className={styles.technical}
          >
            <summary>{section.title}</summary>
            <p className={styles.claim}>{text[meta.claims[section.id]]}</p>
            <Markdown text={section.markdown} />
          </details>
        ))}
        <p className={styles.provenance}>{meta.provenance}</p>
      </section>
    </main>
  );
}

function ProjectSection({
  section,
}: {
  section: LocalizedProject["sections"][number];
}) {
  return (
    <section id={section.id} aria-labelledby={`${section.id}-title`}>
      <h2 id={`${section.id}-title`}>{section.title}</h2>
      <Markdown text={section.markdown} />
    </section>
  );
}
