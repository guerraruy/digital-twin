import { unlink } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import {
  makePdfManifest,
  parsePdfManifest,
  pdfFilename,
  pdfInputHash,
  type PdfEntry,
  type PdfLocale,
} from "../../lib/cv/pdf.ts";
import {
  artifactDigest,
  readPdfArtifact,
  readPdfManifest,
} from "../../lib/cv/pdf-files.ts";
import { hashSchema } from "../../lib/cv/translation-schema.ts";
import {
  availablePort,
  launchPdfBrowser,
  renderPdf,
} from "../lib/pdf-browser.ts";
import { localizedPdfEvidence } from "../lib/pdf-inputs.ts";
import { inspectPdf, type PdfEvidence } from "../lib/pdf-inspection.ts";
import type { Candidate } from "./candidate.ts";
import {
  type Presentation,
  readPrivate,
  readPrivateJson,
  readRegular,
  servePreview,
  writePrivate,
} from "./workspace.ts";

const manifestPath = "candidate-pdfs/pdf-manifest.json";
const receiptPath = "candidate-pdfs/receipt.json";
export const candidatePdfDirectory = "candidate-pdfs/files";
const disposition = z.enum(["generated", "reused candidate", "reused public"]);
const receiptSchema = z.strictObject({
  candidateId: hashSchema,
  manifestSha256: hashSchema,
  disposition: z.strictObject({
    "en-US": disposition,
    "it-IT": disposition,
    "pt-BR": disposition,
  }),
});

type PdfCandidate = Pick<Candidate, "id"> & {
  locales: Pick<Candidate["locales"][number], "locale" | "pdfInput">[];
};

async function readReviewPdfs(workspace: string, candidate: PdfCandidate) {
  const receipt = receiptSchema.parse(
    await readPrivateJson(workspace, receiptPath),
  );
  const raw = await readPrivate(workspace, manifestPath);
  if (
    receipt.candidateId !== candidate.id ||
    receipt.manifestSha256 !== artifactDigest(raw)
  )
    throw new Error(
      "Candidate PDF receipt does not match the reviewed snapshot and manifest.",
    );
  const manifest = parsePdfManifest(JSON.parse(raw.toString("utf8")));
  for (const { locale, pdfInput } of candidate.locales)
    if (manifest.locales[locale].inputHash !== pdfInputHash(pdfInput))
      throw new Error(`Candidate PDF input fingerprint mismatch [${locale}].`);
  return { receipt, manifest };
}

export async function verifyReviewPdfs(
  workspace: string,
  candidate: PdfCandidate,
) {
  const pdfs = await readReviewPdfs(workspace, candidate);
  const artifacts = new Map<PdfLocale, { entry: PdfEntry; bytes: Buffer }>();
  for (const { locale } of candidate.locales) {
    try {
      const entry = pdfs.manifest.locales[locale];
      const { bytes } = await readPdfArtifact(
        workspace,
        candidatePdfDirectory,
        entry,
      );
      artifacts.set(locale, { entry, bytes });
    } catch {
      throw new Error(
        `Candidate PDF is missing, unsafe or corrupt [${locale}].`,
      );
    }
  }
  return { ...pdfs, artifacts };
}

async function copyVerifiedPdf(
  root: string,
  workspace: string,
  source: string,
  directory: string,
  entry: PdfEntry,
  evidence: PdfEvidence,
) {
  let bytes: Buffer;
  try {
    ({ bytes } = await readPdfArtifact(source, directory, entry));
  } catch {
    return false;
  }
  const relativePath = `${candidatePdfDirectory}/${entry.filename}`;
  await writePrivate(workspace, relativePath, bytes);
  const path = join(workspace, relativePath);
  try {
    if ((await inspectPdf(root, path, evidence)).pageCount === entry.pageCount)
      return true;
  } catch {
    // Unverified bytes cannot be included in the new candidate.
  }
  await unlink(path);
  return false;
}

export async function prepareReviewPdfs(
  root: string,
  workspace: string,
  files: Presentation,
  candidate: Candidate,
  previous?: { workspace: string; candidate: Candidate },
) {
  const prior =
    previous &&
    (await readReviewPdfs(previous.workspace, previous.candidate).catch(() => {
      console.warn(
        "Prior candidate PDF receipt or manifest was rejected for reuse.",
      );
      return undefined;
    }));
  const published = await readPdfManifest(root).catch(() => {
    console.warn("Public PDF manifest was rejected for private reuse.");
    return undefined;
  });
  const retained = await readRegular(root, "release/pdfs/pdf-manifest.json")
    .then((raw) => parsePdfManifest(JSON.parse(raw.toString("utf8"))))
    .catch(() => undefined);
  const sources = [
    ...(prior && previous
      ? [
          {
            workspace: previous.workspace,
            directory: candidatePdfDirectory,
            manifest: prior.manifest,
            disposition: "reused candidate" as const,
          },
        ]
      : []),
    ...(published
      ? [
          {
            workspace: root,
            directory: "public/cv",
            manifest: published,
            disposition: "reused public" as const,
          },
        ]
      : []),
    ...(retained
      ? [
          {
            workspace: root,
            directory: "release/pdfs",
            manifest: retained,
            disposition: "reused public" as const,
          },
        ]
      : []),
  ];
  const inputs = candidate.locales.map(({ locale, pdfInput, bundle }) => {
    const messages = JSON.parse(
      files.get(`messages/${locale}.json`)!.toString("utf8"),
    );
    return {
      input: pdfInput,
      evidence: localizedPdfEvidence(
        bundle.content,
        locale,
        messages.Portfolio?.present,
        messages.Courses?.certificate,
      ),
    };
  });
  const entries: PdfEntry[] = [];
  const dispositions: Partial<z.infer<typeof receiptSchema>["disposition"]> =
    {};
  const pending: typeof inputs = [];
  for (const item of inputs) {
    const { locale } = item.input;
    for (const source of sources) {
      const entry = source.manifest.locales[locale];
      if (entry.inputHash !== pdfInputHash(item.input)) continue;
      if (
        await copyVerifiedPdf(
          root,
          workspace,
          source.workspace,
          source.directory,
          entry,
          item.evidence,
        )
      ) {
        entries.push(entry);
        dispositions[locale] = source.disposition;
        break;
      }
      console.warn(
        `${locale}: rejected ${source.disposition === "reused candidate" ? "prior candidate" : "public"} PDF bytes for reuse.`,
      );
    }
    if (!dispositions[locale]) pending.push(item);
  }
  if (pending.length) {
    await servePreview(
      root,
      workspace,
      files,
      candidate,
      await availablePort(),
      {
        render: async (origin) => {
          const { browser, renderer, close } = await launchPdfBrowser(root, {
            env: { PATH: process.env.PATH, HOME: workspace, TMPDIR: workspace },
          });
          try {
            for (const { input, evidence } of pending) {
              const bytes = await renderPdf(browser, origin, input, evidence, {
                candidateId: candidate.id,
              });
              const filename = pdfFilename(input);
              const path = `${candidatePdfDirectory}/${filename}`;
              await writePrivate(workspace, path, bytes);
              const { pageCount } = await inspectPdf(
                root,
                join(workspace, path),
                evidence,
              );
              entries.push({
                ...input,
                inputHash: pdfInputHash(input),
                filename,
                url: `/cv/${filename}`,
                artifactSha256: artifactDigest(bytes),
                byteLength: bytes.length,
                pageCount,
                renderer,
              });
              dispositions[input.locale] = "generated";
            }
          } finally {
            await close();
          }
        },
      },
    );
  }
  const manifest = makePdfManifest(entries);
  const raw = Buffer.from(JSON.stringify(manifest, null, 2) + "\n");
  const receipt = receiptSchema.parse({
    candidateId: candidate.id,
    manifestSha256: artifactDigest(raw),
    disposition: dispositions,
  });
  await writePrivate(workspace, manifestPath, raw);
  await writePrivate(
    workspace,
    receiptPath,
    JSON.stringify(receipt, null, 2) + "\n",
  );
  return { receipt, manifest };
}
