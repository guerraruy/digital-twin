import { type Locale } from "./routing";

const regionalLocales: Record<string, Locale> = {
  en: "en-US",
  it: "it-IT",
  pt: "pt-BR",
};

// Apply the product's regional mapping before next-intl's tested weighted matcher.
// Otherwise best-fit distance can favor a lower-weight exact regional match.
export function mapRegionalLanguages(header: string): string {
  return header
    .split(",")
    .map((range) =>
      range
        .trim()
        .replace(
          /^(en|it|pt)(?:-[a-z0-9]{1,8})*(?=\s*(?:;|$))/i,
          (_, language: string) => regionalLocales[language.toLowerCase()],
        ),
    )
    .join(",");
}
