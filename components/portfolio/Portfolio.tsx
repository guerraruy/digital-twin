import type { CvContent } from "../../lib/cv/schema";
import type { Locale } from "../../i18n/routing";
import Contacts from "../cv/Contacts";
import Experience from "../cv/Experience";
import Markdown from "../cv/Markdown";
import { Education, Skills } from "../cv/Sections";
import ChatEntry from "../chat/ChatEntry";
import type { ChatLabels } from "../chat/ChatPanel";

export type PageLabels = {
  home: string;
  cv: string;
  viewCv: string;
  selectedExperience: string;
  contact: string;
  onThisPage: string;
  present: string;
  backHome: string;
  newTab: string;
  downloadPdf: string;
};

export default function Portfolio({
  cv,
  locale,
  labels,
  chatLabels,
}: {
  cv: CvContent;
  locale: Locale;
  labels: PageLabels;
  chatLabels?: ChatLabels;
}) {
  const section = (id: string) => cv.sections.find((item) => item.id === id)!;
  return (
    <main id="main" tabIndex={-1} className="site-container">
      <section
        id="summary"
        className="hero grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20"
        aria-labelledby="hero-name"
      >
        <div>
          <p className="eyebrow">{cv.meta.headline}</p>
          <h1 id="hero-name">
            {cv.meta.name}
            <span className="name-period" aria-hidden="true">
              .
            </span>
          </h1>
          <div className="hero-summary">
            <Markdown text={section("summary").markdown.split(/\n\s*\n/)[0]} />
          </div>
          <div className="hero-actions flex flex-wrap gap-3">
            {chatLabels ? (
              <a className="button-secondary" href="#chat">
                {chatLabels.open}
              </a>
            ) : null}
            <a className="button-primary" href={`/${locale}/cv`}>
              {labels.viewCv}
              <span aria-hidden="true"> ↗</span>
            </a>
            <a className="button-secondary" href="#experience">
              {section("experience").title}
              <span aria-hidden="true"> ↓</span>
            </a>
          </div>
          <Contacts
            meta={cv.meta}
            label={labels.contact}
            newTabLabel={labels.newTab}
          />
        </div>
        <aside
          id="skills"
          className="competencies"
          aria-labelledby="competencies-title"
        >
          <p className="section-index" aria-hidden="true">
            01 /
          </p>
          <h2 id="competencies-title">{section("skills").title}</h2>
          <Skills cv={cv} />
        </aside>
      </section>
      <section
        id="experience"
        className="content-section"
        aria-labelledby="experience-title"
      >
        <div className="section-heading">
          <div>
            <p className="section-index" aria-hidden="true">
              02 /
            </p>
            <h2 id="experience-title">{labels.selectedExperience}</h2>
          </div>
          <a className="text-link" href={`/${locale}/cv#experience`}>
            {labels.viewCv}
            <span aria-hidden="true"> ↗</span>
          </a>
        </div>
        <Experience cv={cv} locale={locale} present={labels.present} compact />
      </section>
      <section
        id="education"
        className="content-section education-home grid gap-8 md:grid-cols-[1fr_2fr]"
        aria-labelledby="education-title"
      >
        <div>
          <p className="section-index" aria-hidden="true">
            03 /
          </p>
          <h2 id="education-title">{section("education").title}</h2>
        </div>
        <Education cv={cv} />
      </section>
      {chatLabels ? <ChatEntry locale={locale} labels={chatLabels} /> : null}
    </main>
  );
}
