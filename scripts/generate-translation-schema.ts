import { writeFile } from "node:fs/promises";
import { format } from "prettier";
import { translationJsonSchema } from "../lib/cv/translation-schema.ts";

await writeFile(
  "contracts/cv-translation.schema.json",
  await format(JSON.stringify(translationJsonSchema()), { parser: "json" }),
);
console.log("Wrote contracts/cv-translation.schema.json");
