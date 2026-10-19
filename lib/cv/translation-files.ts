import { lstat, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { format } from "prettier";
import { resolvePublicSources } from "../rag/manifest.ts";
import { TranslationValidationError } from "./localize.ts";
import {
  cvLocales,
  type CvLocale,
  type TranslationBundle,
} from "./translation-schema.ts";

export async function approvedCv(root = process.cwd()) {
  const sources = await resolvePublicSources(root);
  const source = sources.find((item) => item.entry.source_type === "cv");
  if (!source || !("experiences" in source.document))
    throw new TranslationValidationError(
      "No public approved canonical CV source",
    );
  return source.document;
}

async function safePath(relative: string): Promise<string> {
  let current = process.cwd();
  for (const segment of relative.split("/")) {
    current = resolve(current, segment);
    try {
      if ((await lstat(current)).isSymbolicLink())
        throw new TranslationValidationError(
          "Symlinked translation artifacts are prohibited",
        );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return current;
}

export async function readBundle(
  locale: CvLocale,
): Promise<unknown | undefined> {
  if (!cvLocales.some((allowed) => allowed === locale))
    throw new TranslationValidationError("Unsupported CV locale");
  await safePath(`content/generated/cv.${locale}.json`);
  try {
    // Literal final paths keep Next's server output tracing bounded. Keep the
    // symlink preflight above and the same allowlisted CLI/runtime semantics.
    const readers = {
      "en-US": () =>
        readFile(
          resolve(process.cwd(), "content/generated/cv.en-US.json"),
          "utf8",
        ),
      "it-IT": () =>
        readFile(
          resolve(process.cwd(), "content/generated/cv.it-IT.json"),
          "utf8",
        ),
      "pt-BR": () =>
        readFile(
          resolve(process.cwd(), "content/generated/cv.pt-BR.json"),
          "utf8",
        ),
    };
    return JSON.parse(await readers[locale]()) as unknown;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new TranslationValidationError("Unable to read valid bundle JSON");
  }
}

export async function writeBundles(bundles: TranslationBundle[]) {
  if (
    bundles.some(
      (bundle) => !cvLocales.some((locale) => locale === bundle.locale),
    )
  )
    throw new TranslationValidationError("Unsupported CV locale");
  // All bundles are preflighted before this function; no network/provider step exists.
  const outputs = await Promise.all(
    bundles.map(async (bundle) => ({
      path: await safePath(`content/generated/cv.${bundle.locale}.json`),
      text: await format(JSON.stringify(bundle), { parser: "json" }),
    })),
  );
  await mkdir("content/generated", { recursive: true });
  for (const { path, text } of outputs) {
    // Exclusive temporary creation avoids following an existing temporary symlink.
    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, text, { flag: "wx" });
    await rename(temporary, path);
  }
}

export async function readAllBundles() {
  return Promise.all(
    cvLocales.map(async (locale) => ({
      locale,
      input: await readBundle(locale),
    })),
  );
}
