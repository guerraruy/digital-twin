import { readFile } from "node:fs/promises";
import { parseCv, CvValidationError } from "../lib/cv/parse.ts";

const args = process.argv.slice(2);
if (args.length > 1 || args.some((arg) => arg.startsWith("-"))) {
  console.error("Usage: npm run validate:cv -- [path/to/cv.md]");
  process.exitCode = 1;
} else {
  const path = args[0] ?? "content/cv.md";
  try {
    const source = await readFile(path, "utf8");
    const cv = parseCv(source);
    console.log(
      `CV valid: ${cv.sections.length} sections; contentHash=${cv.contentHash}`,
    );
  } catch (error) {
    if (error instanceof CvValidationError) {
      for (const issue of error.issues) {
        console.error(
          `CV invalid at line ${issue.line} [${issue.field}]: ${issue.message}`,
        );
      }
    } else {
      console.error(
        "CV validation failed: unable to read source or normalize validated data",
      );
    }
    process.exitCode = 1;
  }
}
