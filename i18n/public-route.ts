/** Deployment-static public path check, never a retrieval/publication authority. */
export function isPublicPageSuffix(
  suffix: string,
  courseSlugs: readonly string[],
  projectSlugs: readonly string[] = [],
) {
  if (["", "/", "/cv", "/cv/print", "/courses"].includes(suffix)) return true;
  const match = /^\/(courses|projects)\/([a-z][a-z0-9]*(?:-[a-z0-9]+)*)$/.exec(
    suffix,
  );
  return (
    !!match &&
    (match[1] === "courses" ? courseSlugs : projectSlugs).includes(match[2])
  );
}
