import assert from "node:assert/strict";
import { parseArgs } from "node:util";
import type { ChatResponse } from "../../lib/rag/answer-schema.ts";
import { launchPdfBrowser } from "./pdf-browser.ts";

const locales = ["en-US", "it-IT", "pt-BR"] as const;
type Locale = (typeof locales)[number];
const chunkId = "00000000-0000-4000-8000-000000000015";
const labels = {
  "en-US": {
    notice: "LOCAL SIMULATION — canned answers, no AI or external services.",
    answer:
      "SIMULATED ANSWER: This is synthetic text for reviewing the interface. It makes no claim about the portfolio owner.",
    title: "SIMULATED source",
    excerpt:
      "Synthetic fixture text. This is not a quotation from the CV or course.",
    refusal:
      "SIMULATED REFUSAL: No supporting evidence is available for this demo question.",
    error: "Simulated service unavailable. Try again manually.",
  },
  "it-IT": {
    notice:
      "SIMULAZIONE LOCALE — risposte predefinite, nessuna IA o servizio esterno.",
    answer:
      "RISPOSTA SIMULATA: Questo testo sintetico serve a esaminare l’interfaccia. Non descrive il titolare del portfolio.",
    title: "Fonte SIMULATA",
    excerpt:
      "Testo sintetico di esempio. Non è una citazione dal CV o dal corso.",
    refusal:
      "RIFIUTO SIMULATO: Non sono disponibili fonti a supporto di questa domanda di esempio.",
    error: "Servizio non disponibile: simulazione. Riprova manualmente.",
  },
  "pt-BR": {
    notice:
      "SIMULAÇÃO LOCAL — respostas predefinidas, sem IA ou serviços externos.",
    answer:
      "RESPOSTA SIMULADA: Este texto sintético serve para revisar a interface. Não descreve o proprietário do portfólio.",
    title: "Fonte SIMULADA",
    excerpt:
      "Texto sintético de exemplo. Não é uma citação do currículo ou do curso.",
    refusal:
      "RECUSA SIMULADA: Não há fontes de apoio disponíveis para esta pergunta de demonstração.",
    error: "Serviço indisponível: simulação. Tente novamente manualmente.",
  },
};

/** Synthetic fixtures only. Real local destinations exercise navigation, not grounding. */
export function demoFixtures(locale: Locale) {
  const text = labels[locale];
  const success: ChatResponse = {
    answer: `${text.answer} [${chunkId}]`,
    locale,
    requestId: chunkId,
    corpusReleaseId: "a".repeat(64),
    citations: [
      {
        sourceId: "synthetic-cv",
        sourceType: "cv",
        documentId: chunkId,
        documentRevision: "b".repeat(64),
        chunkVersionId: chunkId,
        title: `${text.title} — CV`,
        sectionId: "experience",
        href: `/${locale}/cv#experience`,
        excerpt: text.excerpt,
        sourceLocale: locale,
      },
    ],
  };
  const course: ChatResponse = {
    ...success,
    citations: [
      {
        ...success.citations[0],
        sourceId: "synthetic-course",
        sourceType: "course",
        title: `${text.title} — course`,
        sectionId: "syllabus",
        moduleId: "week-5-retrieval-rag",
        href: `/${locale}/courses/ai-engineer-core-track-llm-engineering#week-5-retrieval-rag`,
      },
    ],
  };
  const refusal: ChatResponse = {
    ...success,
    answer: text.refusal,
    citations: [],
  };
  return { ...text, success, course, refusal };
}

export function demoOrigin(input: string) {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw Error("Use a valid loopback origin");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost"].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    throw Error(
      "Use a credential-free loopback origin with no path, query or fragment",
    );
  return url.origin;
}

/** Uses a fresh, nonpersistent context. Requests/questions never reach the real API. */
export async function openChatDemo(options: {
  origin: string;
  locale: Locale;
  mobile?: boolean;
  headless?: boolean;
}) {
  const origin = demoOrigin(options.origin);
  const { browser, close } = await launchPdfBrowser(process.cwd(), {
    headless: options.headless ?? false,
  });
  try {
    const context = await browser.newContext({
      viewport: options.mobile ? { width: 390, height: 844 } : null,
      isMobile: options.mobile ?? false,
      hasTouch: options.mobile ?? false,
      serviceWorkers: "block",
    });
    // Defense in depth if any page replaces the fetch mock. Only local read-only
    // page/assets requests pass; no API request or external origin can pass.
    await context.route("**/*", (route) => {
      const request = route.request(),
        url = new URL(request.url());
      return url.origin === origin &&
        ["GET", "HEAD"].includes(request.method()) &&
        !url.pathname.startsWith("/api/")
        ? route.continue()
        : route.abort();
    });
    await context.routeWebSocket("**/*", (socket) => {
      const url = new URL(socket.url());
      url.protocol = url.protocol === "wss:" ? "https:" : "http:";
      if (url.origin === origin && url.pathname.startsWith("/_next/"))
        socket.connectToServer();
      else socket.close();
    });
    await context.addInitScript(
      ({ fixtures, origin }) => {
        const nativeFetch = window.fetch.bind(window);
        const supported = [
          "success",
          "course",
          "refusal",
          "error",
          "http",
          "network",
          "timeout",
          "slow",
          "pending",
        ];
        window.fetch = async (input, init) => {
          const url = new URL(
            input instanceof Request ? input.url : String(input),
            location.href,
          );
          if (url.origin !== origin)
            throw new TypeError("External traffic blocked in local demo");
          if (url.pathname !== "/api/chat") return nativeFetch(input, init);
          let payload: { locale?: string; message?: string };
          try {
            payload = JSON.parse(String(init?.body));
          } catch {
            return Response.json(
              {
                message: "Invalid demo request",
                requestId: crypto.randomUUID(),
              },
              { status: 400 },
            );
          }
          const locale =
            payload.locale && payload.locale in fixtures
              ? (payload.locale as keyof typeof fixtures)
              : "en-US";
          const fixture = fixtures[locale];
          const command = /^\/demo\s+(\w+)/i
            .exec(payload.message ?? "")?.[1]
            .toLowerCase();
          const mode =
            command && supported.includes(command) ? command : "success";
          const requestId = crypto.randomUUID();
          const signal =
            init?.signal ??
            (input instanceof Request ? input.signal : undefined);
          if (signal?.aborted)
            throw new DOMException("Demo cancelled", "AbortError");
          if (mode === "network")
            throw new TypeError("Simulated network failure");
          if (mode === "http")
            return Response.json(
              { message: fixture.error, requestId },
              { status: 503 },
            );
          const data = structuredClone(
            mode === "course"
              ? fixture.course
              : mode === "refusal"
                ? fixture.refusal
                : fixture.success,
          );
          data.requestId = requestId;
          let timer: ReturnType<typeof setTimeout> | undefined;
          let stopped = false;
          let output: ReadableStreamDefaultController<Uint8Array>;
          const encode = (event: string, data: unknown) =>
            new TextEncoder().encode(
              `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
            );
          const stop = () => {
            if (stopped) return;
            stopped = true;
            clearTimeout(timer);
            signal?.removeEventListener("abort", stop);
            output.close();
          };
          return new Response(
            new ReadableStream<Uint8Array>({
              start(controller) {
                output = controller;
                output.enqueue(encode("status", { status: "processing" }));
                signal?.addEventListener("abort", stop, { once: true });
                if (mode === "pending") return;
                // Fixture delays only: no backend timeout, quota or provider setting changes.
                timer = setTimeout(
                  () => {
                    if (stopped) return;
                    output.enqueue(
                      mode === "error" || mode === "timeout"
                        ? encode("error", { message: fixture.error, requestId })
                        : encode("response", data),
                    );
                    stop();
                  },
                  mode === "slow" ? 6000 : mode === "timeout" ? 3000 : 1800,
                );
              },
              cancel() {
                if (stopped) return;
                stopped = true;
                clearTimeout(timer);
                signal?.removeEventListener("abort", stop);
              },
            }),
            {
              headers: {
                "Content-Type": "text/event-stream; charset=utf-8",
                "Cache-Control": "private, no-store",
              },
            },
          );
        };
        // Insert after the existing theme control hydrates, avoiding server/client
        // markup differences. It is browser-injected testing UI, never site source.
        const notice = () => {
          if (!document.querySelector("#theme-choice:not([disabled])")) return;
          if (!document.title.startsWith("[SIMULATED]"))
            document.title = `[SIMULATED] ${document.title}`;
          if (document.getElementById("chat-demo-notice")) return;
          const locale = location.pathname.split(
            "/",
          )[1] as keyof typeof fixtures;
          const banner = document.createElement("aside");
          banner.id = "chat-demo-notice";
          const section = document.getElementById("chat");
          banner.className = section
            ? "chat-panel"
            : "site-container chat-panel";
          banner.setAttribute("role", "note");
          banner.setAttribute("aria-label", "Local simulated chat demo");
          banner.textContent = `${(fixtures[locale] ?? fixtures["en-US"]).notice} /demo success · /demo course · /demo refusal · /demo error · /demo http · /demo network · /demo timeout · /demo slow · /demo pending`;
          (section ?? document.body).prepend(banner);
        };
        setInterval(notice, 500);
      },
      {
        origin,
        fixtures: {
          "en-US": demoFixtures("en-US"),
          "it-IT": demoFixtures("it-IT"),
          "pt-BR": demoFixtures("pt-BR"),
        },
      },
    );
    let finished!: () => void;
    const closed = new Promise<void>((resolve) => {
      finished = resolve;
    });
    context.on("close", finished);
    browser.on("disconnected", finished);
    context.on("page", (page) =>
      page.on("close", () => {
        if (context.pages().every((page) => page.isClosed())) finished();
      }),
    );
    const page = await context.newPage();
    await page.goto(`${origin}/${options.locale}#chat`);
    await page.locator("#chat-demo-notice").waitFor();
    await page.locator(".chat-open").click();
    return { page, context, close, closed };
  } catch (error) {
    await close();
    throw error;
  }
}

export async function runChatDemo() {
  const { values } = parseArgs({
    args: process.argv.slice(2).filter((arg) => arg !== "--demo"),
    options: {
      locale: { type: "string", default: "en-US" },
      mobile: { type: "boolean" },
      check: { type: "boolean" },
    },
  });
  if (!locales.includes(values.locale as Locale))
    throw Error("Use en-US, it-IT or pt-BR");
  const demo = await openChatDemo({
    origin: process.env.CHAT_TEST_ORIGIN ?? "http://127.0.0.1:3000",
    locale: values.locale as Locale,
    mobile: values.mobile,
    headless: values.check,
  });
  let stopped!: () => void;
  const signal = new Promise<void>((resolve) => {
    stopped = resolve;
  });
  process.once("SIGINT", stopped);
  process.once("SIGTERM", stopped);
  try {
    if (values.check) {
      let apiRequests = 0;
      demo.context.on("request", (request) => {
        if (new URL(request.url()).pathname.startsWith("/api/")) apiRequests++;
      });
      for (const locale of locales) {
        await demo.page.goto(
          `${demoOrigin(process.env.CHAT_TEST_ORIGIN ?? "http://127.0.0.1:3000")}/${locale}#chat`,
        );
        await demo.page.locator("#chat-demo-notice").waitFor();
        await demo.page.locator(".chat-open").click();
        await demo.page
          .locator("#chat-question")
          .fill("Synthetic demo question");
        await demo.page.locator("#chat-question").press("Enter");
        await demo.page.locator(".chat-turn").waitFor();
        const source = demo.page.locator(".chat-turn a");
        assert.equal(await source.isVisible(), false);
        await demo.page.locator(".chat-references > summary").press("Enter");
        assert.ok(await source.isVisible());
        await demo.page.locator(".chat-excerpt summary").press("Space");
        assert.equal(
          await demo.page.locator(".chat-excerpt blockquote").innerText(),
          demoFixtures(locale).excerpt,
        );
        assert.equal(
          await demo.page.locator(".chat-turn a").getAttribute("href"),
          `/${locale}/cv#experience`,
        );
        for (const theme of ["light", "dark"]) {
          await demo.page
            .locator(`#theme-choice input[value="${theme}"]`)
            .evaluate((input: HTMLInputElement) => input.click());
          await demo.page.waitForFunction(
            (theme) => document.documentElement.dataset.theme === theme,
            theme,
          );
          assert.ok(
            await demo.page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
        }
      }
      for (const command of ["course", "refusal"]) {
        await demo.page.locator("#chat-question").fill(`/demo ${command}`);
        await demo.page.locator("#chat-question").press("Enter");
        await demo.page.waitForFunction(
          (count) => document.querySelectorAll(".chat-turn").length === count,
          command === "course" ? 2 : 3,
        );
        if (command === "course")
          assert.match(
            (await demo.page
              .locator(".chat-turn")
              .last()
              .locator("a")
              .getAttribute("href"))!,
            /#week-5-retrieval-rag$/,
          );
        else
          assert.equal(
            await demo.page.locator(".chat-turn").last().locator("a").count(),
            0,
          );
      }
      for (const command of ["error", "http", "network", "timeout"]) {
        await demo.page.locator("#chat-question").fill(`/demo ${command}`);
        await demo.page.locator("#chat-question").press("Enter");
        await demo.page.locator("#chat-status.chat-error").waitFor();
        assert.equal(
          await demo.page.locator("#chat-question").inputValue(),
          `/demo ${command}`,
        );
      }
      await demo.page.locator("#chat-question").fill("/demo pending");
      await demo.page.locator("#chat-question").press("Enter");
      await demo.page.locator(".chat-cancel").click();
      await demo.page.locator("form[aria-busy=false]").waitFor();
      await demo.page.locator("#chat-question").fill("/demo success");
      await demo.page.locator("#chat-question").press("Enter");
      await demo.page.waitForFunction(
        () => document.querySelectorAll(".chat-turn").length === 4,
      );
      assert.equal(apiRequests, 0);
      console.log(
        "PASS interactive demo: three locales, synthetic SSE/citations, safe failures, cancellation/manual resubmit; zero API requests",
      );
    } else {
      console.log(
        "LOCAL SIMULATED CHAT DEMO — no AI, API or external services. Type any question for a canned answer.",
      );
      console.log(
        "Scenarios: /demo success, course, refusal, error, http, network, timeout, slow, pending. Cancel with the UI button; resubmit manually.",
      );
      console.log(
        "Use the site locale/theme controls. Resize the desktop window, or restart with --mobile for 390px touch emulation. Close all demo windows or press Ctrl+C to stop.",
      );
      await Promise.race([demo.closed, signal]);
    }
  } finally {
    process.removeListener("SIGINT", stopped);
    process.removeListener("SIGTERM", stopped);
    await demo.close();
  }
}
