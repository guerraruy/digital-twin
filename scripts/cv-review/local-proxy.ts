import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, routing } from "../../i18n/routing";

const localize = createMiddleware(routing);

export function proxy(request: NextRequest) {
  const host = `127.0.0.1:${process.env.PORT}`;
  // Let the owner follow a handoff link while denying cross-site embedding and fetches.
  const headers = request.headers;
  const userNavigation =
    headers.get("sec-fetch-mode") === "navigate" &&
    headers.get("sec-fetch-dest") === "document" &&
    headers.get("sec-fetch-user") === "?1";
  if (
    headers.get("host") !== host ||
    (headers.get("sec-fetch-site") === "cross-site" && !userNavigation)
  )
    return new NextResponse(null, { status: 403 });

  const pathname = request.nextUrl.pathname;
  const locale = pathname.split("/")[1];
  if (pathname === "/" || (isLocale(locale) && pathname === `/${locale}`))
    return NextResponse.redirect(
      new URL(`/${isLocale(locale) ? locale : "en-US"}/cv`, `http://${host}`),
    );
  if (isLocale(locale) && pathname === `/${locale}/cv`)
    return localize(request);
  return NextResponse.next();
}
