import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { z } from "zod";
import { fromMarkdown } from "mdast-util-from-markdown";
import type { CvContent } from "../../lib/cv/schema.ts";
import { plain } from "../../lib/content/validation.ts";

export type PdfEvidence = {
  expectedText: string[];
  allowedUris: string[];
  requiredUris: string[];
};

export function pdfEvidence(cv: CvContent): PdfEvidence {
  const contacts = [
    ...(cv.meta.email ? [`mailto:${cv.meta.email}`] : []),
    ...cv.meta.links.map((link) => link.url),
  ];
  const uris = new Set(contacts);
  const blocks: string[] = [];
  function visit(node: { type?: string; url?: string; children?: unknown[] }) {
    if (node.url && !node.url.startsWith("#")) uris.add(node.url);
    // PDF extraction includes visual bullet markers between list paragraphs.
    // Verify each original text block instead of requiring bullets to disappear.
    if (node.type === "paragraph" || node.type === "heading")
      blocks.push(plain(node));
    node.children?.forEach((child) => visit(child as typeof node));
  }
  for (const section of cv.sections) visit(fromMarkdown(section.markdown));
  return {
    expectedText: [
      cv.meta.name,
      cv.meta.headline,
      ...cv.sections.map((section) => section.title),
      ...blocks,
      ...cv.experiences.flatMap((job) => [job.company, job.role]),
    ],
    allowedUris: [...uris],
    requiredUris: contacts,
  };
}

const resultSchema = z.strictObject({
  pageCount: z.number().int().positive().max(100),
  dimensions: z.array(z.tuple([z.number(), z.number()])),
  fontNames: z.array(z.string()),
});

export async function inspectPdf(
  root: string,
  path: string,
  evidence: PdfEvidence,
) {
  const python = resolve(
    root,
    "services/knowledge/.venv",
    process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
  );
  return new Promise<z.infer<typeof resultSchema>>((accept, reject) => {
    const child = execFile(
      python,
      [resolve(root, "scripts/inspect-pdf.py")],
      {
        cwd: root,
        timeout: 15000,
        maxBuffer: 64 * 1024,
        env: {
          PATH: process.env.PATH,
          NODE_ENV: "production",
          PYTHONDONTWRITEBYTECODE: "1",
          PYTHONUTF8: "1",
        },
      },
      (error, stdout, stderr) => {
        if (error) {
          reject(
            new Error(
              /^PDF inspection failed: [A-Za-z0-9 ,]+\n$/.test(stderr)
                ? stderr.trim()
                : "PDF inspection failed; check structure, A4 dimensions, approved text and contacts",
            ),
          );
          return;
        }
        try {
          accept(resultSchema.parse(JSON.parse(stdout)));
        } catch {
          reject(new Error("Invalid PDF inspection result"));
        }
      },
    );
    child.stdin?.on("error", () => {});
    child.stdin?.end(JSON.stringify({ path, ...evidence }));
  });
}
