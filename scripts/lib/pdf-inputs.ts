import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { currentPdfBundles } from "../../lib/cv/pdf-current.ts";
import { pdfEvidence } from "./pdf-inspection.ts";

/** Shared approved identities and complete localized evidence; no render or publication. */
export async function currentPdfInputs(root: string) {
  return Promise.all(
    (await currentPdfBundles(root)).map(async ({ input, content }) => {
      const locale = input.locale;
      const evidence = pdfEvidence(content);
      const messages = JSON.parse(
        await readFile(resolve(root, `messages/${locale}.json`), "utf8"),
      );
      if (typeof messages.Portfolio?.present !== "string")
        throw new Error("Invalid print date label");
      // Independent evidence expectations, not an alternate renderer or layout.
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
        ...content.meta.links.flatMap((link) => [link.label, link.url]),
        ...content.experiences.flatMap((job) => [
          format(job.start),
          job.end === "Present" ? messages.Portfolio.present : format(job.end),
          ...(job.location ? [job.location] : []),
        ]),
      );
      return { input, evidence };
    }),
  );
}
