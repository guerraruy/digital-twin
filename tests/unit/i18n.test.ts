import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config, proxy } from "../../proxy";
import { languageHref } from "../../i18n/switch-language";
import { languageCookieMaxAge } from "../../i18n/routing";

function request(path: string, headers: Record<string, string> = {}) {
  return proxy(new NextRequest(`https://portfolio.test${path}`, { headers }));
}

describe("locale routing and persistence", () => {
  it.each([
    ["pt-PT, it;q=0.8", "pt-BR"],
    ["it-CH", "it-IT"],
    ["en-GB", "en-US"],
    ["en-AU;q=0.9, it-IT;q=0.8", "en-US"],
    ["IT-ch;q=1, en-US;q=0.9", "it-IT"],
    ["pt-PT;q=0, it-CH;q=0.5", "it-IT"],
    ["fr, pt-AO;q=0.9, en-US;q=0.2", "pt-BR"],
    ["pt;q=0, it;q=0.5", "it-IT"],
    ["it;q=0.2, pt;q=0.9", "pt-BR"],
    ["pt;q=0, it;q=0, en;q=0", "en-US"],
    ["de-DE, fr;q=0.5", "en-US"],
    ["*", "en-US"],
    ["invalid@@@", "en-US"],
    ["", "en-US"],
  ])("negotiates %s to %s", (language, locale) => {
    const response = request("/", { "accept-language": language });
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      `https://portfolio.test/${locale}`,
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("gives explicit URL precedence over cookie and browser", () => {
    const response = request("/it-IT", {
      cookie: "NEXT_LOCALE=pt-BR",
      "accept-language": "en-US",
    });
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get("NEXT_LOCALE")?.value).toBe("it-IT");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("honors only valid preference cookies", () => {
    expect(
      request("/cv", {
        cookie: "NEXT_LOCALE=it-IT",
        "accept-language": "pt-PT",
      }).headers.get("location"),
    ).toBe("https://portfolio.test/it-IT/cv");
    expect(
      request("/cv", {
        cookie: "NEXT_LOCALE=fr-FR",
        "accept-language": "pt-PT",
      }).headers.get("location"),
    ).toBe("https://portfolio.test/pt-BR/cv");
  });

  it.each(["/", "/cv", "/cv/print", "/courses", "/courses/real-course"])(
    "temporarily redirects unlocalized %s without losing its path or query",
    (path) => {
      const response = request(`${path}?view=compact`);
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(
        `https://portfolio.test/en-US${path === "/" ? "" : path}?view=compact`,
      );
    },
  );

  it.each(["/fr-FR", "/fr-FR/cv", "/en-GB", "/it", "/unknown"])(
    "leaves unsupported route %s for Next's 404",
    (path) => {
      const response = request(path);
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("x-middleware-rewrite")).toBeNull();
      expect(response.headers.get("set-cookie")).toBeNull();
    },
  );

  it("persists explicit choice for 180 days even when browser agrees", () => {
    const response = request("/en-US", { "accept-language": "en-US" });
    const cookie = response.cookies.get("NEXT_LOCALE");
    expect(cookie).toMatchObject({
      value: "en-US",
      maxAge: languageCookieMaxAge,
      path: "/",
      sameSite: "lax",
    });
    expect(languageCookieMaxAge).toBe(15552000);
  });

  it("does not vary explicit HTML by a matching preference", () => {
    const response = request("/en-US", { cookie: "NEXT_LOCALE=en-US" });
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("cache-control")).toBeNull();
  });

  it.each<Record<string, string>>([
    { "sec-fetch-dest": "empty", rsc: "1" },
    { "next-router-prefetch": "1", rsc: "1" },
  ])("does not persist prefetch/RSC requests %j", (headers) => {
    const response = request("/it-IT", {
      ...headers,
      cookie: "NEXT_LOCALE=en-US",
    });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it.each([
    "/api",
    "/api/chat",
    "/admin/rag",
    "/_next/static/test.js",
    "/_next/image",
    "/_vercel/insights",
    "/assets/logo",
    "/favicon.ico",
    "/robots.txt",
    "/sitemap.xml",
    "/cv/cv.en-US.hash.pdf",
    "/image.png",
  ])("excludes %s from proxy negotiation", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
  });

  it.each(["/", "/en-US", "/it-IT/cv", "/courses", "/apiary"])(
    "matches public route %s",
    (url) => expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true),
  );
});

describe("language switch destinations", () => {
  it("preserves nested pages, encoded slugs, approved duplicate queries and anchors", () => {
    const current = new URL(
      "https://portfolio.test/en-US/courses/safe%20slug?view=short&view=long&redirect=https://bad.test&_rsc=secret#module-01",
    );
    expect(languageHref(current, "pt-BR", ["view"])).toBe(
      "/pt-BR/courses/safe%20slug?view=short&view=long#module-01",
    );
  });

  it("drops all query parameters under the current empty approval policy", () => {
    expect(
      languageHref(new URL("https://portfolio.test/it-IT?x=1#main"), "en-US"),
    ).toBe("/en-US#main");
  });

  it("preserves the print path and rejects non-localized destinations", () => {
    expect(
      languageHref(
        new URL("https://portfolio.test/en-US/cv/print#skills"),
        "it-IT",
      ),
    ).toBe("/it-IT/cv/print#skills");
    expect(() =>
      languageHref(new URL("https://bad.test//evil"), "it-IT"),
    ).toThrow("supported locale route");
  });
});
