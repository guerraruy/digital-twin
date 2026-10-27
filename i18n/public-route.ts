/** Deployment-static public path check, never a retrieval/publication authority. */
export function isPublicPageSuffix(
  suffix: string,
  courseSlugs: readonly string[],
) {
  if (["", "/", "/cv", "/cv/print", "/courses"].includes(suffix)) return true;
  const match = /^\/courses\/([a-z][a-z0-9]*(?:-[a-z0-9]+)*)$/.exec(suffix);
  return !!match && courseSlugs.includes(match[1]);
}
