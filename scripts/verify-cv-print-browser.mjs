// Reuses an existing isolated Chrome CDP session, as the theme harness does.
// Never launches/installs a browser or generates PDFs. Native preview is manual.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { cvPrintTemplateVersion } from "../lib/cv/print-template.ts";

const origin = process.env.PRINT_TEST_ORIGIN ?? "http://127.0.0.1:3111";
const cdp = process.env.PRINT_TEST_CDP ?? "http://127.0.0.1:9239";
const output =
  process.env.PRINT_TEST_OUTPUT ?? "/private/tmp/digital-twin-M1-01-browser";
for (const url of [origin, cdp])
  if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname))
    throw Error("Use isolated loopback servers only");

// Fail before creating output if no previously available session exists.
const version = await (await fetch(`${cdp}/json/version`)).json();
const results = [];
await mkdir(output, { recursive: true });
for (const locale of ["en-US", "it-IT", "pt-BR"]) {
  const { content: cv } = JSON.parse(
    await readFile(`content/generated/cv.${locale}.json`, "utf8"),
  );
  const printTemplateVersion = cvPrintTemplateVersion(cv);
  for (const preference of ["light", "dark", "system", "no-js"]) {
    const target = await (
      await fetch(`${cdp}/json/new?about:blank`, { method: "PUT" })
    ).json();
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });
    let id = 0;
    const pending = new Map();
    const errors = [];
    socket.addEventListener("message", ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) {
        const request = pending.get(message.id);
        if (!request) return;
        pending.delete(message.id);
        clearTimeout(request.timer);
        if (message.error) request.reject(message.error);
        else request.resolve(message.result);
      }
      if (message.method === "Runtime.exceptionThrown")
        errors.push(message.params.exceptionDetails.text);
    });
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const key = ++id;
        const timer = setTimeout(() => {
          pending.delete(key);
          reject(Error(`CDP timeout: ${method}`));
        }, 10000);
        pending.set(key, { resolve, reject, timer });
        socket.send(JSON.stringify({ id: key, method, params }));
      });
    const read = async (expression) => {
      const result = await send("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
      return result.result.value;
    };
    const until = async (expression) => {
      for (let n = 0; n < 100; n++) {
        if (await read(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw Error(`Timed out: ${expression}`);
    };
    try {
      await send("Page.enable");
      await send("Runtime.enable");
      await send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-color-scheme", value: "dark" }],
      });
      await send("Page.addScriptToEvaluateOnNewDocument", {
        source: `try { localStorage.setItem('digital-twin-theme', ${JSON.stringify(preference === "no-js" ? "dark" : preference)}); } catch {}`,
      });
      if (preference === "no-js")
        await send("Emulation.setScriptExecutionDisabled", { value: true });
      await send("Page.navigate", { url: `${origin}/${locale}/cv/print` });
      await until(
        `document.readyState==='complete' && !!document.querySelector('[data-print-template-version="${printTemplateVersion}"]')`,
      );
      if (preference !== "no-js")
        await until(
          "!!document.querySelector('#theme-choice') && !document.querySelector('#theme-choice').disabled",
        );
      await read("document.fonts.ready.then(() => true)");
      for (const width of preference === "dark" ? [1440, 390, 320] : [1440]) {
        await send("Emulation.setDeviceMetricsOverride", {
          width,
          height: 1000,
          deviceScaleFactor: 1,
          mobile: false,
        });
        const layout = await read(`(() => {
          const main = document.querySelector('main');
          const style = getComputedStyle(main);
          return {
            background: style.backgroundColor, foreground: style.color,
            fontReady: document.fonts.status, width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
            shellHidden: ['.site-header','.site-footer','.skip-link'].every(s => getComputedStyle(document.querySelector(s)).display === 'none'),
            jobs: main.querySelectorAll('.employment').length, skills: main.querySelectorAll('.skill-group').length,
            education: main.querySelectorAll('.education-list > div').length,
            clipped: [...main.querySelectorAll('*')].some(e => {
              const s = getComputedStyle(e); return ['hidden','clip'].includes(s.overflowY) && e.scrollHeight > e.clientHeight + 1;
            })
          };
        })()`);
        assert.equal(layout.background, "rgb(255, 255, 255)");
        assert.equal(layout.foreground, "rgb(0, 0, 0)");
        assert.equal(layout.fontReady, "loaded");
        assert.ok(layout.scrollWidth <= width + 1);
        assert.ok(layout.shellHidden);
        assert.equal(layout.jobs, 4);
        assert.equal(layout.skills, 6);
        assert.equal(layout.education, 2);
        assert.equal(layout.clipped, false);
        results.push({ locale, preference, media: "screen", ...layout });
        if (preference === "dark" && width !== 320) {
          const capture = await send("Page.captureScreenshot", {
            format: "png",
            captureBeyondViewport: true,
          });
          await writeFile(
            join(output, `${locale}-${width}.png`),
            Buffer.from(capture.data, "base64"),
          );
        }
      }
      await send("Emulation.setEmulatedMedia", { media: "print" });
      const print = await read(
        `(() => { const s = getComputedStyle(document.querySelector('main')); return { background: s.backgroundColor, padding: s.padding, size: s.fontSize, overflow: document.documentElement.scrollWidth > innerWidth + 1 }; })()`,
      );
      assert.equal(print.background, "rgb(255, 255, 255)");
      assert.equal(print.padding, "0px");
      assert.equal(print.overflow, false);
      results.push({ locale, preference, media: "emulated-print", ...print });
      await send("Emulation.setEmulatedMedia", { media: "screen" });
      if (preference !== "no-js") {
        // Trigger the real inherited Next Link to exercise stylesheet retention
        // during client navigation, despite the shell being hidden in this view.
        await read(
          `window.__printNavigationSentinel = true; document.querySelector('.primary-nav a[href="/${locale}"]').click(); true`,
        );
        await until(
          `location.pathname === '/${locale}' && !!document.querySelector('.hero')`,
        );
        assert.equal(await read("window.__printNavigationSentinel"), true);
        assert.equal(
          await read(
            "getComputedStyle(document.querySelector('.site-header')).display !== 'none'",
          ),
          true,
        );
        await read(
          `document.querySelector('.primary-nav a[href="/${locale}/cv"]').click(); true`,
        );
        await until(
          `location.pathname === '/${locale}/cv' && !!document.querySelector('.cv-sidebar')`,
        );
        assert.equal(
          await read(
            "getComputedStyle(document.querySelector('.site-header')).display !== 'none'",
          ),
          true,
        );
        assert.equal(
          await read(
            "document.querySelector('[data-print-template-version]') === null",
          ),
          true,
        );
      }
      assert.deepEqual(errors, []);
    } finally {
      socket.close();
      await fetch(`${cdp}/json/close/${target.id}`);
    }
  }
}
await writeFile(
  join(output, "results.json"),
  JSON.stringify(
    { browser: version.Browser, nativePrintPreview: "not performed", results },
    null,
    2,
  ),
);
console.log(
  `CV print browser: ${results.length} screen/emulated-print cases pass; native print-preview acceptance remains manual`,
);
