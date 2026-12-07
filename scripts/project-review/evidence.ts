import { execFileSync } from "node:child_process";
import { realpath } from "node:fs/promises";
import { byteHash } from "../cv-review/candidate.ts";
import { makeWorkspace, writePrivate } from "../cv-review/workspace.ts";

const safePath = /^(?!.*(?:^|\/)\.{1,2}(?:\/|$))[A-Za-z0-9_][A-Za-z0-9_.\/-]*$/;
const forbidden =
  /(?:^|\/)(?:\.[^/]+|node_modules|credentials?|secrets?)(?:\/|$)|\.(?:env|pem|key|p12|pfx)$/i;

export async function inspectRevision(
  root: string,
  directory: string,
  ref: string,
  paths: string[],
) {
  if (
    !paths.length ||
    paths.length > 40 ||
    new Set(paths).size !== paths.length ||
    paths.some(
      (path) =>
        !safePath.test(path) || forbidden.test(path) || path.includes("//"),
    )
  )
    throw new Error(
      "Select up to 40 distinct, ordinary, authorized evidence paths.",
    );
  const cwd = await realpath(directory);
  function git(args: string[]) {
    return execFileSync("git", ["--literal-pathspecs", ...args], {
      cwd,
      timeout: 10000,
      maxBuffer: 512 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
      env: {
        PATH: process.env.PATH,
        NODE_ENV: "development",
        GIT_CONFIG_GLOBAL: "/dev/null",
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_TERMINAL_PROMPT: "0",
        GIT_NO_REPLACE_OBJECTS: "1",
        GIT_NO_LAZY_FETCH: "1",
      },
    });
  }
  const revision = git([
    "rev-parse",
    "--verify",
    "--end-of-options",
    `${ref}^{commit}`,
  ])
    .toString()
    .trim();
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(revision))
    throw new Error("Could not pin an authorized commit.");
  const workspace = await makeWorkspace(root, "project-evidence");
  const files = [];
  for (const path of paths) {
    const item = git([
      "ls-tree",
      "--full-tree",
      "-z",
      revision,
      "--",
      path,
    ]).toString();
    const entry =
      /^(100644|100755) blob ([a-f0-9]{40}|[a-f0-9]{64})\t([^\0]+)\0$/.exec(
        item,
      );
    if (!entry || entry[3] !== path)
      throw new Error(
        "Evidence must be a regular tracked blob at the pinned revision.",
      );
    const bytes = git(["cat-file", "blob", entry[2]]);
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (bytes.includes(0)) throw new Error("Evidence must be text.");
    await writePrivate(workspace, `evidence/${path}`, bytes);
    files.push({ path, sha256: byteHash(bytes) });
  }
  await writePrivate(
    workspace,
    "inspection.json",
    JSON.stringify({ revision, files }, null, 2),
  );
  return { workspace, fileCount: files.length };
}
