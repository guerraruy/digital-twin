import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { proxy, config } from "../../proxy";
import { isPublicPageSuffix } from "../../i18n/public-route";
import { locales } from "../../i18n/routing";

afterEach(() => vi.unstubAllEnvs());
describe("localized static public 404 routing", () => {
  for (const locale of locales) {
    it.each([
      "/courses/missing",
      "/courses/_template",
      "/courses/private-example",
      "/courses/approved-example/extra",
      "/cv/missing",
      "/missing",
      "/404",
      "/missing.txt",
    ])(
      `${locale}: %s is a private uncached 404 rewrite, never a redirect or CV`,
      (suffix) => {
        vi.stubEnv("STATIC_PUBLIC_COURSE_SLUGS", '["approved-example"]');
        const url = `https://portfolio.test/${locale}${suffix}?question=synthetic`;
        expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
        const result = proxy(new NextRequest(url));
        expect(result.status).toBe(404);
        expect(result.headers.get("x-middleware-rewrite")).toBe(
          `https://portfolio.test/${locale}/404`,
        );
        expect(result.headers.get("location")).toBeNull();
        expect(result.headers.get("cache-control")).toBe("private, no-store");
      },
    );
    it.each(["", "/cv", "/cv/print", "/courses", "/courses/approved-example"])(
      `${locale}: valid %s keeps normal route semantics`,
      (suffix) => {
        vi.stubEnv("STATIC_PUBLIC_COURSE_SLUGS", '["approved-example"]');
        const result = proxy(
          new NextRequest(`https://portfolio.test/${locale}${suffix}`),
        );
        expect(result.status).toBe(200);
        expect(result.headers.get("x-middleware-rewrite")).not.toBe(
          `https://portfolio.test/${locale}/404`,
        );
      },
    );
  }
  it("does not treat arbitrary or encoded input as an approved path", () => {
    for (const path of [
      "/courses/%61pproved-example",
      "/courses/../cv",
      "/courses/approved-example?x=1",
      "//cv",
      "/api/chat",
    ])
      expect(isPublicPageSuffix(path, ["approved-example"])).toBe(false);
  });
  it("leaves API/admin/static assets and unsupported locale negotiation untouched", () => {
    for (const path of [
      "/api/chat",
      "/admin/rag",
      "/_next/static/app.js",
      "/cv/current.pdf",
    ])
      expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(false);
    const response = proxy(
      new NextRequest("https://portfolio.test/fr-FR/missing"),
    );
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
  });
});
