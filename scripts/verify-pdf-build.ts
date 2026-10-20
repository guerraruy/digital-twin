import { verifyFinalBuild } from "./lib/pdf-build.ts";
try {
  if (process.argv.length !== 2)
    throw new Error("No build-directory override allowed");
  await verifyFinalBuild();
  console.log(
    "Final PDF build verified; preparation or stale output cannot pass this gate",
  );
} catch {
  console.error(
    "Final PDF build gate failed: run pdf:verify and a complete final npm run build; preparation output is not publishable",
  );
  process.exitCode = 1;
}
