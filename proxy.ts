import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { isLocale, languageCookie, routing } from "./i18n/routing";
import { mapRegionalLanguages } from "./i18n/accept-language";

const localize = createMiddleware(routing);

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  // Keep unknown/unsupported prefixes as real 404s, not negotiated URLs.
  const prefix = pathname.split("/")[1] ?? "";
  const explicit = isLocale(prefix);
  const unlocalized =
    pathname === "/" ||
    pathname === "/cv" ||
    pathname === "/cv/print" ||
    pathname === "/courses" ||
    pathname.startsWith("/courses/");
  if (!explicit && !unlocalized) return NextResponse.next();

  const isBackground =
    request.headers.has("rsc") || request.headers.has("next-router-prefetch");
  const headers = new Headers(request.headers);
  headers.set(
    "accept-language",
    mapRegionalLanguages(headers.get("accept-language") ?? ""),
  );
  const response = localize(new NextRequest(request, { headers }));
  if (isBackground) response.headers.delete("set-cookie");
  const destination = request.headers.get("sec-fetch-dest");
  // Persist document navigation even when it agrees with the browser language.
  // RSC requests and prefetches must not change the language preference.
  if (
    explicit &&
    (destination === null || destination === "document") &&
    !isBackground &&
    request.cookies.get("NEXT_LOCALE")?.value !== prefix
  ) {
    response.cookies.set("NEXT_LOCALE", prefix, languageCookie);
  }
  if (!explicit || response.headers.has("set-cookie")) {
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

export const config = {
  matcher:
    "/((?!api(?:/|$)|admin(?:/|$)|_next(?:/|$)|_vercel(?:/|$)|assets(?:/|$)|cv/.*\\.pdf$|.*\\..*).*)",
};
