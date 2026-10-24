import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import nextEnv from "@next/env";
import { randomBytes, randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import {
  createRedisRestEval,
  createUpstashLimiter,
  redisPeriods,
  type RedisEval,
} from "../../lib/security/upstash";
import { mvpBoundaryConfig } from "../../lib/security/rate-limit";
import { privateIdentity } from "../../lib/security/privacy";
import { estimatedCost } from "../../lib/security/spending";

// This is NOT ordinary CI authority. A persistent one-use ledger prevents replay.
const enabled = process.env.M1_12_UPSTASH_AUTHORIZATION === "D122";
if (enabled) vi.setConfig({ testTimeout: 30000, hookTimeout: 10000 });
const ledger = "/private/tmp/digital-twin-m1-12-d122-authorization.json";
const resultPath = "/private/tmp/digital-twin-m1-12-d122-result.json";
const manifestPath = "/private/tmp/digital-twin-m1-12-d122-keys.json";
const claimScript = `
for i=1,#KEYS do if redis.call('EXISTS',KEYS[i])~=0 then return 'occupied' end end
redis.call('SET',KEYS[1],ARGV[1],'PX',600000,'NX')
return 'ok'`;
const cleanupScript = `
local owner=redis.call('GET',KEYS[1])
if not owner then
  for i=2,#KEYS do if redis.call('EXISTS',KEYS[i])~=0 then return 'unowned' end end
  return 'absent'
end
if owner~=ARGV[1] then return 'unowned' end
local roles=cjson.decode(ARGV[2]); local ids=cjson.decode(ARGV[3]); local allowed={}
for _,id in ipairs(ids) do allowed[id]=true end
for i=2,#KEYS do
  local kind=redis.call('TYPE',KEYS[i]).ok; local role=roles[i]
  if kind~='none' then
    if (role=='health' or role=='request') and kind~='hash' then return 'unowned' end
    if role=='budget' and kind~='string' then return 'unowned' end
    if (role=='active' or role=='rate') and kind~='zset' then return 'unowned' end
    if role=='health' and redis.call('HGET',KEYS[i],'epoch')~=ARGV[4] then return 'unowned' end
    if role=='request' and redis.call('HGET',KEYS[i],'reserve')~='20000' then return 'unowned' end
    if role=='budget' then local n=tonumber(redis.call('GET',KEYS[i])); if not n or n<0 or n>5000000 or n~=math.floor(n) then return 'unowned' end end
    if role=='active' or role=='rate' then
      for _,id in ipairs(redis.call('ZRANGE',KEYS[i],0,-1)) do if not allowed[id] then return 'unowned' end end
    end
  end
end
local deleted=0
for i=2,#KEYS do deleted=deleted+redis.call('DEL',KEYS[i]) end
deleted=deleted+redis.call('DEL',KEYS[1])
return tostring(deleted)`;

describe.skipIf(!enabled)(
  "D122 one authorized Upstash integration execution",
  () => {
    const runId = randomBytes(6).toString("hex"),
      owner = randomBytes(24).toString("hex");
    const secret = randomBytes(32).toString("hex"),
      periods = redisPeriods(Date.now());
    const config = mvpBoundaryConfig({
      maxInputTokens: 1000,
      maxContextTokens: 500,
    });
    const usage = {
      inputTokens: 10,
      outputTokens: 2,
      thinkingTokens: 1,
      totalTokens: 13,
    };
    const settlement = enabled ? estimatedCost(usage, 10) : undefined;
    const plans = Array.from({ length: 5 }, (_, index) => {
      const namespace = `digital-twin-m1-12-test-${runId}-${index + 1}`;
      const prefix = `dt:{${namespace}}`;
      const requests = Array.from({ length: 8 }, (_, i) => ({
        requestId: randomUUID(),
        config,
        ...privateIdentity(`192.0.2.${(i % 3) + 1}`, secret),
      }));
      const seeds = Array.from({ length: 20 }, () => randomUUID());
      const pairs: [string, string][] = [
        [`${prefix}:owner`, "owner"],
        [`${prefix}:health`, "health"],
        [`${prefix}:budget:${periods.month}`, "budget"],
        [`${prefix}:budget:${periods.end}`, "budget"],
        [`${prefix}:active`, "active"],
        ...requests.map((r): [string, string] => [
          `${prefix}:request:${r.requestId}`,
          "request",
        ]),
        ...[
          ...new Set(
            requests.flatMap((r) => [r.subject, ...r.identity.aliases]),
          ),
        ].map((s): [string, string] => [`${prefix}:rate:${s}`, "rate"]),
      ];
      return {
        namespace,
        prefix,
        requests,
        seeds,
        keys: pairs.map((p) => p[0]),
        roles: pairs.map((p) => p[1]),
        attempted: false,
      };
    });
    let evaluate: RedisEval,
      stopped = false,
      calls = 0,
      deadline = 0,
      cleaning = false;
    let transportOptions: {
      url: string;
      token: string;
      namespace: string;
      epoch: string;
    };
    const results: {
      case: number;
      status: string;
      classification?: string;
      checks?: Record<string, number | boolean>;
    }[] = [];
    const cleanupResults: { case: number; status: string; deleted?: number }[] =
      [];
    const save = async () =>
      writeFile(
        resultPath,
        JSON.stringify(
          {
            runId,
            calls,
            maxRequests: 160,
            retries: 0,
            aiCalls: 0,
            results,
            cleanup: cleanupResults,
          },
          null,
          2,
        ) + "\n",
        { mode: 0o600 },
      );
    beforeAll(async () => {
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
          e.CHAT_LIMITER_NAMESPACE !== "digital-twin-m1-12-test" ||
          e.CHAT_LIMITER_EPOCH !== "v1" ||
          ![
            "UPSTASH_REDIS_REST_URL",
            "UPSTASH_REDIS_REST_TOKEN",
            "CHAT_LIMITER_NAMESPACE",
            "CHAT_LIMITER_EPOCH",
          ].every((k) => !!e[k] && file?.env?.[k] === e[k])
        )
          throw new Error();
        if (
          execFileSync("git", ["check-ignore", "--", ".env"], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
          }).trim() !== ".env" ||
          execFileSync("git", ["ls-files", "--", ".env"], {
            encoding: "utf8",
          }).trim()
        )
          throw new Error();
        transportOptions = {
          url: e.UPSTASH_REDIS_REST_URL!,
          token: e.UPSTASH_REDIS_REST_TOKEN!,
          namespace: e.CHAT_LIMITER_NAMESPACE,
          epoch: e.CHAT_LIMITER_EPOCH,
        };
        createUpstashLimiter(transportOptions); // Exact current schema, no I/O.
        if (
          periods.dayEnd - Date.now() < 200000 ||
          Date.now() - periods.day < 601000
        )
          throw new Error();
        await writeFile(
          ledger,
          JSON.stringify({
            authorization: "D122",
            runId,
            started: new Date().toISOString(),
            maxRequests: 160,
            deadlineMs: 180000,
          }) + "\n",
          { flag: "wx", mode: 0o600 },
        );
        await writeFile(
          manifestPath,
          JSON.stringify({ runId, owner, plans }, null, 2) + "\n",
          { flag: "wx", mode: 0o600 },
        );
        deadline = Date.now() + 180000;
        const network = createRedisRestEval(
          { ...transportOptions, operationTimeoutMs: 2000 },
          async (url, init) => {
            if (
              url !== transportOptions.url ||
              calls >= (cleaning ? 160 : 130) ||
              Date.now() >= deadline + (cleaning ? 20000 : 0)
            )
              throw new Error("Bound exceeded");
            calls++;
            return fetch(url, init);
          },
        );
        evaluate = async (script, keys, args, signal) => {
          const plan = plans.find((p) =>
            keys.every((key) => p.keys.includes(key)),
          );
          if (!plan || !keys.length || (!cleaning && stopped))
            throw new Error("Scope rejected");
          return network(script, keys, args, signal);
        };
        await save();
      } catch {
        stopped = true;
        throw new Error(
          "D122 local preflight failed; no test retry authorized",
        );
      }
    });
    afterAll(async () => {
      if (deadline) await save();
    });
    const inspect = async (p: (typeof plans)[number]) =>
      JSON.parse(
        (await evaluate(
          `
    return cjson.encode({budget=redis.call('GET',KEYS[1]),active=redis.call('ZCARD',KEYS[2]),
      requestExists=redis.call('EXISTS',KEYS[3]),requestTtl=redis.call('PTTL',KEYS[3]),
      rateTtl=redis.call('PTTL',KEYS[4]),rateCount=redis.call('ZCARD',KEYS[4])})`,
          [
            `${p.prefix}:budget:${periods.month}`,
            `${p.prefix}:active`,
            `${p.prefix}:request:${p.requests[0].requestId}`,
            `${p.prefix}:rate:${p.requests[0].subject}`,
          ],
          [],
        )) as string,
      );
    const worker = (p: (typeof plans)[number]) =>
      createUpstashLimiter(
        { ...transportOptions, namespace: p.namespace },
        { eval: evaluate },
      );
    const acquire = (
      s: ReturnType<typeof worker>,
      r: (typeof plans)[number]["requests"][number],
    ) => s.limiter.acquire(r, new AbortController().signal);
    async function cleanup(p: (typeof plans)[number], index: number) {
      cleaning = true;
      try {
        const deleted = await evaluate(cleanupScript, p.keys, [
          owner,
          JSON.stringify(p.roles),
          JSON.stringify([...p.requests.map((r) => r.requestId), ...p.seeds]),
          "v1",
        ]);
        if (deleted !== "absent" && !/^\d+$/.test(String(deleted)))
          throw new Error();
        const absent = await evaluate(
          "for _,k in ipairs(KEYS) do if redis.call('EXISTS',k)~=0 then return 'remaining' end end return 'absent'",
          p.keys,
          [],
        );
        if (absent !== "absent") throw new Error();
        cleanupResults.push({
          case: index + 1,
          status: "verified_absent",
          deleted: deleted === "absent" ? 0 : Number(deleted),
        });
      } catch {
        cleanupResults.push({ case: index + 1, status: "not_verified" });
        stopped = true;
        throw new Error("Owned-key cleanup not verified; no retry");
      } finally {
        cleaning = false;
      }
    }
    async function run(
      index: number,
      context: { skip: () => never | void },
      body: (
        p: (typeof plans)[number],
      ) => Promise<Record<string, number | boolean>>,
    ) {
      if (stopped) {
        context.skip();
        return;
      }
      const p = plans[index];
      try {
        p.attempted = true;
        const claimed = await evaluate(claimScript, p.keys, [owner]);
        if (claimed !== "ok") {
          p.attempted = false;
          throw new Error("Preexisting key; namespace not claimed");
        }
        const checks = await body(p);
        results.push({ case: index + 1, status: "passed", checks });
      } catch (error) {
        stopped = true;
        const code =
          error &&
          typeof error === "object" &&
          "code" in error &&
          [
            "unavailable",
            "invalid_configuration",
            "rate_limited",
            "concurrency_limit",
            "spending_limit",
          ].includes(String(error.code))
            ? String(error.code)
            : "assertion_or_protocol_failure";
        results.push({
          case: index + 1,
          status: "failed",
          classification: code,
        });
        throw new Error(
          `D122 case ${index + 1} failed: ${code}; stopped without retry`,
        );
      } finally {
        try {
          if (p.attempted) await cleanup(p, index);
        } finally {
          await save();
        }
      }
    }

    it("1: atomic competing reservations at the monthly ceiling", (context) =>
      run(0, context, async (p) => {
        const a = worker(p),
          b = worker(p);
        await a.initialize(4980000, 0);
        const outcomes = await Promise.allSettled([
          acquire(a, p.requests[0]),
          acquire(b, p.requests[1]),
        ]);
        expect(outcomes.filter((r) => r.status === "fulfilled")).toHaveLength(
          1,
        );
        expect(outcomes.find((r) => r.status === "rejected")).toMatchObject({
          reason: { code: "spending_limit" },
        });
        const state = await inspect(p);
        expect(Number(state.budget)).toBe(5000000);
        expect(state.active).toBe(1);
        return {
          admitted: 1,
          rejected: 1,
          budgetMicrousd: Number(state.budget),
          active: state.active,
        };
      }));
    it("2: visitor/global concurrency and idempotent reconciliation", (context) =>
      run(1, context, async (p) => {
        const a = worker(p),
          b = worker(p);
        await a.initialize(0, 0);
        await acquire(a, p.requests[0]);
        await expect(acquire(b, p.requests[3])).rejects.toMatchObject({
          code: "concurrency_limit",
        });
        await acquire(b, p.requests[1]);
        await expect(acquire(a, p.requests[2])).rejects.toMatchObject({
          code: "concurrency_limit",
        });
        await a.limiter.finish(p.requests[0].requestId, usage, settlement);
        const state = await inspect(p);
        expect(Number(state.budget)).toBe(20021);
        expect(state.active).toBe(1);
        await a.limiter.finish(p.requests[0].requestId, usage, settlement);
        expect(Number((await inspect(p)).budget)).toBe(20021);
        await acquire(a, p.requests[5]);
        expect((await inspect(p)).active).toBe(2);
        return {
          reconciledMicrousd: 21,
          budgetAfterSettlement: Number(state.budget),
          duplicateRefund: false,
          finalActive: 2,
        };
      }));
    it(
      "3: cancellation retains cost, real lease expiration and recovery",
      (context) =>
        run(2, context, async (p) => {
          const a = worker(p);
          await a.initialize(0, 0);
          await acquire(a, p.requests[0]);
          await a.limiter.finish(p.requests[0].requestId);
          await expect(acquire(a, p.requests[3])).rejects.toMatchObject({
            code: "concurrency_limit",
          });
          const before = await inspect(p);
          expect(Number(before.budget)).toBe(20000);
          expect(before.requestTtl).toBeGreaterThan(0);
          expect(before.requestTtl).toBeLessThanOrEqual(40000);
          await new Promise((resolve) =>
            setTimeout(resolve, before.requestTtl + 300),
          );
          const expired = await inspect(p);
          expect(expired.requestExists).toBe(0);
          expect(expired.active).toBe(0);
          expect(Number(expired.budget)).toBe(20000);
          await acquire(a, p.requests[6]);
          expect(Number((await inspect(p)).budget)).toBe(40000);
          return {
            originalLeaseTtlMs: before.requestTtl,
            requestExpired: true,
            orphanChargeRetained: true,
            recovered: true,
          };
        }),
      65000,
    );
    it("4: minute/day/ten-minute quotas and bounded key TTLs", (context) =>
      run(3, context, async (p) => {
        const a = worker(p);
        await a.initialize(0, 0);
        for (const i of [0, 3, 6]) {
          await acquire(a, p.requests[i]);
          await a.limiter.finish(p.requests[i].requestId, usage, settlement);
        }
        await expect(acquire(a, p.requests[0])).rejects.toMatchObject({
          code: "unavailable",
        }); // Same UUID must never replay.
        const rejected = {
          ...p.requests[7],
          ...privateIdentity("192.0.2.1", secret),
        };
        await expect(acquire(a, rejected)).rejects.toMatchObject({
          code: "rate_limited",
        });
        const state = await inspect(p);
        expect(state.rateCount).toBe(3);
        expect(state.rateTtl).toBeGreaterThan(0);
        expect(state.rateTtl).toBeLessThanOrEqual(87000000);
        const rate = `${p.prefix}:rate:${p.requests[0].subject}`;
        const seedGuarded = `if redis.call('GET',KEYS[1])~=ARGV[1] then return 'unowned' end
      redis.call('DEL',KEYS[2]); for i=4,#ARGV do redis.call('ZADD',KEYS[2],ARGV[2],ARGV[i]) end
      redis.call('PEXPIREAT',KEYS[2],ARGV[3]); return 'ok'`;
        // Seed only verified-owned synthetic state; no system/provider clock change.
        expect(
          await evaluate(
            seedGuarded,
            [p.keys[0], rate],
            [
              owner,
              String(Date.now() - 120000),
              String(periods.dayEnd),
              ...p.seeds.slice(0, 10),
            ],
          ),
        ).toBe("ok");
        await expect(acquire(a, rejected)).rejects.toMatchObject({
          code: "rate_limited",
        });
        expect(
          await evaluate(
            seedGuarded,
            [p.keys[0], rate],
            [owner, String(periods.day), String(periods.dayEnd), ...p.seeds],
          ),
        ).toBe("ok");
        await expect(acquire(a, rejected)).rejects.toMatchObject({
          code: "rate_limited",
        });
        return {
          minuteCap: 3,
          dayCap: 20,
          tenMinuteCap: 10,
          ttlMs: state.rateTtl,
        };
      }));
    it("5: uninitialized/lost ledgers and transport failures fail closed", (context) =>
      run(4, context, async (p) => {
        const a = worker(p);
        await expect(acquire(a, p.requests[0])).rejects.toMatchObject({
          code: "unavailable",
        });
        await a.initialize(0, 0);
        await expect(a.initialize(0, 0)).rejects.toMatchObject({
          code: "unavailable",
        });
        expect(
          await evaluate(
            "if redis.call('GET',KEYS[1])~=ARGV[1] then return 'unowned' end redis.call('DEL',KEYS[2]); return 'ok'",
            [p.keys[0], `${p.prefix}:budget:${periods.month}`],
            [owner],
          ),
        ).toBe("ok");
        await expect(acquire(a, p.requests[1])).rejects.toMatchObject({
          code: "unavailable",
        });
        let attempts = 0;
        const failed = createUpstashLimiter(
          { ...transportOptions, namespace: p.namespace },
          {
            fetcher: async () => {
              attempts++;
              throw new Error("Synthetic transport outage");
            },
          },
        );
        await expect(acquire(failed, p.requests[2])).rejects.toMatchObject({
          code: "unavailable",
        });
        expect(attempts).toBe(1);
        return {
          uninitializedDenied: true,
          resetDenied: true,
          lostBudgetDenied: true,
          injectedTransportAttempts: attempts,
        };
      }));
  },
);
