import { resolvePublicSources } from "../lib/rag/manifest.ts";
import { ContentValidationError } from "../lib/content/validation.ts";
import { CvValidationError } from "../lib/cv/parse.ts";

const args = process.argv.slice(2);
if (args.length > 1 || args.some((arg) => arg.startsWith("-"))) {
  console.error("Usage: npm run validate:courses -- [project-root]");
  process.exitCode = 1;
} else {
  try {
    const sources = await resolvePublicSources(args[0] ?? process.cwd());
    console.log(
      `Sources valid: ${sources.length} eligible public/approved sources; ${sources.filter((source) => source.entry.source_type === "course").length} courses`,
    );
  } catch (error) {
    if (
      error instanceof ContentValidationError ||
      error instanceof CvValidationError
    ) {
      for (const issue of error.issues)
        console.error(
          `Sources invalid at line ${issue.line} [${issue.field}]: ${issue.message}`,
        );
    } else {
      console.error(
        "Source validation failed: unable to read registered inputs; check manifest and source files",
      );
    }
    process.exitCode = 1;
  }
}
