import { getPublicProjects } from "../../../../lib/projects/public";
import { readProjectMedia } from "../../../../lib/projects/media";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getPublicProjects()).flatMap(({ meta }) =>
    meta.screenshots.map(({ file }) => ({ slug: meta.slug, file })),
  );
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; file: string }> },
) {
  const { slug, file } = await params;
  const project = (await getPublicProjects()).find(
    ({ meta }) => meta.slug === slug,
  );
  const media = project?.meta.screenshots.find((image) => image.file === file);
  if (!media) return new Response(null, { status: 404 });
  const { bytes, contentType } = await readProjectMedia(
    process.cwd(),
    slug,
    media,
  );
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
