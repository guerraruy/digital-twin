// Test-only oracle: exercise unchanged production TypeScript parsers on real files.
import { readFileSync } from "node:fs";
import { parseCv } from "../../../lib/cv/parse.ts";
import { parseCourse } from "../../../lib/courses/parse.ts";
import { resolvePublicSources } from "../../../lib/rag/manifest.ts";
import { canonicalJson } from "../../../lib/cv/normalize.ts";
import { readYaml } from "../../../lib/content/validation.ts";
import { z } from "zod";
const requests = JSON.parse(readFileSync(0, "utf8"));
const results = [];
for (const request of requests) {
  try {
    const value =
      request.kind === "manifest"
        ? await resolvePublicSources(request.path)
        : request.kind === "canonical"
          ? canonicalJson(request.value)
          : request.kind === "yaml"
            ? readYaml(readFileSync(request.path, "utf8"), z.unknown())
            : request.kind === "cv"
              ? parseCv(readFileSync(request.path, "utf8"))
              : parseCourse(readFileSync(request.path, "utf8"), request.asOf);
    results.push({ ok: true, value });
  } catch {
    results.push({ ok: false });
  }
}
process.stdout.write(JSON.stringify(results));
