import { describe, expect, it, vi } from "vitest";
import nextEnv from "@next/env";
import { createHash, randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createServerLLMProvider, GEMINI_MODEL } from "../../lib/ai/gemini";
import { serializeGeminiRequest } from "../../lib/ai/gemini-request";
import { createChatBoundary } from "../../lib/security/chat-boundary";
import {
  createDevelopmentLimiter,
  mvpBoundaryConfig,
} from "../../lib/security/rate-limit";
import {
  assertCostEnvelope,
  voyageQueryReservationTokens,
} from "../../lib/security/spending";

const enabled = process.env.M1_12_GEMINI_COUNT_AUTHORIZATION === "D124";
const ledger = "/private/tmp/digital-twin-m1-12-d124-authorization.json";
const resultPath = "/private/tmp/digital-twin-m1-12-d124-result.json";
describe.skipIf(!enabled)(
  "D124 exactly one synthetic countTokens request",
  () => {
    it("verifies complete generation input without generating or embedding", async () => {
      if (enabled) vi.setConfig({ testTimeout: 30000 });
      let calls = 0,
        status: number | undefined,
        reserved = false,
        authorizedExecution = false;
      let result: Record<string, unknown> = {
        authorization: "D124",
        model: GEMINI_MODEL,
        method: "countTokens",
        generationCalls: 0,
        voyageCalls: 0,
        upstashCalls: 0,
        retries: 0,
      };
      const started = Date.now();
      try {
        const loaded = nextEnv.loadEnvConfig(
          process.cwd(),
          false,
          { info() {}, error() {} },
          true,
        );
        const e = loaded.combinedEnv,
          file = loaded.loadedEnvFiles.find((f) => f.path === ".env");
        if (
          !e.GEMINI_API_KEY ||
          e.GEMINI_API_KEY !== file?.env?.GEMINI_API_KEY ||
          (e.LLM_PROVIDER ?? "gemini") !== "gemini" ||
          (e.LLM_CHAT_MODEL ?? GEMINI_MODEL) !== GEMINI_MODEL
        )
          throw new Error("preflight");
        if (
          execFileSync("git", ["check-ignore", "--", ".env"], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
          }).trim() !== ".env" ||
          execFileSync("git", ["ls-files", "--", ".env"], {
            encoding: "utf8",
          }).trim()
        )
          throw new Error("preflight");
        const output = Number(e.LLM_MAX_OUTPUT_TOKENS ?? 1024),
          bytes = Number(e.LLM_MAX_INPUT_BYTES ?? 16384),
          timeout = Number(e.LLM_TIMEOUT_MS ?? 20000);
        if (
          !Number.isInteger(output) ||
          output < 1 ||
          output > 1024 ||
          !Number.isInteger(bytes) ||
          bytes < 1 ||
          bytes > 16384 ||
          !Number.isInteger(timeout) ||
          timeout < 1 ||
          timeout > 20000
        )
          throw new Error("preflight");
        const config = mvpBoundaryConfig({
          maxInputTokens: 2346,
          maxContextTokens: 2346,
        });
        config.maxOutputTokens = output;
        config.maxRequestBytes = bytes;
        config.timeoutMs = timeout;
        assertCostEnvelope(config, voyageQueryReservationTokens);
        const message = "Which synthetic module is listed?";
        const history = [
          {
            role: "user" as const,
            text: "This is a synthetic token-count test.",
          },
          {
            role: "assistant" as const,
            text: "Synthetic acknowledgement: teste de privacidade.",
          },
        ];
        const context =
          '<synthetic-source id="test-course">Modulo di prova: sicurezza e privacidade. Synthetic module: Request Limits.</synthetic-source>';
        const request = {
          system:
            "Synthetic system instructions for token counting only. Use only the supplied synthetic context. Do not generate an answer.",
          messages: [
            ...history,
            {
              role: "user" as const,
              text: `${message}\nSynthetic evidence:\n${context}`,
            },
          ],
        };
        const wire = serializeGeminiRequest(request, output, bytes);
        const expected = JSON.stringify({
          generateContentRequest: {
            model: `models/${GEMINI_MODEL}`,
            ...JSON.parse(wire),
          },
        });
        const limiter = createDevelopmentLimiter("test");
        const provider = createServerLLMProvider(
          e,
          async (url, init) => {
            if (
              calls !== 0 ||
              url !==
                `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:countTokens` ||
              init?.method !== "POST" ||
              init.body !== expected ||
              limiter.snapshot().reservedMicrousd !== 20000
            )
              throw new Error("Scope guard");
            calls++;
            reserved = true;
            const response = await fetch(url, init);
            status = response.status;
            return response;
          },
          true,
        );
        // A fixed, exclusive ledger plus transport cap prevents retry/replay.
        await writeFile(
          ledger,
          JSON.stringify({
            authorization: "D124",
            started: new Date().toISOString(),
            maxRequests: 1,
            requestSha256: createHash("sha256").update(expected).digest("hex"),
            timeoutMs: timeout,
          }) + "\n",
          { flag: "wx", mode: 0o600 },
        );
        authorizedExecution = true;
        const run = createChatBoundary({
          environment: "test",
          config,
          limiter,
          identitySecret: randomBytes(32).toString("hex"),
          provider,
          providerMaxOutputTokens: output,
          assertCostEnvelope: () =>
            assertCostEnvelope(config, voyageQueryReservationTokens),
          countGenerationInput: (r, s) => provider.countInput(r, s),
          countOnly: true,
          prepare: async () => ({ request, context: [context] }),
        });
        const counted = await run(
          { message, conversation: history, locale: "en-US" },
          "192.0.2.124",
        );
        expect(calls).toBe(1);
        expect(status).toBe(200);
        expect(counted.countedInputTokens).toBeGreaterThan(0);
        expect(counted.countedInputTokens).toBeLessThanOrEqual(2346);
        expect(counted.text).toBe("");
        expect(counted.usage).toBeUndefined();
        expect(limiter.snapshot().reservedMicrousd).toBe(20000);
        result = {
          ...result,
          outcome: "passed",
          totalTokens: counted.countedInputTokens,
          completeRequestMatched: true,
          responseSchemaValidated: true,
          modelEchoRequired: false,
          reservedMicrousd: 20000,
          countInputFields: ["systemInstruction", "contents"],
          excludedInputFields: ["model routing", "generationConfig controls"],
          syntheticSystem: true,
          syntheticHistoryMessages: 2,
          syntheticContext: true,
        };
      } catch (error) {
        const code =
          error &&
          typeof error === "object" &&
          "code" in error &&
          [
            "invalid_input",
            "invalid_configuration",
            "malformed_response",
            "timeout",
            "cancelled",
            "rate_limited",
            "authentication_failure",
            "model_unavailable",
            "provider_failure",
            "token_limit",
          ].includes(String(error.code))
            ? String(error.code)
            : "preflight_or_assertion_failure";
        result = { ...result, outcome: "failed", code };
        throw new Error(
          `D124 count-only verification failed: ${code}; no retry authorized`,
        );
      } finally {
        if (authorizedExecution)
          await writeFile(
            resultPath,
            JSON.stringify(
              {
                ...result,
                requests: calls,
                status,
                reservationPrecededCall: reserved,
                elapsedMs: Date.now() - started,
              },
              null,
              2,
            ) + "\n",
            { mode: 0o600 },
          );
      }
    }, 30000);
  },
);
