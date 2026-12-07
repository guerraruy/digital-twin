import { isLocale } from "../../../../../i18n/routing";
import { readPdfArtifact } from "../../../../../lib/cv/pdf-files";
import { readPreview } from "../../../../../scripts/cv-review/view";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ locale: string; candidateId: string }> },
) {
  // Browsers on another origin, including other loopback ports, may open
  // the review page but cannot initiate an attachment download directly.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none")
    return new Response(null, { status: 403 });

  const { locale, candidateId } = await params;
  if (!isLocale(locale)) return new Response(null, { status: 404 });
  const { identity, pdf } = await readPreview(locale);
  if (identity !== candidateId || pdf?.locale !== locale)
    return new Response(null, { status: 404 });

  try {
    const { bytes } = await readPdfArtifact(
      process.cwd(),
      "scripts/cv-review/downloads",
      pdf,
    );
    return new Response(Uint8Array.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${pdf.filename}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
