import type { LocalizedProject } from "./parse";

// Owner selection for the homepage only. Set to null to use the ordinary grid.
export const featuredProjectId: string | null = "project-aerotest-lab";

// Only arrange the supplied cards. Public callers already apply the manifest.
export function arrangeProjectCards(
  projects: readonly LocalizedProject[],
  selection: string | null = featuredProjectId,
) {
  const featured = projects.find(({ meta }) => meta.id === selection);
  const cards = featured
    ? [featured, ...projects.filter((project) => project !== featured)]
    : projects;
  return cards.map((project) => ({ project, featured: project === featured }));
}
