/** Bump for layout CSS, fonts/typography, structural print markup, or relevant
 * rendering/generation configuration changes. M1-02 consumes this in its input
 * fingerprint; never derive template identity from generated PDF bytes.
 */
export const printTemplateVersion = 5;

/** Abbreviate visible contact text while leaving the link destination intact. */
export function formatPrintContactUrl(url: string): string {
  const { host, pathname, search, hash } = new URL(url);
  return `${host.replace(/^www\./, "")}${pathname.replace(/\/+$/, "")}${search}${hash}`;
}
