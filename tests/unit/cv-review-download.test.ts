import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../../scripts/cv-review/preview/download/[candidateId]/route";

const { readPreview, readPdfArtifact } = vi.hoisted(() => ({
  readPreview: vi.fn(),
  readPdfArtifact: vi.fn(),
}));
vi.mock("../../scripts/cv-review/view", () => ({ readPreview }));
vi.mock("../../lib/cv/pdf-files", () => ({ readPdfArtifact }));

const identity = "a".repeat(64);
const pdf = {
  locale: "it-IT",
  filename: "ruy-guerra-cv-it-IT-0123456789abcdef.pdf",
};
const bytes = Buffer.from("%PDF-artifact");

function download(
  locale = pdf.locale,
  candidateId = identity,
  headers?: HeadersInit,
) {
  return GET(
    new Request(`http://127.0.0.1:3414/${locale}/cv/download/${candidateId}`, {
      headers,
    }),
    { params: Promise.resolve({ locale, candidateId }) },
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  readPreview.mockResolvedValue({ identity, pdf });
  readPdfArtifact.mockResolvedValue({ bytes });
});

describe("private CV PDF download", () => {
  it("uses the bound locale PDF and returns its original bytes as an attachment", async () => {
    const response = await download();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(
      `attachment; filename="${pdf.filename}"`,
    );
    expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
    expect(readPreview).toHaveBeenCalledWith("it-IT");
    expect(readPdfArtifact).toHaveBeenCalledWith(
      process.cwd(),
      "scripts/cv-review/downloads",
      pdf,
    );
  });

  it("rejects cross-origin navigation, stale candidates, and invalid or mismatched locales before reading files", async () => {
    expect(
      (await download("it-IT", identity, { "sec-fetch-site": "cross-site" }))
        .status,
    ).toBe(403);
    expect(
      (await download("it-IT", identity, { "sec-fetch-site": "same-site" }))
        .status,
    ).toBe(403);
    expect((await download("it-IT", "b".repeat(64))).status).toBe(404);
    expect((await download("fr-FR")).status).toBe(404);
    expect((await download("pt-BR")).status).toBe(404);
    expect(readPdfArtifact).not.toHaveBeenCalled();
  });

  it("fails closed when the snapshot has no PDF or its staged artifact fails verification", async () => {
    readPreview.mockResolvedValueOnce({ identity });
    expect((await download()).status).toBe(404);
    expect(readPdfArtifact).not.toHaveBeenCalled();
    readPdfArtifact.mockRejectedValueOnce(new Error("Corrupt PDF artifact"));
    const response = await download();
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
  });
});
