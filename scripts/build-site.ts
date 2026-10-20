import { spawn } from "node:child_process";
import { once } from "node:events";
import { lstat, unlink, writeFile, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { verifyPdfs } from "./verify-pdfs.ts";
import {
  deliveryState,
  verifyDeliveryOutput,
  deliveryRecordSchema,
} from "./lib/pdf-build.ts";
import { currentDownloadManifest } from "../lib/cv/pdf-download.ts";
import { safePdfPath } from "../lib/cv/pdf-files.ts";

export async function buildSite(preparation: boolean) {
  const root = process.cwd();
  const directory = preparation ? ".next-pdf" : ".next";
  const receipt = await safePdfPath(root, `${directory}/pdf-delivery.json`);
  try {
    if (!(await lstat(receipt)).isFile())
      throw new Error("Invalid build record");
    await unlink(receipt);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const before = preparation ? undefined : await deliveryState(root);
  if (!preparation) await verifyPdfs(root);
  const child = spawn(
    process.execPath,
    [resolve(root, "node_modules/next/dist/bin/next"), "build"],
    {
      cwd: root,
      stdio: "inherit",
      env: {
        ...process.env,
        NODE_ENV: "production",
        NEXT_TELEMETRY_DISABLED: "1",
        DIGITAL_TWIN_BUILD_MODE: preparation ? "pdf-preparation" : "final",
      },
    },
  );
  child.on("error", () => {});
  const [code] = await once(child, "exit");
  if (code !== 0) throw new Error("Next.js build failed");
  if (preparation) {
    await writeFile(
      receipt,
      JSON.stringify({
        schemaVersion: 1,
        mode: "pdf-preparation",
        deployable: false,
      }) + "\n",
      { flag: "wx" },
    );
    console.log(
      "PDF preparation only: .next-pdf is NOT deployable; run the final npm run build after generation",
    );
  } else {
    await verifyPdfs(root);
    if (before !== (await deliveryState(root)))
      throw new Error("PDF or rendering inputs changed during final build");
    await verifyDeliveryOutput(root, await currentDownloadManifest(root));
    const record = deliveryRecordSchema.parse({
      schemaVersion: 1,
      mode: "final",
      state: before,
      buildId: (
        await readFile(await safePdfPath(root, ".next/BUILD_ID"), "utf8")
      ).trim(),
    });
    await writeFile(receipt, JSON.stringify(record) + "\n", { flag: "wx" });
    console.log(
      "Final PDF delivery verified: current artifacts, localized HTML and exact cache rules",
    );
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    const args = process.argv.slice(2);
    if (args.length && !(args.length === 1 && args[0] === "--pdf-preparation"))
      throw new Error("Invalid build usage");
    await buildSite(args[0] === "--pdf-preparation");
  } catch {
    console.error(
      "Site build failed: verify approved inputs, PDF artifacts and final delivery output; nothing was repaired",
    );
    process.exitCode = 1;
  }
}
