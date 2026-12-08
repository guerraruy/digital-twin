export function siteUrl(path: string): string {
  return new URL(path, process.env.SITE_URL ?? "http://localhost:3000").href;
}
