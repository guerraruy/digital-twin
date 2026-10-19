import { writeFile } from "node:fs/promises";
import { format } from "prettier";
import { cvJsonSchema } from "../lib/cv/schema.ts";

await writeFile(
  "contracts/cv.schema.json",
  await format(JSON.stringify(cvJsonSchema()), { parser: "json" }),
);
console.log("Wrote contracts/cv.schema.json");
