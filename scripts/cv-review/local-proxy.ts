import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, routing } from "../../i18n/routing";

const localize = createMiddleware(routing);

export const proxy = reviewProxy("cv");

export function reviewProxy(section: "cv" | "courses" | "projects") {
  return (request: NextRequest) => handleReviewRequest(request, section);
}

function handleReviewRequest(
  request: NextRequest,
  section: "cv" | "courses" | "projects",
) {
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
  if (section === "projects") {
    if (pathname === "/")
      return NextResponse.redirect(new URL("/en-US", `http://${host}`));
    return isLocale(locale) ? localize(request) : NextResponse.next();
  }
  if (pathname === "/" || (isLocale(locale) && pathname === `/${locale}`))
    return NextResponse.redirect(
      new URL(
        `/${isLocale(locale) ? locale : "en-US"}/${section}`,
        `http://${host}`,
      ),
    );
  if (
    isLocale(locale) &&
    (pathname === `/${locale}/${section}` ||
      (section === "courses" && pathname.startsWith(`/${locale}/courses/`)))
  ) {
    const response = localize(request);
    if (section === "courses" && pathname.startsWith(`/${locale}/courses/`)) {
      const slug = pathname.slice(`/${locale}/courses/`.length);
      const slugs = JSON.parse(
        process.env.COURSE_REVIEW_SLUGS ?? "[]",
      ) as string[];
      if (!slugs.includes(slug)) {
        const missing = NextResponse.rewrite(
          new URL(`/${locale}/404`, request.url),
          {
            status: 404,
            headers: response.headers,
          },
        );
        missing.headers.delete("x-middleware-next");
        return missing;
      }
    }
    return response;
  }
  return NextResponse.next();
}
