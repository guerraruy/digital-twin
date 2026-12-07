import { writeFile } from "node:fs/promises";
import { format } from "prettier";
import { courseJsonSchema } from "../lib/courses/schema.ts";
import { projectJsonSchema } from "../lib/projects/schema.ts";
import { sourceJsonSchema } from "../lib/rag/manifest.ts";

for (const [path, schema] of [
  ["contracts/course.schema.json", courseJsonSchema()],
  ["contracts/project.schema.json", projectJsonSchema()],
  ["contracts/sources.schema.json", sourceJsonSchema()],
] as const) {
  await writeFile(
    path,
    await format(JSON.stringify(schema), { parser: "json" }),
  );
  console.log(`Wrote ${path}`);
}
