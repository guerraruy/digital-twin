import type { PdfLocale } from "./pdf.ts";
import { profilePhotoPath } from "./profile-photo.ts";

/** Bump for layout CSS, fonts/typography, structural print markup, or relevant
 * rendering/generation configuration changes. M1-02 consumes this in its input
 * fingerprint; never derive template identity from generated PDF bytes.
 */
export const printTemplateVersion = 9;
const projectPrintTemplateVersion = 10;

const coursePrintTemplateVersion = 11;

export function cvPrintTemplateVersion(cv: {
  projects: readonly unknown[];
  meta?: { selectedCourses?: readonly unknown[] };
}) {
  if (cv.meta?.selectedCourses?.length) return coursePrintTemplateVersion;
  return cv.projects.length
    ? projectPrintTemplateVersion
    : printTemplateVersion;
}

/** Older snapshots retain the print inputs they were prepared with. */
export function reviewPrintTemplateVersion(
  version: number,
  locale: PdfLocale,
  presentation: Record<string, string>,
) {
  // The earlier portrait snapshot stored versions 5 and 6 as its base and
  // applied versions 7 and 8 only to the Italian PDF.
  if (locale === "it-IT" && Object.hasOwn(presentation, profilePhotoPath)) {
    if (version === 5) return 7;
    if (version === 6) return 8;
  }
  return version;
}

/** Abbreviate visible contact text while leaving the link destination intact. */
export function formatPrintContactUrl(url: string): string {
  const { host, pathname, search, hash } = new URL(url);
  return `${host.replace(/^www\./, "")}${pathname.replace(/\/+$/, "")}${search}${hash}`;
}

export function cvProjectPath(locale: string, id: string) {
  return `/${locale}/projects/${id.slice("projects-".length)}`;
}

export function printProjectUrl(
  siteUrl: string | undefined,
  locale: string,
  id: string,
) {
  return siteUrl ? new URL(cvProjectPath(locale, id), siteUrl).href : undefined;
}
