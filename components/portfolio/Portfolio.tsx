import { builtProvider } from "../../lib/ai/chat-profile";
import type { CvContent } from "../../lib/cv/schema";
import type { CourseDocument } from "../../lib/courses/schema";
import { residenceLabel } from "../../i18n/presentation-location";
import type { Locale } from "../../i18n/routing";
import type en from "../../messages/en-US.json";
import Contacts from "../cv/Contacts";
import Experience from "../cv/Experience";
import PdfDownload from "../cv/PdfDownload";
import ProfilePhotoZoom from "../cv/ProfilePhotoZoom";
import { Education, Skills } from "../cv/Sections";
import ChatEntry from "../chat/ChatEntry";
import type { CitationTitles } from "../chat/ChatPanel";
import { ProjectCards, projectHref } from "../projects/Projects";
import { projectLabels } from "../../lib/projects/labels";
import type { LocalizedProject } from "../../lib/projects/parse";
import Icon from "../Icon";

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
  enlargePhoto: string;
  closePhoto: string;
};
export type HomeLabels = typeof en.Home;
export type HomeChatLabels = typeof en.Chat;

export function chatPresentation(messages: HomeChatLabels) {
  const openai = builtProvider() === "openai";
  const { privacyProvidersOpenAI, networkLlmDetailOpenAI, ...common } =
    messages;
  const chatLabels = openai
    ? {
        ...common,
        privacyProviders: privacyProvidersOpenAI,
        networkLlmDetail: networkLlmDetailOpenAI,
      }
    : common;
  const provider = openai
    ? { name: "OpenAI", href: "https://openai.com/policies/privacy-policy/" }
    : { name: "Google Gemini", href: "https://ai.google.dev/gemini-api/terms" };
  return { chatLabels, provider };
}

export default function Portfolio({
  cv,
  locale,
  labels,
  home,
  chatLabels: messages,
  download,
  courses,
  projects = [],
  reviewOnly = false,
}: {
  cv: CvContent;
  locale: Locale;
  labels: PageLabels;
  home: HomeLabels;
  chatLabels: HomeChatLabels;
  download?: { url: string; filename: string };
  courses: CourseDocument[];
  projects?: LocalizedProject[];
  reviewOnly?: boolean;
}) {
  const { chatLabels, provider } = chatPresentation(messages);
  const section = (id: string) => cv.sections.find((item) => item.id === id)!;
  const citationTitles: CitationTitles = Object.fromEntries([
    ...cv.sections.map(({ id, title }) => [
      `/${locale}/cv#${id}`,
      { title, lang: locale },
    ]),
    ...courses.flatMap(({ meta, sections, modules }) =>
      [...sections, ...modules].map(({ id, title }) => [
        `/${locale}/courses/${meta.slug}#${id}`,
        { title, lang: meta.sourceLocale },
      ]),
    ),
    ...projects.flatMap(({ meta, sections }) =>
      sections.map(({ id, title }) => [
        `${projectHref(locale, meta.slug)}#${id}`,
        { title, lang: locale },
      ]),
    ),
  ]);
  return (
    <main id="main" tabIndex={-1} className="site-container portfolio">
      <div className="portfolio-top">
        <section id="summary" className="hero" aria-labelledby="hero-name">
          <p className="eyebrow">
            <span aria-hidden="true" />
            {home.specialization}
          </p>
          <div className="hero-identity">
            <ProfilePhotoZoom
              className="hero-photo"
              name={cv.meta.name}
              enlarge={labels.enlargePhoto}
              close={labels.closePhoto}
            />
            <div>
              <h1 id="hero-name">
                {cv.meta.name}
                <span className="name-period" aria-hidden="true">
                  .
                </span>
              </h1>
              <p className="hero-role">{cv.meta.headline}</p>
            </div>
          </div>
          <div className="hero-summary">
            <p>{home.intro}</p>
          </div>
          <div className="hero-actions">
            <a className="button-primary" href="#experience">
              {home.experienceAction}
              <Icon name="arrow" />
            </a>
            <a className="assistant-link" href="#chat">
              <Icon name="spark" />
              {chatLabels.open}
            </a>
          </div>
          {download && (
            <p className="hero-download">
              <PdfDownload download={download} label={labels.downloadPdf} />
            </p>
          )}
          <div className="hero-contacts">
            <a
              className="hero-cv-link"
              href={`/${locale}/cv`}
              aria-label={labels.viewCv}
            >
              {home.cvPage}
            </a>
            {cv.meta.location && (
              <p className="hero-location">
                <Icon name="pin" />
                {residenceLabel(cv.meta.location, locale)}
              </p>
            )}
            <Contacts
              meta={cv.meta}
              locale={locale}
              label={labels.contact}
              newTabLabel={labels.newTab}
              emailLabel={home.email}
              showLocation={false}
            />
          </div>
        </section>
        <ChatEntry
          locale={locale}
          labels={chatLabels}
          citationTitles={citationTitles}
          reviewOnly={reviewOnly}
          projectsLabel={
            projects.length ? projectLabels(locale).projects : undefined
          }
        />
      </div>
      <ul className="portfolio-highlights">
        <li>
          <span className="highlight-icon">
            <Icon name="code" />
          </span>
          <div>
            <strong>10+</strong>
            <span>{home.experienceHighlight}</span>
          </div>
        </li>
        <li>
          <span className="highlight-icon">
            <Icon name="globe" />
          </span>
          <div>
            <strong>{home.internationalHighlight}</strong>
            <span>{home.internationalDetail}</span>
          </div>
        </li>
        <li>
          <span className="highlight-icon">
            <Icon name="cap" />
          </span>
          <div>
            <strong>{home.educationHighlight}</strong>
            <span>UNICAMP</span>
          </div>
        </li>
      </ul>
      <section
        id="experience"
        className="content-section"
        aria-labelledby="experience-title"
      >
        <div className="section-heading">
          <h2 id="experience-title">{labels.selectedExperience}</h2>
          <a className="text-link" href={`/${locale}/cv#experience`}>
            {labels.viewCv}
            <Icon name="arrow" />
          </a>
        </div>
        <Experience cv={cv} locale={locale} present={labels.present} compact />
      </section>
      <ProjectCards locale={locale} projects={projects} />
      <section
        id="skills"
        className="content-section competencies"
        aria-labelledby="competencies-title"
      >
        <h2 id="competencies-title">{section("skills").title}</h2>
        <Skills cv={cv} />
      </section>
      <section
        id="education"
        className="content-section education-home"
        aria-labelledby="education-title"
      >
        <div>
          <h2 id="education-title">{section("education").title}</h2>
          <Education cv={cv} />
        </div>
        {courses.length > 0 && (
          <div>
            <h2>{home.learning}</h2>
            <ul className="home-courses">
              {courses.map(({ meta }) => (
                <li key={meta.id}>
                  <a
                    href={`/${locale}/courses/${meta.slug}`}
                    lang={meta.sourceLocale}
                  >
                    {meta.title}
                    <Icon name="arrow" />
                  </a>
                  <p>{meta.provider}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <section
        id="chat-privacy"
        className="content-section chat-privacy-details"
        aria-labelledby="chat-privacy-title"
        tabIndex={-1}
      >
        <h2 id="chat-privacy-title">{chatLabels.privacyLink}</h2>
        <p>{chatLabels.privacyProviders}</p>
        <p>{chatLabels.privacyStorage}</p>
        {cv.meta.email && (
          <p>
            {chatLabels.privacyContact}{" "}
            <a href={`mailto:${cv.meta.email}`}>{cv.meta.email}</a>
          </p>
        )}
        <p>
          <a href={provider.href}>{provider.name}</a>
          {" · "}
          <a href="https://www.voyageai.com/privacy">Voyage AI</a>
        </p>
      </section>
    </main>
  );
}
