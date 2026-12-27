import type { CvContent } from "../../lib/cv/schema";
import {
  cvPrintTemplateVersion,
  cvProjectPath,
  printProjectUrl,
} from "../../lib/cv/print-template";
import type { Locale } from "../../i18n/routing";
import type { PageLabels } from "../portfolio/Portfolio";
import PdfDownload from "./PdfDownload";
import ProfilePhoto from "./ProfilePhoto";
import ProfilePhotoZoom from "./ProfilePhotoZoom";
import CvSectionNav from "./CvSectionNav";
import Contacts from "./Contacts";
import PrintContacts from "./PrintContacts";
import Experience from "./Experience";
import Markdown from "./Markdown";
import { Education, Skills } from "./Sections";
import printStyles from "../../styles/CvPrint.module.css";
import { cvSectionOrder } from "../../lib/content/anchors";

export default function CvDocument({
  cv,
  locale,
  labels,
  variant = "screen",
  download,
}: {
  cv: CvContent;
  locale: Locale;
  labels: PageLabels & { certificate: string };
  variant?: "screen" | "print";
  download?: { url: string; filename: string };
}) {
  const section = (id: string) => cv.sections.find((item) => item.id === id)!;
  const projectsTitle = cv.sections.find(({ id }) => id === "projects")?.title;
  const courses = cv.meta.selectedCourses;
  const groups = cvSectionOrder.flatMap((id) => {
    if (id === "skills" && cv.projects.length) return [id, "projects"];
    if (id === "education" && courses) return [id, "certifications"];
    return [id];
  });
  return (
    <main
      id="main"
      tabIndex={-1}
      data-print-template-version={
        variant === "print" ? cvPrintTemplateVersion(cv) : undefined
      }
      className={`site-container ${printStyles.document} ${variant === "print" ? printStyles.printView : "cv-screen"}${courses ? " " + printStyles.withCourses : ""}`}
    >
      <div className="cv-intro">
        {variant === "print" ? (
          <ProfilePhoto className={printStyles.profilePhoto} />
        ) : (
          <ProfilePhotoZoom
            className="cv-photo"
            name={cv.meta.name}
            enlarge={labels.enlargePhoto}
            close={labels.closePhoto}
          />
        )}
        <p className="eyebrow">{labels.cv}</p>
        <h1>{cv.meta.name}</h1>
        <p className="cv-headline">{cv.meta.headline}</p>
        {variant === "print" ? (
          <PrintContacts
            meta={cv.meta}
            label={labels.contact}
            newTabLabel={labels.newTab}
          />
        ) : (
          <Contacts
            meta={cv.meta}
            label={labels.contact}
            newTabLabel={labels.newTab}
            locale={locale}
          />
        )}
        {variant === "screen" && download && (
          <p className="cv-download">
            <PdfDownload
              download={download}
              label={labels.downloadPdf}
              primary
            />
          </p>
        )}
      </div>
      <div className="cv-grid grid gap-12 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-20">
        {variant === "screen" && (
          <aside className="cv-sidebar">
            <CvSectionNav
              label={labels.onThisPage}
              sections={groups.map((id) => ({ id, title: section(id).title }))}
            />
            <a className="text-link" href={`/${locale}`}>
              ← {labels.backHome}
            </a>
          </aside>
        )}
        <article className="cv-body min-w-0" aria-label={labels.cv}>
          <section id="summary" className="content-section">
            <h2>{section("summary").title}</h2>
            <Markdown text={section("summary").markdown} />
          </section>
          <section id="experience" className="content-section">
            <h2>{section("experience").title}</h2>
            <Experience
              cv={cv}
              locale={locale}
              present={labels.present}
              print={variant === "print"}
            />
          </section>
          <section id="skills" className="content-section">
            <h2>{section("skills").title}</h2>
            <Skills cv={cv} />
          </section>
          {cv.projects.length > 0 && (
            <section id="projects" className="content-section">
              <h2>{projectsTitle}</h2>
              <ul role="list" className={printStyles.projects}>
                {cv.projects.map(({ id, title, markdown }) => {
                  const href =
                    variant === "print"
                      ? printProjectUrl(cv.meta.siteUrl, locale, id)
                      : cvProjectPath(locale, id);
                  return (
                    <li id={id} key={id}>
                      <h3>{href ? <a href={href}>{title}</a> : title}</h3>
                      <Markdown text={markdown} />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <section id="education" className="content-section">
            <h2>{section("education").title}</h2>
            <Education cv={cv} />
          </section>
          {courses && (
            <section id="certifications" className="content-section">
              <h2>{section("certifications").title}</h2>
              <ul role="list" className={printStyles.courses}>
                {courses.map(
                  ({ id, title, provider, completedAt, certificateUrl }) => (
                    <li key={id}>
                      <h3>{title}</h3>
                      <p>
                        {provider} · <time>{completedAt.slice(0, 4)}</time> ·{" "}
                        <a
                          href={certificateUrl}
                          aria-label={`${labels.certificate} — ${title}`}
                        >
                          {labels.certificate}
                        </a>
                      </p>
                    </li>
                  ),
                )}
              </ul>
            </section>
          )}
          <section id="languages" className="content-section">
            <h2>{section("languages").title}</h2>
            <Markdown text={section("languages").markdown} />
          </section>
        </article>
      </div>
    </main>
  );
}
