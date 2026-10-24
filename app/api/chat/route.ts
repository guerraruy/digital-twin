import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createServerAnswerGenerator } from "../../../lib/rag/answers";
import { createChatPost } from "../../../lib/chat/transport";
import { publicBoundaryError } from "../../../lib/security/privacy";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** No service initialization or artifact read during import/build. Deployment
 * preparation must supply the matching offline manifest; never regenerate it here. */
export async function POST(request: Request) {
  try {
    const integer = (key: string, fallback: number) =>
      process.env[key] === undefined
        ? fallback
        : /^\d+$/.test(process.env[key]!)
          ? Number(process.env[key])
          : NaN;
    const post = createChatPost(
      async (signal) => {
        const release: unknown = JSON.parse(
          await readFile(
            join(process.cwd(), "content/generated/corpus-release.json"),
            { encoding: "utf8", signal },
          ),
        );
        return createServerAnswerGenerator({ release });
      },
      {
        maxRequestBytes: Math.min(16384, integer("LLM_MAX_INPUT_BYTES", 16384)),
        timeoutMs: Math.min(20000, integer("LLM_TIMEOUT_MS", 20000)),
      },
    );
    return await post(request);
  } catch {
    const safe = publicBoundaryError(
      "invalid_configuration",
      "en-US",
      randomUUID(),
    );
    return Response.json(safe.body, {
      status: safe.status,
      headers: safe.headers,
    });
  }
}
