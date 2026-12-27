import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { currentPdfBundles } from "../../lib/cv/pdf-current.ts";
import type { PdfLocale } from "../../lib/cv/pdf.ts";
import {
  formatPrintContactUrl,
  printProjectUrl,
} from "../../lib/cv/print-template.ts";
import type { CvContent } from "../../lib/cv/schema.ts";
import { pdfEvidence } from "./pdf-inspection.ts";

/** Shared approved identities and complete localized evidence; no render or publication. */
export async function currentPdfInputs(root: string) {
  return Promise.all(
    (await currentPdfBundles(root)).map(async ({ input, content }) => {
      const messages = JSON.parse(
        await readFile(resolve(root, `messages/${input.locale}.json`), "utf8"),
      );
      return {
        input,
        evidence: localizedPdfEvidence(
          content,
          input.locale,
          messages.Portfolio?.present,
          messages.Courses?.certificate,
        ),
      };
    }),
  );
}

export function localizedPdfEvidence(
  content: CvContent,
  locale: PdfLocale,
  present: unknown,
  certificate?: unknown,
) {
  if (typeof present !== "string") throw new Error("Invalid print date label");
  const evidence = pdfEvidence(content);
  for (const course of content.meta.selectedCourses ?? []) {
    if (typeof certificate !== "string" || !certificate.trim())
      throw new Error("Missing certificate link label");
    evidence.expectedText.push(
      course.title,
      `${course.provider} · ${course.completedAt.slice(0, 4)} · ${certificate}`,
    );
    evidence.allowedUris.push(course.certificateUrl);
    evidence.requiredUris.push(course.certificateUrl);
  }
  for (const { id } of content.projects) {
    const url = printProjectUrl(content.meta.siteUrl, locale, id);
    if (url) {
      if (!evidence.allowedUris.includes(url)) evidence.allowedUris.push(url);
      if (!evidence.requiredUris.includes(url)) evidence.requiredUris.push(url);
    }
  }
  // Independent evidence expectations for both print routes.
  const date = new Intl.DateTimeFormat(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const format = (month: string) =>
    date.format(new Date(`${month}-01T00:00:00Z`));
  evidence.expectedText.push(
    ...[content.meta.location, content.meta.email].filter(
      (value): value is string => !!value,
    ),
    ...content.meta.links.map(
      ({ label, url }) => `${label}: ${formatPrintContactUrl(url)}`,
    ),
    ...content.projects.map(({ title }) => title),
    ...content.experiences.flatMap((job) => [
      format(job.start),
      job.end === "Present" ? present : format(job.end),
      ...(job.location ? [job.location] : []),
    ]),
  );
  return evidence;
}
