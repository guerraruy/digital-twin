import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  chromium,
  type Browser,
  type BrowserServer,
  type Page,
} from "playwright-core";
import {
  rendererSchema,
  type PdfInput,
  type PdfRenderer,
} from "../../lib/cv/pdf.ts";
import { profilePhotoUrl } from "../../lib/cv/profile-photo.ts";
import { safePdfPath } from "./pdf-files.ts";
import type { PdfEvidence } from "./pdf-inspection.ts";

export async function bounded<T>(
  work: Promise<T>,
  milliseconds: number,
  message: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer!);
  }
}

export async function stopOwnedProcess(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  child.kill("SIGTERM");
  try {
    await bounded(exited, 5000, "Local print server shutdown timed out");
  } catch {
    child.kill("SIGKILL");
    await bounded(exited, 5000, "Unable to stop owned print server");
    throw new Error("Local print server required forced shutdown");
  }
}

export async function availablePort() {
  const socket = createServer();
  await new Promise<void>((accept, reject) => {
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", accept);
  });
  const address = socket.address();
  if (!address || typeof address === "string")
    throw new Error("Unable to allocate print port");
  await new Promise<void>((accept, reject) =>
    socket.close((error) => (error ? reject(error) : accept())),
  );
  return address.port;
}

export async function preparePrintServer(root: string) {
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    NODE_ENV: "production",
    DIGITAL_TWIN_BUILD_MODE: "pdf-preparation",
    NEXT_TELEMETRY_DISABLED: "1",
    npm_config_update_notifier: "false",
    npm_config_audit: "false",
    npm_config_fund: "false",
  };
  const build = spawn("npm", ["run", "build:pdf-preparation"], {
    cwd: root,
    env,
    stdio: ["ignore", "inherit", "inherit"],
  });
  try {
    const [code] = await bounded(
      once(build, "exit"),
      180000,
      "Print preparation build timed out",
    );
    if (code !== 0) throw new Error("Print preparation build failed");
  } catch (error) {
    await stopOwnedProcess(build);
    throw error;
  }
  const port = await availablePort();
  const origin = `http://127.0.0.1:${port}`;
  // Dedicated preparation output has passed translation validation and CSP finalization.
  const child = spawn(
    process.execPath,
    [
      resolve(root, "node_modules/next/dist/bin/next"),
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    { cwd: root, env, stdio: ["ignore", "ignore", "ignore"] },
  );
  let spawnFailure = false;
  child.on("error", () => {
    spawnFailure = true;
  });
  try {
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      if (spawnFailure || child.exitCode !== null || child.signalCode !== null)
        throw new Error("Owned print server failed to start");
      try {
        const response = await fetch(`${origin}/en-US/cv/print`, {
          redirect: "error",
          signal: AbortSignal.timeout(1000),
        });
        if (response.status === 200)
          return {
            origin,
            close: () => stopOwnedProcess(child),
            process: child,
          };
      } catch {
        /* A starting server may not yet accept connections. */
      }
      await new Promise((accept) => setTimeout(accept, 100));
    }
    throw new Error("Owned print server readiness timed out");
  } catch (error) {
    await stopOwnedProcess(child);
    throw error;
  }
}

export async function launchPdfBrowser(
  root: string,
  options: {
    headless?: boolean;
    env?: Record<string, string | undefined>;
  } = {},
) {
  const pkg = JSON.parse(
    await readFile(
      resolve(root, "node_modules/playwright-core/package.json"),
      "utf8",
    ),
  );
  if (pkg.version !== "1.64.1")
    throw new Error("Unsupported Playwright version");
  const platform = rendererSchema.shape.platform.parse(
    `${process.platform}-${process.arch}`,
  );
  const binary =
    process.platform === "darwin"
      ? `chrome-mac-${process.arch === "arm64" ? "arm64" : "x64"}/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
      : `chrome-${process.arch === "arm64" ? "linux-arm64" : "linux64"}/chrome`;
  const executablePath = await safePdfPath(
    root,
    `.cache/ms-playwright/chromium-1248/${binary}`,
  );
  // Retain Playwright's owned ChildProcess handle for bounded forced cleanup.
  // The control endpoint is ephemeral and loopback-only; never attach to an existing browser.
  const server = await chromium.launchServer({
    executablePath,
    channel: "chromium",
    headless: options.headless ?? true,
    chromiumSandbox: true,
    timeout: 20000,
    host: "127.0.0.1",
    env: options.env,
  });
  let closing: Promise<void> | undefined;
  const close = () => (closing ??= closeOwnedBrowser(server));
  let browser: Browser;
  try {
    browser = await chromium.connect(server.wsEndpoint(), { timeout: 20000 });
    if (browser.version() !== "156.0.8078.4")
      throw new Error("Unsupported Chromium version");
  } catch (error) {
    await close();
    throw error;
  }
  const renderer: PdfRenderer = {
    name: "playwright-core",
    version: "1.64.1",
    browserVersion: "156.0.8078.4",
    browserRevision: "1248",
    platform,
  };
  return { browser, renderer, close, process: server.process() };
}

/** This capability can only terminate the newly launched server's process tree. */
export async function closeOwnedBrowser(
  server: Pick<BrowserServer, "close" | "kill" | "process">,
  timeoutMs = 10000,
) {
  try {
    await bounded(server.close(), timeoutMs, "PDF browser shutdown timed out");
  } catch {
    await bounded(server.kill(), timeoutMs, "Unable to stop owned PDF browser");
    throw new Error(
      "PDF browser graceful shutdown failed; owned browser stopped",
    );
  }
  const process = server.process();
  if (process.exitCode === null && process.signalCode === null) {
    await bounded(server.kill(), timeoutMs, "Unable to stop owned PDF browser");
    throw new Error("PDF browser remained running after shutdown");
  }
}

/** The assertions inspect the actual production view; no replacement HTML or CSS is injected. */
async function inspectPrintPage(
  page: Page,
  input: PdfInput,
  evidence: PdfEvidence,
) {
  await page.waitForSelector(
    `[data-print-template-version="${input.printTemplateVersion}"]`,
    { state: "visible", timeout: 15000 },
  );
  const actual = await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((accept) =>
      requestAnimationFrame(() => requestAnimationFrame(() => accept())),
    );
    const main = document.querySelector("main")!;
    const photo = main.querySelector<HTMLImageElement>("img.profile-photo");
    return {
      locale: document.documentElement.lang,
      text: main.textContent,
      uris: [...main.querySelectorAll("a[href]")].map((a) =>
        a.getAttribute("href"),
      ),
      fontStatus: document.fonts.status,
      fontErrors: [...document.fonts].filter((font) => font.status === "error")
        .length,
      background: getComputedStyle(main).backgroundColor,
      padding: getComputedStyle(main).padding,
      photoLoaded: !!photo && photo.complete && photo.naturalWidth > 0,
    };
  });
  const normalize = (text: string) =>
    text.normalize("NFKC").replace(/\s+/g, " ").trim();
  if (actual.fontErrors) throw new Error("Print font loading failed");
  if (!actual.photoLoaded)
    throw new Error("Print portrait missing or unreadable");
  if (
    actual.locale !== input.locale ||
    actual.fontStatus !== "loaded" ||
    actual.background !== "rgb(255, 255, 255)" ||
    actual.padding !== "0px"
  )
    throw new Error("Print view locale, font or appearance mismatch");
  // textContent may concatenate separate blocks; normalize individual textual markers accordingly.
  for (const marker of evidence.expectedText)
    if (
      !normalize(actual.text ?? "")
        .replace(/\s/g, "")
        .includes(normalize(marker).replace(/\s/g, ""))
    )
      throw new Error("Print view does not match approved localized content");
  for (const uri of actual.uris)
    if (!uri || (!uri.startsWith("#") && !evidence.allowedUris.includes(uri)))
      throw new Error("Unapproved rendered contact or link");
  for (const uri of evidence.requiredUris)
    if (!actual.uris.includes(uri))
      throw new Error("Approved public contact missing");
  // Require several consecutive equal print-layout measurements after fonts/styles settle.
  await page.waitForFunction(
    () => {
      const state = window as typeof window & {
        __pdfLayout?: { key: string; count: number };
      };
      const main = document.querySelector("main")!;
      const key = JSON.stringify(
        [...main.querySelectorAll("h1,h2,h3,p,li")].map((element) => {
          const r = element.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        }),
      );
      state.__pdfLayout = {
        key,
        count: state.__pdfLayout?.key === key ? state.__pdfLayout.count + 1 : 0,
      };
      return state.__pdfLayout.count >= 3;
    },
    undefined,
    { polling: "raf", timeout: 10000 },
  );
}

export function assertPrintPage(
  page: Page,
  input: PdfInput,
  evidence: PdfEvidence,
  timeoutMs = 15000,
) {
  return bounded(
    inspectPrintPage(page, input, evidence),
    timeoutMs,
    "Print font or layout readiness timed out",
  );
}

export async function renderPdf(
  browser: Browser,
  origin: string,
  input: PdfInput,
  evidence: PdfEvidence,
  limits: {
    readinessMs?: number;
    operationMs?: number;
    cleanupMs?: number;
    candidateId?: string;
  } = {},
): Promise<Buffer> {
  const context = await bounded(
    browser.newContext({
      locale: input.locale,
      colorScheme: "light",
      viewport: { width: 1280, height: 1000 },
      serviceWorkers: "block",
      bypassCSP: false,
    }),
    15000,
    "Print context creation timed out",
  );
  const errors: string[] = [];
  try {
    return await bounded(
      (async () => {
        if (limits.candidateId) {
          await context.routeWebSocket("**/*", (socket) => {
            const url = new URL(socket.url());
            if (
              url.host === new URL(origin).host &&
              url.pathname === "/_next/hmr"
            ) {
              socket.connectToServer();
            } else {
              errors.push("Unexpected print WebSocket request");
              return socket.close();
            }
          });
        }
        await context.route("**/*", async (route) => {
          const url = new URL(route.request().url());
          if (
            url.origin !== origin ||
            !(
              url.pathname === `/${input.locale}/cv/print` ||
              url.pathname === profilePhotoUrl ||
              url.pathname.startsWith("/_next/static/")
            )
          ) {
            errors.push("Unexpected print network request");
            await route.abort();
          } else await route.continue();
        });
        const page = await context.newPage();
        page.setDefaultTimeout(15000);
        page.on("pageerror", () => errors.push("Print page runtime error"));
        page.on("console", (message) => {
          if (message.type() === "error")
            errors.push("Print page console or CSP error");
        });
        page.on("response", (response) => {
          if (response.status() >= 400)
            errors.push("Print asset response failed");
        });
        page.on("requestfailed", () =>
          errors.push("Print asset request failed"),
        );
        await page.emulateMedia({
          media: "print",
          colorScheme: "light",
          reducedMotion: "reduce",
        });
        const url = `${origin}/${input.locale}/cv/print`;
        const response = await page.goto(url, {
          waitUntil: "load",
          timeout: 30000,
        });
        if (response?.status() !== 200 || page.url() !== url)
          throw new Error("Print navigation failed");
        const html = await response.text();
        if (limits.candidateId) {
          if (
            !html.includes(
              `data-cv-editorial-review="${limits.candidateId}"`,
            ) ||
            !response.headers()["x-robots-tag"]?.includes("noindex") ||
            !response.headers()["cache-control"]?.includes("no-store")
          )
            throw new Error(
              "Private print candidate or response protections mismatch",
            );
        } else if (!html.includes('http-equiv="Content-Security-Policy"'))
          throw new Error("Finalized production CSP missing");
        await assertPrintPage(page, input, evidence, limits.readinessMs);
        if (errors.length) throw new Error(errors[0]);
        const bytes = await bounded(
          page.pdf({
            format: "A4",
            landscape: false,
            preferCSSPageSize: true,
            scale: 1,
            printBackground: true,
            displayHeaderFooter: false,
          }),
          30000,
          "PDF printing timed out",
        );
        if (errors.length) throw new Error(errors[0]);
        return bytes;
      })(),
      limits.operationMs ?? 60000,
      "PDF render operation timed out",
    );
  } finally {
    await bounded(
      context.close(),
      limits.cleanupMs ?? 10000,
      "Print context shutdown timed out",
    );
  }
}
