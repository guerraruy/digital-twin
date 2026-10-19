import {
  mkdtemp,
  mkdir,
  writeFile,
  rm,
  symlink,
  readFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import {
  parseManifest,
  resolvePublicSources,
  sourceJsonSchema,
} from "../../lib/rag/manifest.ts";
import { ContentValidationError } from "../../lib/content/validation.ts";

const roots: string[] = [];
const entry = {
  id: "course-synthetic",
  source_type: "course",
  path: "content/courses/synthetic-course.md",
  visibility: "public",
  status: "approved",
};
const serialize = (sources: unknown[]) => JSON.stringify({ sources }); // JSON is also YAML 1.2.
async function project(sources: unknown[] = [entry]) {
  const root = await mkdtemp(join(tmpdir(), "digital-twin-m003-"));
  roots.push(root);
  await mkdir(join(root, "content/courses"), { recursive: true });
  await writeFile(join(root, "content/sources.yaml"), serialize(sources));
  await writeFile(
    join(root, entry.path),
    await readFile("tests/fixtures/courses/valid.md"),
  );
  return root;
}
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("manifest-only publication authority", () => {
  it.each(["public", "private"])(
    "enforces every publication status for %s sources",
    async (visibility) => {
      for (const status of ["draft", "approved", "revoked"]) {
        const root = await project([{ ...entry, visibility, status }]);
        const result = await resolvePublicSources(root);
        expect(result).toHaveLength(
          visibility === "public" && status === "approved" ? 1 : 0,
        );
        if (result.length) expect(result[0].entry.id).toBe(entry.id);
      }
    },
  );
  it("does not discover or parse unregistered files or the template", async () => {
    const root = await project([]);
    await writeFile(
      join(root, "content/courses/_template.md"),
      "deliberately invalid",
    );
    await writeFile(
      join(root, "content/courses/unregistered.md"),
      "deliberately invalid",
    );
    expect(await resolvePublicSources(root)).toEqual([]);
  });
  it("fails closed when the manifest, a registered file or matching identity is missing", async () => {
    const root = await project();
    await rm(join(root, entry.path));
    await expect(resolvePublicSources(root)).rejects.toThrow();
    await rm(join(root, "content/sources.yaml"));
    await expect(resolvePublicSources(root)).rejects.toThrow();
  });
  it.each([
    { path: "content/courses/_template.md" },
    { path: "../outside.md" },
    { path: "/tmp/course.md" },
    { path: "content/courses/../cv.md" },
    { path: "content/courses/%2e%2e.md" },
    { path: "content\\courses\\example.md" },
    { path: "content/courses/Example.md" },
    { source_type: "github" },
    { source_type: "cv" },
    { status: "published" },
    { visibility: "hidden" },
    { phone: "+1-202-555-0100" },
  ])(
    "rejects unsafe paths, unsupported types and ambiguous authority %j",
    (change) => {
      expect(() => parseManifest(serialize([{ ...entry, ...change }]))).toThrow(
        ContentValidationError,
      );
    },
  );
  it("rejects duplicate IDs/paths and aliases, unknown keys and duplicate YAML keys", () => {
    for (const sources of [
      [entry, entry],
      [entry, { ...entry, id: "another" }],
      [entry, { ...entry, path: "content/courses/another.md" }],
    ])
      expect(() => parseManifest(serialize(sources))).toThrow(
        ContentValidationError,
      );
    for (const input of [
      "sources: []\nsources: []",
      "sources: &x []\nextra: *x",
      "sources: !unknown []",
      "sources: []\napproved: true",
    ])
      expect(() => parseManifest(input)).toThrow(ContentValidationError);
  });
  it.each([
    { id: "mismatched" },
    { path: "content/courses/different-slug.md" },
  ])(
    "checks course ID/path matches even when not published",
    async (change) => {
      const root = await project([{ ...entry, ...change, status: "draft" }]);
      if (change.path)
        await writeFile(
          join(root, change.path),
          await readFile("tests/fixtures/courses/valid.md"),
        );
      await expect(resolvePublicSources(root)).rejects.toThrow(
        ContentValidationError,
      );
    },
  );
  it("requires approval for the sole canonical CV without adding CV metadata fields", async () => {
    const cv = {
      id: "canonical-cv",
      source_type: "cv",
      path: "content/cv.md",
      visibility: "public",
      status: "approved",
    };
    const root = await project([cv, entry]);
    await writeFile(
      join(root, cv.path),
      await readFile("tests/fixtures/cv/valid.md"),
    );
    expect(
      (await resolvePublicSources(root)).map((source) => source.entry.id),
    ).toEqual(["canonical-cv", "course-synthetic"]);
    await writeFile(
      join(root, "content/sources.yaml"),
      serialize([{ ...cv, status: "draft" }]),
    );
    expect(await resolvePublicSources(root)).toEqual([]);
  });
  it("rejects symlinked registered sources and parent directories", async () => {
    const root = await project();
    await rm(join(root, entry.path));
    await symlink(
      join(process.cwd(), "tests/fixtures/courses/valid.md"),
      join(root, entry.path),
    );
    await expect(resolvePublicSources(root)).rejects.toThrow(
      ContentValidationError,
    );
    const other = await project();
    await rm(join(other, "content/courses"), { recursive: true });
    await symlink(
      join(root, "content/courses"),
      join(other, "content/courses"),
    );
    await expect(resolvePublicSources(other)).rejects.toThrow(
      ContentValidationError,
    );
  });
  it("keeps generated source schema current", async () => {
    expect(
      JSON.parse(await readFile("contracts/sources.schema.json", "utf8")),
    ).toEqual(sourceJsonSchema());
  });
});

describe("source validation CLI", () => {
  const run = (root: string) =>
    spawnSync(
      process.execPath,
      ["--experimental-strip-types", "scripts/validate-courses.ts", root],
      { encoding: "utf8" },
    );
  it("reports only eligible counts after real manifest/file validation", async () => {
    const result = run(await project());
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(
      "1 eligible public/approved sources; 1 courses",
    );
    expect(result.stdout).not.toContain("Synthetic");
  });
  it("rejects prohibited fields and template registration without leaking synthetic contact values", async () => {
    const root = await project();
    const source = await readFile(join(root, entry.path), "utf8");
    await writeFile(
      join(root, entry.path),
      source.replace(
        "schemaVersion: 1",
        "schemaVersion: 1\nphone: '+1-202-555-0100'",
      ),
    );
    let result = run(root);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Sources invalid at line");
    expect(result.stderr).not.toContain("+1-202-555-0100");
    expect(result.stdout).toBe("");
    await writeFile(
      join(root, "content/sources.yaml"),
      serialize([{ ...entry, path: "content/courses/_template.md" }]),
    );
    result = run(root);
    expect(result.status).toBe(1);
  });
  it("fails missing inputs and invalid arguments without filesystem dumps", () => {
    const result = run("/private/tmp/nonexistent-digital-twin-m003");
    expect(result.status).toBe(1);
    expect(result.stderr).not.toContain("ENOENT");
    expect(run("--unknown").status).toBe(1);
  });
});
