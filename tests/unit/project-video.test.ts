import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import {
  ProjectCards,
  ProjectDetail,
} from "../../components/projects/Projects";
import { projectLabels } from "../../lib/projects/labels";
import { getLocalizedProjects } from "../../lib/projects/public";
import { projectVideo } from "../../lib/projects/video";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => () => "New tab",
}));

it("keeps the approved video bytes bound to a published project", async () => {
  const projects = await getLocalizedProjects("en-US");
  expect(
    projects.find(({ meta }) => meta.id === projectVideo.projectId)?.meta.slug,
  ).toBe("aerotest-lab");
  const bytes = await readFile(`public${projectVideo.src}`);
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(
    "68ce307325ba0be17f2c45e4173a3ed559982fce940b7e74f8caa4a1da73dcaf",
  );
});

it.each([
  ["en-US", "Watch video (1:07)"],
  ["it-IT", "Guarda il video (1:07)"],
  ["pt-BR", "Assistir ao vídeo (1:07)"],
] as const)(
  "%s offers the video on the detail page alone, with no initial media load",
  async (locale, action) => {
    const projects = await getLocalizedProjects(locale);
    expect(
      renderToStaticMarkup(ProjectCards({ locale, projects })),
    ).not.toContain(action);
    for (const project of projects) {
      const html = renderToStaticMarkup(
        await ProjectDetail({ locale, project }),
      );
      expect(html).not.toContain("<video");
      expect(html).not.toContain(".mp4");
      if (project.meta.id === projectVideo.projectId) {
        expect(html).toContain(action);
        expect(html).toContain(projectLabels(locale).demo);
        expect(html).toContain(`href="${project.meta.demoUrl}"`);
        expect(html).toContain(projectVideo[locale].close);
      } else {
        expect(html).not.toContain(action);
      }
    }
  },
);
