import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { finalizeHtml, transitionStyle } from "../../scripts/lib/csp";

const roots: string[] = [];
const script = resolve("scripts/finalize-csp.ts");
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "digital-twin-csp-inventory-"));
  roots.push(root);
  const put = async (path: string, text: string) => {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text);
  };
  await put(
    "node_modules/next/package.json",
    JSON.stringify({ version: "16.4.6" }),
  );
  await put(
    "node_modules/next-themes/package.json",
    JSON.stringify({ version: "0.4.6" }),
  );
  await put("node_modules/next-themes/dist/index.mjs", transitionStyle);
  await put(
    "content/cv.md",
    await readFile("tests/fixtures/cv/valid.md", "utf8"),
  );
  await put(
    "content/sources.yaml",
    "sources:\n  - id: canonical-cv\n    source_type: cv\n    path: content/cv.md\n    visibility: public\n    status: approved\n",
  );
  const routes: Record<string, Record<string, unknown>> = {};
  const names = [
    "/_not-found",
    "/_global-error",
    ...["en-US", "it-IT", "pt-BR"].flatMap((locale) =>
      ["", "/cv", "/cv/print", "/courses", "/404"].map(
        (suffix) => `/${locale}${suffix}`,
      ),
    ),
  ];
  const html = finalizeHtml(
    '<!DOCTYPE html><html lang="en-US"><head></head><body><main>Public synthetic fixture</main><script>self.__next_f=[]</script></body></html>',
  ).html;
  for (const name of names) {
    routes[name] = {
      initialRevalidateSeconds: false,
      compute: "static",
      response: "complete",
    };
    await put(`.next/server/app${name}.html`, html);
  }
  for (const [route, contentType] of [
    ["/robots.txt", "text/plain"],
    ["/sitemap.xml", "application/xml"],
  ]) {
    routes[route] = {
      initialRevalidateSeconds: false,
      compute: "static",
      response: "complete",
      routeType: "route",
      initialHeaders: { "content-type": contentType },
    };
  }
  const manifest = {
    version: 4,
    routes,
    dynamicRoutes: { "/[locale]/cv/print": { fallback: false } },
  };
  return {
    root,
    manifest,
    put,
    async verify() {
      await put(".next/prerender-manifest.json", JSON.stringify(manifest));
      return spawnSync(
        process.execPath,
        ["--experimental-strip-types", script, "--verify"],
        { cwd: root, encoding: "utf8" },
      );
    },
  };
}

describe("static CSP print-route inventory boundary", () => {
  it("accepts static crawler responses and finalizes only HTML", async () => {
    const result = await (await fixture()).verify();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("17 static HTML documents");
  });
  it("rejects crawler routes presented as HTML", async () => {
    const f = await fixture();
    f.manifest.routes["/sitemap.xml"].initialHeaders = {
      "content-type": "text/html",
    };
    expect((await f.verify()).stderr).toContain(
      "unexpected crawler route type",
    );
  });
  it("requires each print document even when omitted from the manifest", async () => {
    const f = await fixture();
    delete f.manifest.routes["/pt-BR/cv/print"];
    const result = await f.verify();
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(
      "missing required public route pt-BR/cv/print.html",
    );
  });
  it.each(["/en-US/cv/print/debug", "/en-US/cv/preview", "/fr-FR/cv/print"])(
    "rejects unapproved route %s",
    async (route) => {
      const f = await fixture();
      f.manifest.routes[route] = { ...f.manifest.routes["/en-US/cv/print"] };
      const result = await f.verify();
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain("unreviewed route family");
    },
  );
  it("rejects nonstatic print delivery", async () => {
    const f = await fixture();
    f.manifest.routes["/it-IT/cv/print"].initialRevalidateSeconds = 60;
    expect((await f.verify()).stderr).toContain(
      "route must be completely static",
    );
  });
  it("rejects print fallback and missing output files", async () => {
    const f = await fixture();
    f.manifest.dynamicRoutes["/[locale]/cv/print"].fallback = true;
    expect((await f.verify()).stderr).toContain(
      "dynamic fallback cannot use finalized HTML",
    );
    f.manifest.dynamicRoutes["/[locale]/cv/print"].fallback = false;
    await rm(join(f.root, ".next/server/app/en-US/cv/print.html"));
    expect((await f.verify()).stderr).toContain(
      "HTML output and prerender route inventory disagree",
    );
  });
});
