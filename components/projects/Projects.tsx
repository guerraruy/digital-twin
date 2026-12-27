import { getTranslations } from "next-intl/server";
import type { Locale } from "../../i18n/routing";
import { arrangeProjectCards } from "../../lib/projects/featured";
import { projectLabels } from "../../lib/projects/labels";
import { projectVideo } from "../../lib/projects/video";
import type { LocalizedProject } from "../../lib/projects/parse";
import Icon from "../Icon";
import Markdown from "../cv/Markdown";
import ProjectVideo from "./ProjectVideo";
import RevealTechnicalSection from "./RevealTechnicalSection";
import Screenshot from "./Screenshot";
import styles from "./Projects.module.css";

export function projectHref(locale: Locale, slug: string) {
  return `/${locale}/projects/${slug}`;
}

function mediaHref(slug: string, file: string) {
  return `/project-media/${slug}/${file}`;
}

function isDigitalTwin(slug: string) {
  return slug === "digital-twin";
}

function DigitalTwinIllustration() {
  return (
    <div className={styles.twinIllustration} aria-hidden="true">
      <div className={styles.twinSignal}>
        <span>
          <Icon name="document" />
        </span>
        <span className={styles.twinCorpus}>
          <Icon name="layers" />
        </span>
        <span>
          <Icon name="spark" />
        </span>
      </div>
    </div>
  );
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
        {arrangeProjectCards(projects).map(
          ({ project: { meta, sections }, featured }) => (
            <article
              className={styles.card}
              data-featured={featured || undefined}
              key={meta.id}
            >
              {isDigitalTwin(meta.slug) ? (
                <DigitalTwinIllustration />
              ) : (
                meta.screenshots[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className={styles.thumbnail}
                    src={mediaHref(meta.slug, meta.screenshots[0].file)}
                    alt={meta.screenshots[0].alt}
                    loading="lazy"
                    decoding="async"
                  />
                )
              )}
              {isDigitalTwin(meta.slug) && (
                <span className={styles.currentProject}>
                  {text.currentProject}
                </span>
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
          ),
        )}
      </div>
    </section>
  );
}

function ArchitectureSteps({ steps }: { steps: string[] }) {
  const numbered = steps.length === 6;
  return (
    <ol className={numbered ? styles.sequence : styles.flow} role="list">
      {steps.map((step, index) => (
        <li key={index}>
          {index > 0 && (
            <span className={styles.connector}>
              <Icon name="arrow" />
            </span>
          )}
          {numbered ? (
            <span className={styles.number} aria-hidden="true">
              {index + 1}
            </span>
          ) : (
            <Icon
              name={
                index === 0
                  ? "document"
                  : index === steps.length - 1
                    ? "system"
                    : "layers"
              }
            />
          )}
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

function DigitalTwinArchitecture({
  steps,
  text,
}: {
  steps: string[];
  text: ReturnType<typeof projectLabels>;
}) {
  return (
    <div className={styles.twinArchitecture}>
      <div className={styles.offlineFlow}>
        <h3>{text.offlineIndexing}</h3>
        <ArchitectureSteps steps={steps.slice(0, 3)} />
      </div>
      <div className={styles.architectureStore}>
        <span>
          <Icon name="arrow" />
          {text.writesCorpus}
        </span>
        <div>
          <Icon name="layers" />
          {steps[3]}
        </div>
        <span>
          <Icon name="arrow" />
          {text.readsCorpus}
        </span>
      </div>
      <div className={styles.onlineFlow}>
        <h3>{text.onlineRetrieval}</h3>
        <ArchitectureSteps steps={steps.slice(4)} />
      </div>
    </div>
  );
}

function ExternalProjectLink({
  href,
  className,
  label,
  icon,
  newTab,
}: {
  href: string;
  className: string;
  label: string;
  icon: "arrow" | "code";
  newTab: string;
}) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
      <Icon name={icon} />
      <span className="sr-only"> ({newTab})</span>
    </a>
  );
}

export async function ProjectDetail({
  locale,
  project,
}: {
  locale: Locale;
  project: LocalizedProject;
}) {
  const text = projectLabels(locale);
  const portfolio = await getTranslations({ locale, namespace: "Portfolio" });
  const { meta, sections } = project;
  const hasVideo = meta.id === projectVideo.projectId;
  const digitalTwin = isDigitalTwin(meta.slug);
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
  const architecture = (
    <section
      id="architecture"
      className="content-section"
      aria-labelledby="architecture-title"
    >
      <h2 id="architecture-title">{text.architecture}</h2>
      {digitalTwin ? (
        <DigitalTwinArchitecture steps={meta.architecture} text={text} />
      ) : (
        <ArchitectureSteps steps={meta.architecture} />
      )}
    </section>
  );
  return (
    <main id="main" tabIndex={-1} className={`site-container ${styles.detail}`}>
      <header className={styles.detailIntro}>
        <a className="text-link" href={`/${locale}#projects`}>
          ← {text.selected}
        </a>
        {digitalTwin && (
          <span className={styles.currentProject}>{text.currentProject}</span>
        )}
        <h1>{meta.title}</h1>
        <Markdown text={overview.markdown} />
        <Stack items={meta.stack} label={text.stack} />
        {(digitalTwin || meta.demoUrl || meta.sourceCodeUrl || hasVideo) && (
          <div className={styles.actions}>
            {digitalTwin ? (
              <a className="button-primary" href={`/${locale}#chat`}>
                {text.exploreAssistant}
                <Icon name="arrow" />
              </a>
            ) : (
              meta.demoUrl && (
                <ExternalProjectLink
                  className="button-primary"
                  href={meta.demoUrl}
                  label={text.demo}
                  icon="arrow"
                  newTab={portfolio("newTab")}
                />
              )
            )}
            {hasVideo && (
              <ProjectVideo
                title={meta.title}
                text={projectVideo[locale]}
                src={projectVideo.src}
                poster={
                  meta.screenshots[0] &&
                  mediaHref(meta.slug, meta.screenshots[0].file)
                }
              />
            )}
            {meta.sourceCodeUrl && (
              <ExternalProjectLink
                className="button-secondary"
                href={meta.sourceCodeUrl}
                label={text.source}
                icon="code"
                newTab={portfolio("newTab")}
              />
            )}
          </div>
        )}
      </header>
      {digitalTwin
        ? architecture
        : meta.screenshots[0] && screenshot(meta.screenshots[0])}
      <div className={styles.detailGrid}>
        {[problem, functionality].map((section) => (
          <ProjectSection key={section.id} section={section} />
        ))}
      </div>
      {!digitalTwin && architecture}
      <div className={styles.detailGrid}>
        {[decision, challenge].map((section) => (
          <ProjectSection key={section.id} section={section} />
        ))}
      </div>
      {!digitalTwin && meta.screenshots.slice(1).map(screenshot)}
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
