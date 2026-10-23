import "next/dist/compiled/server-only/index.js";
import { z } from "zod";
import { postJson } from "../ai/http";
import { RetrievalError, type RetrievalRpc } from "../rag/types";

/** No anon/service-role fallback. The gateway must VERIFY the token and enforce its role. */
export function createRetrievalRpc(options: {
  url: string;
  runtimeToken: string;
  apiKey?: string;
  fetcher?: typeof fetch;
}): RetrievalRpc {
  let base: URL;
  try {
    base = new URL(options.url);
    if (
      base.protocol !== "https:" ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      base.pathname !== "/"
    )
      throw new Error();
    // This is a local configuration guard, NOT JWT authentication/signature validation.
    const claims = JSON.parse(
      Buffer.from(options.runtimeToken.split(".")[1], "base64url").toString(
        "utf8",
      ),
    );
    if (
      options.runtimeToken.split(".").length !== 3 ||
      claims.role !== "digital_twin_runtime"
    )
      throw new Error();
    if (
      !z
        .string()
        .regex(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)
        .safeParse(options.runtimeToken).success
    )
      throw new Error();
    if (
      options.apiKey !== undefined &&
      !options.apiKey.startsWith("sb_publishable_")
    )
      throw new Error();
  } catch {
    throw new RetrievalError("invalid_configuration");
  }
  const token = options.runtimeToken;
  const apiKey = options.apiKey;
  const fetcher = options.fetcher ?? fetch;
  return {
    async retrieveChunks(request, signal) {
      try {
        return await postJson(
          fetcher,
          new URL("rest/v1/rpc/retrieve_chunks", base).href,
          {
            Authorization: `Bearer ${token}`,
            "Content-Profile": "public",
            "Accept-Profile": "public",
            ...(apiKey ? { apikey: apiKey } : {}),
          },
          request,
          signal,
        );
      } catch {
        throw new RetrievalError("database_failure");
      }
    },
  };
}
