import { isLocale, type Locale } from "./routing";

// No product query parameters have been introduced or approved yet.
export const approvedQueryParameters: readonly string[] = [];

export function languageHref(
  current: Pick<URL, "pathname" | "search" | "hash">,
  locale: Locale,
  allowedParameters: readonly string[] = approvedQueryParameters,
): string {
  const segments = current.pathname.split("/");
  if (!isLocale(segments[1] ?? "")) {
    throw new Error("Language switching requires a supported locale route.");
  }
  segments[1] = locale;
  const query = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(current.search)) {
    if (allowedParameters.includes(key)) query.append(key, value);
  }
  const search = query.toString();
  return `${segments.join("/")}${search ? `?${search}` : ""}${current.hash}`;
}
