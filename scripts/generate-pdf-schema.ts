import { writeFile } from "node:fs/promises";
import { format } from "prettier";
import { pdfManifestJsonSchema } from "../lib/cv/pdf.ts";

await writeFile(
  "contracts/pdf-manifest.schema.json",
  await format(JSON.stringify(pdfManifestJsonSchema()), { parser: "json" }),
);
console.log("Wrote contracts/pdf-manifest.schema.json");
