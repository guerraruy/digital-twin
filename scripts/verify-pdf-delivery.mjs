import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import {
  currentDownloadManifest,
  pdfCacheControl,
} from "../lib/cv/pdf-download.ts";
import { artifactDigest } from "../lib/cv/pdf-files.ts";
import { pdfLocales } from "../lib/cv/pdf.ts";
import { assertDownloadHtml } from "./lib/pdf-build.ts";
import { launchPdfBrowser } from "./lib/pdf-browser.ts";

const origin = process.env.PDF_TEST_ORIGIN ?? "http://127.0.0.1:3115";
const address = new URL(origin);
assert.ok(
  ["127.0.0.1", "localhost"].includes(address.hostname) &&
    address.protocol === "http:",
);
const output =
  process.env.PDF_TEST_OUTPUT ??
  "/private/tmp/digital-twin-M1-03-stage-b-browser";
assert.ok(
  resolve(output).startsWith("/private/tmp/"),
  "Keep temporary evidence outside the repository",
);
await mkdir(output, { recursive: true });
const manifest = await currentDownloadManifest();
let http = 0,
  browserCases = 0;
for (const locale of pdfLocales) {
  const entry = manifest.locales[locale];
  const messages = JSON.parse(
    await readFile(`messages/${locale}.json`, "utf8"),
  );
  for (const suffix of ["", "/cv"]) {
    const response = await fetch(origin + `/${locale}${suffix}`, {
      headers: { cookie: `NEXT_LOCALE=${locale}` },
      redirect: "manual",
    });
    assert.equal(response.status, 200);
    assertDownloadHtml(
      await response.text(),
      entry,
      messages.Portfolio.downloadPdf,
    );
    assert.ok(!response.headers.get("cache-control")?.includes("immutable"));
    http++;
  }
  const pdf = await fetch(origin + entry.url, {
    headers: { cookie: "NEXT_LOCALE=pt-BR", "accept-language": "it-IT" },
    redirect: "manual",
  });
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  assert.equal(pdf.headers.get("cache-control"), pdfCacheControl);
  assert.equal(pdf.headers.get("location"), null);
  assert.equal(pdf.headers.get("set-cookie"), null);
  const bytes = new Uint8Array(await pdf.arrayBuffer());
  assert.equal(bytes.length, entry.byteLength);
  assert.equal(artifactDigest(bytes), entry.artifactSha256);
  http++;
  const print = await fetch(origin + `/${locale}/cv/print`);
  assert.equal(print.status, 200);
  assert.ok(!(await print.text()).includes(" download="));
  assert.ok(!print.headers.get("cache-control")?.includes("immutable"));
  http++;
}
for (const path of [
  "/cv/current.pdf",
  "/cv/ruy-guerra-cv-en-US-0000000000000000.pdf",
  "/cv/manifest.json",
  "/content/generated/pdf-manifest.json",
  "/fr-FR/cv",
  "/en-US/missing",
]) {
  const r = await fetch(origin + path, { redirect: "manual" });
  assert.equal(r.status, 404);
  assert.ok(!r.headers.get("cache-control")?.includes("immutable"));
  http++;
}
const redirect = await fetch(origin + "/cv", {
  headers: { cookie: "NEXT_LOCALE=it-IT" },
  redirect: "manual",
});
assert.ok([307, 308].includes(redirect.status));
assert.ok(!redirect.headers.get("cache-control")?.includes("immutable"));
http++;
console.log(
  `PDF HTTP: ${http} cases pass; three current byte-exact PDF responses, MIME/cache/no-redirect and HTML/error exclusions`,
);
const owned = await launchPdfBrowser(process.cwd());
console.log(`Owned verification browser PID: ${owned.process.pid}`);
try {
  for (const locale of pdfLocales) {
    const messages = JSON.parse(
      await readFile(`messages/${locale}.json`, "utf8"),
    );
    for (const scenario of [
      { width: 1440, theme: "light", keyboard: false, js: true },
      { width: 320, theme: "dark", keyboard: true, js: true },
      ...(locale === "en-US"
        ? [{ width: 390, theme: "dark", keyboard: true, js: false }]
        : []),
    ]) {
      const context = await owned.browser.newContext({
        viewport: { width: scenario.width, height: 1000 },
        colorScheme: scenario.theme,
        javaScriptEnabled: scenario.js,
        acceptDownloads: true,
      });
      try {
        await context.route("**/*", (route) =>
          new URL(route.request().url()).origin === origin
            ? route.continue()
            : route.abort(),
        );
        if (scenario.js)
          await context.addInitScript(
            (theme) => localStorage.setItem("digital-twin-theme", theme),
            scenario.theme,
          );
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(origin + `/${locale}/cv`);
        const link = page.getByRole("link", {
          name: messages.Portfolio.downloadPdf,
          exact: true,
        });
        await link.waitFor({ state: "visible" });
        assert.equal(await link.count(), 1);
        assert.equal(
          await link.getAttribute("href"),
          manifest.locales[locale].url,
        );
        assert.equal(
          await link.getAttribute("download"),
          manifest.locales[locale].filename,
        );
        if (scenario.keyboard) {
          let reached = false;
          for (let n = 0; n < 35; n++) {
            await page.keyboard.press("Tab");
            if (await link.evaluate((el) => document.activeElement === el)) {
              reached = true;
              break;
            }
          }
          assert.ok(reached, "Download must be keyboard reachable");
        } else await link.focus();
        const appearance = await link.evaluate((el) => {
          const r = el.getBoundingClientRect(),
            s = getComputedStyle(el);
          return {
            outline: s.outlineStyle,
            width: parseFloat(s.outlineWidth),
            color: s.color,
            background: getComputedStyle(document.body).backgroundColor,
            focus: s.outlineColor,
            overflow: document.documentElement.scrollWidth > innerWidth,
            x: r.x,
            right: r.right,
            viewport: innerWidth,
          };
        });
        assert.equal(appearance.outline, "solid");
        assert.ok(appearance.width >= 2);
        assert.ok(
          !appearance.overflow &&
            appearance.x >= 0 &&
            appearance.right <= appearance.viewport,
        );
        const luminance = (css) =>
          css
            .match(/[\d.]+/g)
            .slice(0, 3)
            .map(Number)
            .map((v) => {
              v /= 255;
              return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
            })
            .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
        const contrast = (a, b) => {
          a = luminance(a);
          b = luminance(b);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        };
        assert.ok(contrast(appearance.color, appearance.background) >= 4.5);
        assert.ok(contrast(appearance.focus, appearance.background) >= 3);
        await page.screenshot({
          path: `${output}/${locale}-${scenario.width}-${scenario.theme}-${scenario.js ? "js" : "no-js"}.png`,
          fullPage: false,
        });
        const pending = page.waitForEvent("download");
        if (scenario.keyboard) await page.keyboard.press("Enter");
        else await link.click();
        const download = await pending;
        assert.equal(
          download.suggestedFilename(),
          manifest.locales[locale].filename,
        );
        const target = `${output}/${manifest.locales[locale].filename}`;
        await download.saveAs(target);
        assert.equal(
          artifactDigest(await readFile(target)),
          manifest.locales[locale].artifactSha256,
        );
        assert.equal(await download.failure(), null);
        assert.deepEqual(errors, []);
        console.log(
          `${locale} ${scenario.width}px ${scenario.theme} ${scenario.js ? "JS" : "no-JS"}: native ${scenario.keyboard ? "keyboard" : "mouse"} download, focus, contrast and layout pass`,
        );
        browserCases++;
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await owned.close();
}
console.log(
  `PDF browser: ${browserCases} scenarios pass; owned browser exited, temporary evidence at ${output}`,
);
