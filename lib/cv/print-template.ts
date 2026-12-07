/** Bump for layout CSS, fonts/typography, structural print markup, or relevant
 * rendering/generation configuration changes. M1-02 consumes this in its input
 * fingerprint; never derive template identity from generated PDF bytes.
 */
export const printTemplateVersion = 5;

/** Only documents that render the new section consume its template revision. */
export function cvPrintTemplateVersion(cv: { projects: readonly unknown[] }) {
  return cv.projects.length ? 6 : printTemplateVersion;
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
