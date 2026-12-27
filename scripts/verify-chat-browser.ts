import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { launchPdfBrowser } from "./lib/pdf-browser.ts";

if (process.argv.includes("--demo")) {
  const { runChatDemo } = await import("./lib/chat-demo.ts");
  await runChatDemo();
  process.exit(0);
}

const origin = process.env.CHAT_TEST_ORIGIN ?? "http://127.0.0.1:3115";
if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname))
  throw Error("Use a local production server");
const out = "/private/tmp/digital-twin-M1-15";
await mkdir(out, { recursive: true });
const { browser, close } = await launchPdfBrowser(process.cwd());
const results: string[] = [];
const record = (name: string) => {
  results.push(name);
  console.log("PASS", name);
};
try {
  const context = await browser.newContext();
  const errors: string[] = [];
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/chat") {
      const { locale } = route.request().postDataJSON();
      const id = "00000000-0000-4000-8000-000000000015";
      return route.fulfill({
        contentType: "text/event-stream",
        body:
          'event: status\ndata: {"status":"processing"}\n\n' +
          `event: response\ndata: ${JSON.stringify({ answer: "Synthetic native Fetch response", locale, citations: [], requestId: id, corpusReleaseId: "a".repeat(64) })}\n\n`,
      });
    }
    return route.continue();
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const nativeFetch = window.fetch.bind(window);
    const mock = { mode: "success", calls: 0, aborted: 0, release: () => {} };
    Object.assign(window, { __chatMock: mock, __csp: [] });
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { __csp: string[] }).__csp.push(
        JSON.stringify({
          directive: event.effectiveDirective,
          blocked: event.blockedURI,
          source: event.sourceFile,
          line: event.lineNumber,
          sample: event.sample,
        }),
      );
    });
    window.fetch = async (input, options) => {
      if (input !== "/api/chat") return nativeFetch(input, options);
      mock.calls++;
      if (mock.mode === "wire") return nativeFetch(input, options);
      const payload = JSON.parse(String(options?.body));
      if (mock.mode === "network")
        throw new TypeError("Synthetic private error never display");
      if (mock.mode === "http")
        return new Response("Synthetic private error", { status: 503 });
      const locale = payload.locale;
      const id = crypto.randomUUID();
      const citation = {
        sourceId: "canonical-cv",
        sourceType: "cv",
        documentId: id,
        chunkVersionId: id,
        documentRevision: "b".repeat(64),
        title: "Synthetic CV evidence",
        sectionId: "experience",
        href: `/${locale}/cv#experience`,
        excerpt: "Synthetic excerpt à ã",
        sourceLocale: "en-US",
      };
      const response = {
        answer: `Synthetic accepted answer\n<script>unsafe()</script> [unsafe](javascript:alert(1)) [${id}]`,
        locale,
        requestId: id,
        corpusReleaseId: "a".repeat(64),
        citations: [citation],
      };
      if (mock.mode === "two-sources")
        response.citations.push({
          ...citation,
          chunkVersionId: crypto.randomUUID(),
          sourceType: "project",
          sourceId: "synthetic-project",
          title: "Synthetic project",
          sectionId: "technical-frontend",
          href: `/${locale}/projects/synthetic-project#technical-frontend`,
        });
      if (mock.mode === "refusal") {
        response.answer = "Synthetic unsupported question refusal";
        response.citations = [];
      }
      if (mock.mode === "course")
        Object.assign(citation, {
          sourceType: "course",
          sourceId: "synthetic-course",
          title: "Synthetic course evidence",
          sectionId: "syllabus",
          moduleId: "week-5-retrieval-rag",
          href: `/${locale}/courses/ai-engineer-core-track-llm-engineering#week-5-retrieval-rag`,
        });
      if (mock.mode === "missing")
        citation.href = `/${locale}/cv#unavailable-section`;
      if (mock.mode === "unsafe") citation.href = "javascript:alert(1)";
      const mode = mock.mode;
      const bytes = new TextEncoder();
      const result = new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(
              bytes.encode('event: status\ndata: {"status":"processing"}\n\n'),
            );
            const finish = () => {
              if (mode === "timeout")
                controller.enqueue(
                  bytes.encode(
                    `event: error\ndata: ${JSON.stringify({ message: "Safe server error", requestId: id })}\n\n`,
                  ),
                );
              else if (mode === "malformed")
                controller.enqueue(
                  bytes.encode(
                    'event: token\ndata: {"answer":"RAW MUST NOT DISPLAY"}\n\n',
                  ),
                );
              else if (mode !== "incomplete")
                controller.enqueue(
                  bytes.encode(
                    `event: response\ndata: ${JSON.stringify(response)}\n\n`,
                  ),
                );
              controller.close();
            };
            if (mode === "pending" || mode === "timeout") mock.release = finish;
            else finish();
            options?.signal?.addEventListener(
              "abort",
              () => {
                mock.aborted++;
              },
              { once: true },
            );
          },
        }),
        { headers: { "Content-Type": "text/event-stream; charset=utf-8" } },
      );
      if (mode === "delayed")
        return new Promise<Response>((resolve) => {
          mock.release = () => resolve(result);
        });
      return result;
    };
  });
  async function mode(value: string) {
    await page.evaluate((value) => {
      (window as unknown as { __chatMock: { mode: string } }).__chatMock.mode =
        value;
    }, value);
  }
  async function open(locale = "en-US") {
    if (page.url().startsWith(origin))
      assert.deepEqual(
        await page.evaluate(
          () => (window as unknown as { __csp: string[] }).__csp,
        ),
        [],
      );
    await page.goto(`${origin}/${locale}`);
    const messages = JSON.parse(
      await readFile(resolve(`messages/${locale}.json`), "utf8"),
    );
    // The trigger is present in the server HTML before it can handle clicks.
    await page.locator("#theme-choice:enabled").waitFor({ state: "attached" });
    await page.locator(".chat-open").click();
    await page.locator("#chat-question").waitFor();
    assert.equal(
      await page
        .locator("#chat-question")
        .evaluate((el) => el === document.activeElement),
      true,
    );
    return messages.Chat;
  }
  async function ask(value = "Synthetic professional question") {
    await page.locator("#chat-question").fill(value);
    await page.locator("#chat-question").press("Enter");
  }
  async function waitStatus(text: string) {
    await page.waitForFunction(
      (text) => document.querySelector("#chat-status")?.textContent === text,
      text,
    );
    if (await page.locator("form[aria-busy=false]").count()) {
      assert.equal(
        await page.locator("#chat-status[data-processing]").count(),
        0,
      );
      assert.equal(await page.locator(".chat-cancel").count(), 0);
    }
  }
  const send = page.locator(".chat-send");
  const input = page.locator("#chat-question");
  for (const locale of ["en-US", "it-IT", "pt-BR"]) {
    const labels = await open(locale);
    assert.equal(
      await page.locator("#chat label").textContent(),
      labels.question,
    );
    assert.ok(await send.isDisabled());
    await ask(" ");
    await waitStatus(labels.invalid);
    assert.ok(await send.isDisabled());
    await input.fill("First line");
    await input.dispatchEvent("keydown", {
      key: "Enter",
      isComposing: true,
    });
    await input.dispatchEvent("keydown", { key: "Enter", keyCode: 229 });
    assert.equal(
      await page.evaluate(
        () =>
          (window as unknown as { __chatMock: { calls: number } }).__chatMock
            .calls,
      ),
      0,
    );
    await input.press("Shift+Enter");
    assert.equal(
      await page.locator("#chat-question").inputValue(),
      "First line\n",
    );
    await input.press("Tab");
    assert.ok(
      await send.evaluate((button) => {
        const { width, height } = button.getBoundingClientRect();
        const style = getComputedStyle(button);
        return (
          document.activeElement === button &&
          Math.abs(width - height) < 0.1 &&
          width >= 44 &&
          style.borderRadius === "50%" &&
          style.outlineWidth === "3px"
        );
      }),
    );
    await send.press("Enter");
    await waitStatus(labels.complete);
    assert.equal(await input.inputValue(), "");
    assert.ok(await send.isDisabled());
    assert.equal(await page.locator(".chat-turn").count(), 1);
    assert.equal(await page.locator(".chat-turn script").count(), 0);
    const toggle = page.locator(".chat-references > summary");
    const link = page.locator(".chat-turn a");
    assert.equal(await link.count(), 1);
    assert.equal(await toggle.innerText(), `1 ${labels.source}`);
    assert.equal(await link.isVisible(), false);
    await toggle.press("Enter");
    assert.ok(await link.isVisible());
    assert.ok((await link.innerText()).startsWith(labels.networkCv));
    const excerpt = page.locator(".chat-excerpt summary");
    assert.equal(
      await page.locator(".chat-excerpt blockquote").isVisible(),
      false,
    );
    await excerpt.press("Space");
    assert.ok(await page.locator(".chat-excerpt blockquote").isVisible());
    await excerpt.press("Enter");
    await toggle.press("Space");
    assert.equal(await link.isVisible(), false);
    await toggle.press("Enter");
    assert.ok((await page.locator(".chat-turn").innerText()).includes("[1]"));
    assert.ok(
      !/\b[0-9a-f]{8}-[0-9a-f-]{27}\b/i.test(
        await page.locator(".chat-turn").innerText(),
      ),
    );
    assert.equal(
      await page.locator(".chat-turn a").getAttribute("href"),
      `/${locale}/cv#experience`,
    );
    assert.equal(
      await page.locator(".chat-source-language").textContent(),
      `${labels.sourceLanguage}: ${labels["en-US"]}`,
    );
    const cdp = await context.newCDPSession(page);
    const ax = await cdp.send("Accessibility.getFullAXTree");
    assert.ok(
      ax.nodes.some(
        (node) =>
          node.role?.value === "textbox" &&
          node.name?.value === labels.question,
      ),
    );
    await cdp.detach();
    for (const theme of ["light", "dark"]) {
      await page
        .locator(`#theme-choice input[value="${theme}"]`)
        .evaluate((input: HTMLInputElement) => input.click());
      for (const width of [1440, 390, 320, 720]) {
        await page.setViewportSize({ width, height: 900 });
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        assert.ok(
          await page.locator("#chat-question").evaluate((element) => {
            const r = element.getBoundingClientRect();
            return r.left >= 0 && r.right <= innerWidth;
          }),
        );
      }
      await page.locator("#chat-question").focus();
      assert.equal(
        await page
          .locator("#chat-question")
          .evaluate((el) => getComputedStyle(el).outlineWidth),
        "3px",
      );
      const measurements = await page.locator("#chat").evaluate((root) => {
        const lum = (color: string) =>
          color
            .match(/[\d.]+/g)!
            .slice(0, 3)
            .map(Number)
            .map((v) => {
              v /= 255;
              return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
            })
            .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
        const bg = (el: Element): string => {
          const value = getComputedStyle(el).backgroundColor;
          return value !== "rgba(0, 0, 0, 0)"
            ? value
            : el.parentElement
              ? bg(el.parentElement)
              : "rgb(255,255,255)";
        };
        return [
          ...root.querySelectorAll(
            ".chat-guidance, .chat-text, .chat-references summary, .chat-sources a, textarea, button",
          ),
        ].map((el) => {
          const s = getComputedStyle(el),
            a = lum(s.color),
            b = lum(bg(el));
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      });
      assert.ok(
        measurements.every((ratio) => ratio >= 4.5),
        JSON.stringify(measurements),
      );
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page
        .locator("#chat")
        .screenshot({ path: `${out}/${locale}-${theme}-desktop.png` });
      await page.setViewportSize({ width: 390, height: 900 });
      await page
        .locator("#chat")
        .screenshot({ path: `${out}/${locale}-${theme}.png` });
    }
    await mode("two-sources");
    await ask("Synthetic follow-up");
    const nextToggle = toggle.nth(1);
    await nextToggle.waitFor();
    assert.equal(await nextToggle.innerText(), `2 ${labels.sources}`);
    assert.ok(await link.first().isVisible());
    assert.equal(await link.last().isVisible(), false);
    await nextToggle.click();
    assert.ok(await link.last().isVisible());
    await toggle.first().click();
    assert.equal(await link.first().isVisible(), false);
    assert.ok(await link.last().isVisible());
    await toggle.first().click();
    await link.first().focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/${locale}/cv#experience`);
    assert.equal(await page.locator("#experience").count(), 1);
    const pdf = page.locator('a[href^="/cv/"]').first();
    assert.ok((await pdf.getAttribute("href"))?.endsWith(".pdf"));
    const download = await context.request.get(
      origin + (await pdf.getAttribute("href")),
    );
    assert.equal(download.status(), 200);
    record(
      `${locale}: labels, validation, Enter/Shift+Enter, accepted answer, escaped text, AX input name, keyboard CV citation, PDF; both themes, contrast and 320/390/720/1440 reflow`,
    );
  }
  let labels = await open();
  await mode("wire");
  await ask();
  await waitStatus(labels.complete);
  assert.ok(
    (await page.locator(".chat-turn").innerText()).includes(
      "Synthetic native Fetch response",
    ),
  );
  record(
    "Native browser POST fetch consumes intercepted HTTP SSE without contacting the route/provider",
  );
  for (const locale of ["en-US", "it-IT", "pt-BR"]) {
    const localized = await open(locale);
    await mode("network");
    await ask();
    await waitStatus(localized.error);
    await page.locator(`header a[href="/${locale}/cv"]`).click();
    await page.waitForURL(`**/${locale}/cv`);
    const href = await page
      .locator('a[href^="/cv/"]')
      .first()
      .getAttribute("href");
    assert.equal((await context.request.get(origin + href)).status(), 200);
    await page.locator(`header a[href="/${locale}/courses"]`).click();
    await page.waitForURL(`**/${locale}/courses`);
    assert.ok(await page.locator("h1").isVisible());
  }
  record(
    "AI outage preserves localized CV/course navigation and all three current manifest PDF downloads",
  );
  labels = await open();
  await mode("course");
  await ask();
  await waitStatus(labels.complete);
  await page.locator(".chat-references > summary").click();
  await page.locator(".chat-turn a").click();
  await page.waitForURL(
    "**/courses/ai-engineer-core-track-llm-engineering#week-5-retrieval-rag",
  );
  assert.equal(await page.locator("#week-5-retrieval-rag").count(), 1);
  record("Course citation navigates to the actual public module anchor");
  labels = await open();
  await mode("refusal");
  await ask("Synthetic unsupported question");
  await waitStatus(labels.complete);
  assert.equal(await page.locator(".chat-turn a").count(), 0);
  assert.equal(await page.locator(".chat-references").count(), 0);
  assert.equal(
    await page.locator(".chat-answer-bubble .chat-text").innerText(),
    "Synthetic unsupported question refusal",
  );
  assert.equal(await page.locator(".chat-turn .chat-guidance").count(), 0);
  record("Unsupported response remains visible with no fabricated sources");
  for (const failure of [
    "network",
    "http",
    "timeout",
    "malformed",
    "incomplete",
    "unsafe",
  ]) {
    labels = await open();
    await mode(failure);
    await ask();
    if (failure === "timeout") {
      await waitStatus(labels.processing);
      await page.evaluate(() =>
        (
          window as unknown as { __chatMock: { release: () => void } }
        ).__chatMock.release(),
      );
    }
    await waitStatus(labels.error);
    assert.equal(await page.locator(".chat-turn").count(), 0);
    assert.equal(
      await page.locator("#chat-question").inputValue(),
      "Synthetic professional question",
    );
    assert.equal(
      await page.locator('#chat button[type="submit"]').isEnabled(),
      true,
    );
    assert.equal(
      await page
        .locator(".chat-panel")
        .getByText("RAW MUST NOT DISPLAY")
        .count(),
      0,
    );
    assert.ok(await page.locator('header a[href="/en-US/cv"]').isVisible());
  }
  record(
    "Network/HTTP failure, server timeout, malformed/incomplete SSE and unsafe citation: safe localized recoverable error, no raw output or automatic retry",
  );
  labels = await open();
  await mode("pending");
  await page.setViewportSize({ width: 390, height: 844 });
  await input.fill("Synthetic professional question");
  const composer = page.locator(".chat-composer");
  const top = () => composer.evaluate((el) => (el as HTMLElement).offsetTop);
  const before = await top();
  await send.click();
  await waitStatus(labels.processing);
  assert.equal(await top(), before);
  const status = page.locator("#chat-status");
  assert.equal(await page.locator('.chat-panel [role="status"]').count(), 1);
  assert.ok(
    await status.evaluate((el) => {
      const ring = getComputedStyle(el, "::before");
      const rect = el.getBoundingClientRect();
      return (
        !el.closest('[aria-busy="true"]') &&
        rect.top >= 0 &&
        rect.bottom <= innerHeight &&
        parseFloat(ring.width) >= 16 &&
        ring.animationName !== "none"
      );
    }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await status.evaluate(
      (el) => getComputedStyle(el, "::before").animationName,
    ),
    "none",
  );
  assert.ok(await status.isVisible());
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#chat-question").press("Enter");
  await page.locator("#chat form").evaluate((form) => {
    (form as HTMLFormElement).requestSubmit();
    (form as HTMLFormElement).requestSubmit();
  });
  assert.equal(
    await page.evaluate(
      () =>
        (window as unknown as { __chatMock: { calls: number } }).__chatMock
          .calls,
    ),
    1,
  );
  await page.locator("#chat-question").press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement?.textContent),
    labels.cancel,
  );
  await page.keyboard.press("Enter");
  await waitStatus(labels.cancelled);
  assert.equal(
    await page
      .locator("#chat-question")
      .evaluate((el) => el === document.activeElement),
    true,
  );
  assert.equal(
    await page.evaluate(
      () =>
        (window as unknown as { __chatMock: { aborted: number } }).__chatMock
          .aborted,
    ),
    1,
  );
  await mode("success");
  await ask("Newer request");
  await waitStatus(labels.complete);
  assert.equal(await page.locator(".chat-turn").count(), 1);
  assert.ok(
    (await page.locator(".chat-turn").innerText()).includes("Newer request"),
  );
  record(
    "Synchronous duplicate prevention, keyboard cancellation, browser AbortSignal, restored focus and late-response suppression after a newer request",
  );
  labels = await open();
  await mode("delayed");
  await ask("Old delayed request");
  await page.locator(".chat-cancel").click();
  await waitStatus(labels.cancelled);
  await mode("success");
  await ask("Newer request");
  await waitStatus(labels.complete);
  await page.evaluate(() =>
    (
      window as unknown as { __chatMock: { release: () => void } }
    ).__chatMock.release(),
  );
  await page.waitForFunction(
    () => document.querySelectorAll(".chat-turn").length === 1,
  );
  assert.ok(
    (await page.locator(".chat-turn").innerText()).includes("Newer request"),
  );
  record(
    "An abort-ignoring delayed fetch cannot overwrite a newer completed response",
  );
  labels = await open();
  await mode("pending");
  await ask();
  const navigationLink = page.locator('header a[href="/en-US/cv"]');
  await navigationLink.focus();
  await page.evaluate(() =>
    (
      window as unknown as { __chatMock: { release: () => void } }
    ).__chatMock.release(),
  );
  await waitStatus(labels.complete);
  assert.equal(
    await navigationLink.evaluate((el) => el === document.activeElement),
    true,
  );
  record(
    "Completion announces availability without moving focus from another reading/navigation target",
  );
  labels = await open();
  await mode("timeout");
  await ask();
  await page.locator(".chat-cancel").focus();
  await page.evaluate(() =>
    (
      window as unknown as { __chatMock: { release: () => void } }
    ).__chatMock.release(),
  );
  await waitStatus(labels.error);
  assert.equal(
    await page
      .locator("#chat-question")
      .evaluate((el) => el === document.activeElement),
    true,
  );
  record(
    "Failure returns focus from the disappearing cancel control to the question",
  );
  labels = await open();
  await mode("missing");
  await ask();
  await waitStatus(labels.complete);
  await page.locator(".chat-references > summary").click();
  await page.locator(".chat-turn a").click();
  await page.getByText(labels.citationUnavailable, { exact: true }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/en-US");
  record(
    "Unavailable citation anchor reports a recoverable message and preserves the page",
  );
  labels = await open();
  await mode("pending");
  await ask();
  await page.locator('header a[href="/en-US/cv"]').click();
  await page.waitForURL("**/en-US/cv");
  assert.equal(
    await page.evaluate(
      () =>
        (window as unknown as { __chatMock: { aborted: number } }).__chatMock
          .aborted,
    ),
    1,
  );
  record("Client navigation unmount aborts the active reader/request");
  for (const locale of ["en-US", "it-IT", "pt-BR"]) {
    const messages = JSON.parse(
      await readFile(resolve(`messages/${locale}.json`), "utf8"),
    );
    for (const suffix of [
      "/courses/missing-synthetic-source",
      "/courses/_template",
      "/cv/missing",
      "/unknown",
      "/unknown.txt",
      "/404",
    ]) {
      const response = await page.goto(
        `${origin}/${locale}${suffix}?review=synthetic`,
      );
      assert.equal(response?.status(), 404, `${locale}${suffix}`);
      assert.equal(new URL(page.url()).pathname, `/${locale}${suffix}`);
      assert.equal(await page.locator("html").getAttribute("lang"), locale);
      assert.equal(
        await page.locator("main h1").textContent(),
        messages.Fallback.notFoundTitle,
      );
      assert.equal(
        await page.locator('meta[name="robots"]').getAttribute("content"),
        "noindex, follow",
      );
      assert.equal(
        await page
          .locator("main .cv-body, main .course-body, main .chat-panel")
          .count(),
        0,
      );
      assert.equal(
        await page.locator("main a").getAttribute("href"),
        `/${locale}`,
      );
      assert.deepEqual(
        await page.evaluate(
          () => (window as unknown as { __csp: string[] }).__csp,
        ),
        [],
      );
    }
    for (const theme of ["light", "dark"]) {
      await page
        .locator(`#theme-choice input[value="${theme}"]`)
        .evaluate((input: HTMLInputElement) => input.click());
      for (const width of [1440, 390, 320, 720]) {
        await page.setViewportSize({ width, height: 900 });
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
      await page.locator("main a").focus();
      assert.equal(
        await page
          .locator("main a")
          .evaluate((el) => getComputedStyle(el).outlineWidth),
        "3px",
      );
      await page
        .locator("main")
        .screenshot({ path: `${out}/404-${locale}-${theme}.png` });
    }
    await page.locator("main a").focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/${locale}`);
    assert.ok(await page.locator("#chat-title").isVisible());
    record(
      `${locale}: six unknown public routes return localized HTTP 404/noindex, no unrelated body, both themes/reflow/focus and keyboard recovery`,
    );
    const labels = await open(locale);
    const cdp = await context.newCDPSession(page);
    await mode("pending");
    await ask();
    await waitStatus(labels.processing);
    const ax = await cdp.send("Accessibility.getFullAXTree");
    const status = ax.nodes.find(
      (node) =>
        node.role?.value === "status" &&
        node.properties?.some(
          (p) => p.name === "live" && p.value.value === "polite",
        ),
    );
    assert.ok(status, "Polite status exists in the accessibility tree");
    assert.ok(
      status.properties?.some(
        (p) => p.name === "atomic" && p.value.value === true,
      ),
    );
    assert.equal(await page.locator("form[aria-busy=true]").count(), 1);
    assert.ok(await page.locator('#chat button[type="submit"]').isDisabled());
    assert.equal(
      await page.locator("#chat-question").getAttribute("readonly"),
      "",
    );
    await page.locator(".chat-cancel").click();
    await waitStatus(labels.cancelled);
    assert.equal(await page.locator("form[aria-busy=false]").count(), 1);
    await mode("network");
    await ask();
    await waitStatus(labels.error);
    assert.equal(
      await page.locator('#chat-status[aria-live="polite"]').textContent(),
      labels.error,
    );
    await cdp.detach();
    assert.deepEqual(
      await page.evaluate(
        () => (window as unknown as { __csp: string[] }).__csp,
      ),
      [],
    );
  }
  record(
    "All locales: processing/cancellation/error statuses, polite atomic AX live region, busy/read-only/disabled semantics; spoken screen-reader review remains manual",
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(
    await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp),
    [],
  );
  record(
    "No runtime/hydration exceptions or enforced production CSP violations",
  );
  await context.close();
  console.log(
    JSON.stringify(
      {
        results,
        screenshots: out,
        limitations: [
          "Synthetic responses; no live grounding/provider traffic",
          "Chromium keyboard/AX/contrast checks, not a screen reader or Lighthouse audit",
          "720px reflow is 200%-equivalent, not native browser zoom",
        ],
      },
      null,
      2,
    ),
  );
} finally {
  await close();
}
