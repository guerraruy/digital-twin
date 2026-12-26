import "server-only";
import { z } from "zod";
import {
  createServerLLMProvider,
  GEMINI_MAX_COUNTED_INPUT_TOKENS,
  GEMINI_MODEL,
} from "../ai/gemini";
import {
  configuredProvider,
  builtProvider,
  terraModel,
} from "../ai/chat-profile";
import { createTerraProvider } from "../ai/terra";
import type { CountedProvider } from "../ai/llm-provider";
import { terraSpending } from "./terra-spending";
import { createVoyageProvider } from "../ai/voyage";
import type { QueryEmbeddingProvider } from "../ai/embedding-provider";
import { resolvePublicSources } from "../rag/manifest";
import {
  createChatBoundary,
  type ChatPayload,
  type PreparationLimits,
} from "./chat-boundary";
import { BoundaryError, mvpBoundaryConfig } from "./rate-limit";
import {
  affordableInputTokens,
  assertCostEnvelope,
  estimatedCost,
  voyageQueryReservationTokens,
} from "./spending";
import { createTrustedIpReader, privacyNotices } from "./privacy";
import { createServerUpstashLimiter } from "./upstash";

const secret = z
  .string()
  .min(32)
  .max(4096)
  .regex(/^[\x21-\x7e]+$/);
const gateSchema = z
  .strictObject({
    deploymentApproved: z.literal("true"),
    privacyReviewed: z.literal("true"),
    namespace: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]{0,63}$/)
      .refine((s) => !/(?:^|-)(test|dev|local)(?:-|$)/.test(s)),
    epoch: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
    identitySecret: secret,
    previousSecret: secret.optional(),
    rotationDrained: z.string().optional(),
  })
  .refine(
    (v) =>
      !v.previousSecret ||
      (v.previousSecret !== v.identitySecret && v.rotationDrained === "true"),
  );

export async function approvedPrivacyContact(root = process.cwd()) {
  for (const source of await resolvePublicSources(root)) {
    if (source.entry.source_type === "cv" && "experiences" in source.document) {
      const email = z.email().safeParse(source.document.meta.email);
      if (email.success) return email.data;
    }
  }
  throw new BoundaryError("invalid_configuration");
}
type Preparation = Awaited<
  ReturnType<Parameters<typeof createChatBoundary>[0]["prepare"]>
>;

/** Offline construction only. No bootstrap/reset, remote readiness probe or
 * deployment authorization inferred from VERCEL=1. Redis acquisition subsequently
 * verifies the durable health/epoch and month counters on every admitted request. */
export async function createProductionChatBoundary<T = undefined>(
  dependencies: {
    prepare: (
      payload: ChatPayload,
      signal: AbortSignal,
      query: QueryEmbeddingProvider,
      requestId: string,
      limits: PreparationLimits,
    ) => Promise<Preparation>;
    validateResult?: Parameters<
      typeof createChatBoundary<T>
    >[0]["validateResult"];
    reduceContext?: Parameters<
      typeof createChatBoundary<T>
    >[0]["reduceContext"];
    provider?: CountedProvider;
    createQueryProvider?: (
      observe: (usage: { inputTokens: number }) => void,
    ) => QueryEmbeddingProvider;
    fetcher?: typeof fetch;
    root?: string;
  },
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  try {
    const selected = configuredProvider(env);
    const openai = selected === "openai";
    if (
      selected !== builtProvider() ||
      (env.CHAT_PRIVACY_REVIEWED_PROVIDER ?? "gemini") !== selected ||
      (openai &&
        (!env.DIGITAL_TWIN_OPENAI_API_KEY || !dependencies.validateResult))
    )
      throw new BoundaryError("invalid_configuration");
    const gate = gateSchema.safeParse({
      deploymentApproved: env.CHAT_DEPLOYMENT_APPROVED,
      privacyReviewed: env.CHAT_PRIVACY_REVIEWED,
      namespace: env.CHAT_LIMITER_NAMESPACE,
      epoch: env.CHAT_LIMITER_EPOCH,
      identitySecret: env.CHAT_IDENTITY_SECRET,
      previousSecret: env.CHAT_PREVIOUS_IDENTITY_SECRET || undefined,
      rotationDrained: env.CHAT_IDENTITY_ROTATION_DRAINED,
    });
    if (!gate.success) throw new BoundaryError("invalid_configuration");
    const readTrustedIp = createTrustedIpReader(env);
    const integer = (key: string, fallback: number) =>
      env[key] === undefined
        ? fallback
        : /^\d+$/.test(env[key]!)
          ? Number(env[key])
          : NaN;
    const output = integer("LLM_MAX_OUTPUT_TOKENS", 1024);
    if (!Number.isSafeInteger(output) || output < 1 || output > 1024)
      throw new BoundaryError("invalid_configuration");
    const maxInput = integer(
      "CHAT_MAX_INPUT_TOKENS",
      openai
        ? 4096
        : Math.min(
            GEMINI_MAX_COUNTED_INPUT_TOKENS,
            affordableInputTokens(output),
          ),
    );
    if (maxInput > GEMINI_MAX_COUNTED_INPUT_TOKENS)
      throw new BoundaryError("invalid_configuration");
    const config = mvpBoundaryConfig({
      maxInputTokens: maxInput,
      maxContextTokens: integer("CHAT_MAX_CONTEXT_TOKENS", maxInput),
    });
    config.maxOutputTokens = output;
    config.maxRequestBytes = Math.min(
      config.maxRequestBytes,
      integer("LLM_MAX_INPUT_BYTES", 16384),
    );
    config.timeoutMs = Math.min(
      config.timeoutMs,
      integer("LLM_TIMEOUT_MS", 20000),
    );
    const stagedCost = openai ? terraSpending(config) : undefined;
    const checkCost =
      stagedCost?.admission ??
      (() => assertCostEnvelope(config, voyageQueryReservationTokens));
    checkCost();
    const limiter = createServerUpstashLimiter(
      env,
      dependencies.fetcher,
      selected,
    ).limiter;
    const contact = await approvedPrivacyContact(dependencies.root);
    const provider =
      dependencies.provider ??
      (openai
        ? createTerraProvider({
            apiKey: env.DIGITAL_TWIN_OPENAI_API_KEY ?? "",
            maxOutputTokens: output,
            maxInputBytes: config.maxRequestBytes,
            fetcher: dependencies.fetcher,
          })
        : createServerLLMProvider(env, dependencies.fetcher, true));
    if (
      provider.model !== (openai ? terraModel : GEMINI_MODEL) ||
      provider.requiresCountedInput !== true ||
      typeof provider.countInput !== "function"
    )
      throw new BoundaryError("invalid_configuration");
    const run = createChatBoundary<T>({
      environment: "production",
      config,
      identitySecret: gate.data.identitySecret,
      previousIdentitySecret: gate.data.previousSecret,
      readTrustedIp,
      countGenerationInput: (request, signal) =>
        provider.countInput(request, signal),
      assertCostEnvelope: checkCost,
      stagedCost,
      settleCost: openai ? undefined : estimatedCost,
      maxEmbeddingTokens: voyageQueryReservationTokens,
      provider,
      providerMaxOutputTokens: output,
      limiter,
      validateResult: dependencies.validateResult,
      reduceContext: dependencies.reduceContext,
      log(event) {
        if (event.outputFailure) console.warn(JSON.stringify(event));
      },
      prepare: async (payload, signal, observe, requestId, limits) => {
        const embeddings =
          dependencies.createQueryProvider?.(observe) ??
          createVoyageProvider({
            space: JSON.parse(env.EMBEDDING_SPACE_JSON ?? "null"),
            apiKey: env.VOYAGE_API_KEY ?? "",
            fetcher: dependencies.fetcher,
            onUsage: observe,
          });
        let used = false,
          open = true;
        const query: QueryEmbeddingProvider = {
          fingerprint: embeddings.fingerprint,
          async embedQuery(text) {
            if (!open || used || signal.aborted || text !== payload.message)
              throw new BoundaryError("invalid_input");
            used = true;
            return embeddings.embedQuery(text, signal);
          },
        };
        try {
          return await dependencies.prepare(
            payload,
            signal,
            query,
            requestId,
            limits,
          );
        } finally {
          open = false;
        }
      },
    });
    // No secrets/configuration objects are returned for client serialization.
    return { run, privacy: { notices: privacyNotices, contact } };
  } catch {
    throw new BoundaryError("invalid_configuration");
  }
}
