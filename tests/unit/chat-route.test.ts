import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ readFile: vi.fn(), factory: vi.fn() }));
vi.mock("node:fs/promises", async (original) => ({
  ...(await original<typeof import("node:fs/promises")>()),
  readFile: mocks.readFile,
}));
vi.mock("../../lib/rag/answers", () => ({
  createServerAnswerGenerator: mocks.factory,
}));
import { POST, runtime, dynamic } from "../../app/api/chat/route";

const value = {
  answer: "Synthetic validated response",
  locale: "en-US",
  citations: [],
  corpusReleaseId: "a".repeat(64),
  requestId: "00000000-0000-4000-8000-000000000014",
};
const req = () =>
  new Request("https://portfolio.test/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Synthetic", locale: "en-US" }),
  });
beforeEach(() => {
  mocks.readFile.mockReset();
  mocks.factory.mockReset();
  vi.stubEnv("LLM_TIMEOUT_MS", "20000");
  vi.stubEnv("LLM_MAX_INPUT_BYTES", "16384");
});
afterEach(() => vi.unstubAllEnvs());
describe("actual Next.js POST entry (offline dependencies)", () => {
  it("is a dynamic Node route, loads only the fixed server artifact and calls M1-13 once", async () => {
    const release = { synthetic: "offline-release" };
    mocks.readFile.mockResolvedValue(JSON.stringify(release));
    const run = vi.fn(async () => value);
    mocks.factory.mockResolvedValue({ run });
    const response = await POST(req());
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).toContain("event: response");
    expect(text).toContain(value.requestId);
    expect(run).toHaveBeenCalledOnce();
    expect(mocks.factory).toHaveBeenCalledExactlyOnceWith({ release });
    expect(mocks.readFile).toHaveBeenCalledOnce();
    expect(mocks.readFile.mock.calls[0][0]).toBe(
      process.cwd() + "/content/generated/corpus-release.json",
    );
    expect(mocks.readFile.mock.calls[0][1]).toMatchObject({
      encoding: "utf8",
      signal: expect.any(AbortSignal),
    });
    expect(runtime).toBe("nodejs");
    expect(dynamic).toBe("force-dynamic");
  });
  it("a missing deployment artifact fails closed without provider construction or leaking paths", async () => {
    mocks.readFile.mockRejectedValue(
      new Error("ENOENT synthetic-secret-private-path"),
    );
    const response = await POST(req());
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private-path");
    expect(mocks.factory).not.toHaveBeenCalled();
  });
  it("malformed manifests and unmet production gates fail closed", async () => {
    mocks.readFile.mockResolvedValue("not-json");
    expect((await POST(req())).status).toBe(503);
    expect(mocks.factory).not.toHaveBeenCalled();
    mocks.readFile.mockResolvedValue("{}");
    mocks.factory.mockRejectedValue(new Error("synthetic secret"));
    const response = await POST(req());
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("synthetic secret");
  });
  it("invalid transport configuration does not load artifacts or initialize services", async () => {
    vi.stubEnv("LLM_TIMEOUT_MS", "invalid");
    const response = await POST(req());
    expect(response.status).toBe(503);
    expect(mocks.readFile).not.toHaveBeenCalled();
    expect(mocks.factory).not.toHaveBeenCalled();
  });
  it("malformed requests never load deployment artifacts", async () => {
    const request = new Request("https://portfolio.test/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    expect((await POST(request)).status).toBe(400);
    expect(mocks.readFile).not.toHaveBeenCalled();
  });
});
