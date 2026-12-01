import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import {
  createUpstashLimiter,
  redisPeriods,
  type RedisEval,
} from "../../lib/security/upstash";
import { mvpBoundaryConfig } from "../../lib/security/rate-limit";
import { privateIdentity } from "../../lib/security/privacy";
import { mvpPricing } from "../../lib/security/spending";

// Opt-in only: explicitly approved existing binaries, never download or provision.
const server = process.env.M1_12_REDIS_SERVER;
const cli = process.env.M1_12_REDIS_CLI;
describe.skipIf(!server || !cli)("isolated real Redis Lua acceptance", () => {
  const exec = promisify(execFile);
  let directory: string, socket: string, child: ChildProcess;
  const config = mvpBoundaryConfig({
    maxInputTokens: 1000,
    maxContextTokens: 500,
  });
  const secret = "synthetic-local-redis-secret-32-chars";
  const command = async (...args: string[]) =>
    (
      await exec(cli!, ["-s", socket, "--raw", ...args], { timeout: 2000 })
    ).stdout.trim();
  const evaluate: RedisEval = (script, keys, args) =>
    command("EVAL", script, String(keys.length), ...keys, ...args);
  const fresh = () => {
    const namespace = `test-${randomUUID()}`;
    return {
      prefix: `dt:{${namespace}}`,
      ...createUpstashLimiter(
        {
          url: "https://synthetic.upstash.io",
          token: "synthetic",
          namespace,
          epoch: "synthetic",
        },
        { eval: evaluate },
      ),
    };
  };
  const request = (ip = "192.0.2.1") => ({
    requestId: randomUUID(),
    config,
    ...privateIdentity(ip, secret),
  });
  const settle = { costMicrousd: 100, pricingVersion: mvpPricing.version };
  const usage = {
    inputTokens: 10,
    outputTokens: 2,
    thinkingTokens: 1,
    totalTokens: 13,
  };
  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), "digital-twin-m1-12-"));
    socket = join(directory, "redis.sock");
    child = spawn(
      server!,
      [
        "--port",
        "0",
        "--unixsocket",
        socket,
        "--unixsocketperm",
        "700",
        "--save",
        "",
        "--appendonly",
        "no",
        "--dir",
        directory,
      ],
      { stdio: "ignore" },
    );
    child.on("error", () => {});
    await expect
      .poll(() => command("PING").catch(() => "not-ready"), { timeout: 3000 })
      .toBe("PONG");
  });
  afterAll(async () => {
    if (child?.pid && child.exitCode === null && child.signalCode === null) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(() => child.kill("SIGKILL"), 1000);
        child.once("exit", () => {
          clearTimeout(timer);
          resolve();
        });
        child.kill("SIGTERM");
      });
    }
    if (directory) await rm(directory, { recursive: true, force: true });
  });
  it("serializes competing workers at the monthly cost ceiling", async () => {
    const s = fresh();
    await s.initialize(4980000, 0);
    const results = await Promise.allSettled([
      s.limiter.acquire(request(), new AbortController().signal),
      s.limiter.acquire(request("192.0.2.2"), new AbortController().signal),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { code: "spending_limit" },
    });
  });
  it("enforces visitor/global concurrency, settlement and duplicate finish", async () => {
    const s = fresh();
    await s.initialize(0, 0);
    const r = request();
    await s.limiter.acquire(r, new AbortController().signal);
    await expect(
      s.limiter.acquire(request(), new AbortController().signal),
    ).rejects.toThrow("concurrency_limit");
    const b = request("192.0.2.2");
    await s.limiter.acquire(b, new AbortController().signal);
    await expect(
      s.limiter.acquire(request("192.0.2.3"), new AbortController().signal),
    ).rejects.toThrow("concurrency_limit");
    await s.limiter.finish(r.requestId, usage, settle);
    await s.limiter.finish(r.requestId, usage, settle);
    await s.limiter.acquire(request("192.0.2.3"), new AbortController().signal);
  });
  it("retains unknown cancellation cost and lease, then recovers after expiry", async () => {
    const s = fresh();
    await s.initialize(0, 0);
    const r = request();
    await s.limiter.acquire(r, new AbortController().signal);
    await s.limiter.finish(r.requestId);
    await expect(
      s.limiter.acquire(request(), new AbortController().signal),
    ).rejects.toThrow("concurrency_limit");
    // Advance only owned synthetic lease data; do not sleep or change system time.
    await command("ZADD", `${s.prefix}:active`, "1", r.requestId);
    await s.limiter.acquire(request(), new AbortController().signal);
  });
  it("enforces minute and day quotas in actual Lua and assigns TTLs", async () => {
    const s = fresh();
    await s.initialize(0, 0);
    for (let i = 0; i < 3; i++) {
      const r = request();
      await s.limiter.acquire(r, new AbortController().signal);
      await s.limiter.finish(r.requestId, usage, settle);
    }
    await expect(
      s.limiter.acquire(request(), new AbortController().signal),
    ).rejects.toThrow("rate_limited");
    const keys = (await command("KEYS", `${s.prefix}:rate:*`)).split("\n");
    expect(Number(await command("PTTL", keys.at(-1)!))).toBeGreaterThan(0);
    // Seed only this isolated subject's elapsed requests to exercise the day cap.
    const day = Math.floor(Date.now() / 86400000) * 86400000;
    for (let i = 0; i < 20; i++)
      await command("ZADD", keys[0], String(day), `synthetic-day-${i}`);
    await expect(
      s.limiter.acquire(request(), new AbortController().signal),
    ).rejects.toThrow("rate_limited");
  });
  it("fails closed with an uninitialized or lost accounting ledger", async () => {
    const s = fresh();
    await expect(
      s.limiter.acquire(request(), new AbortController().signal),
    ).rejects.toThrow("unavailable");
    await s.initialize(0, 0);
    await expect(s.initialize(0, 0)).rejects.toThrow("unavailable");
    const month = new Date();
    month.setUTCDate(1);
    month.setUTCHours(0, 0, 0, 0);
    await command("DEL", `${s.prefix}:budget:${month.getTime()}`);
    await expect(
      s.limiter.acquire(request(), new AbortController().signal),
    ).rejects.toThrow("unavailable");
  });
  it("advances a skipped month only with both reconciled counters", async () => {
    const s = fresh();
    const p = redisPeriods(Date.now());
    const d = new Date(p.month);
    const previous = (n: number) =>
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - n, 1);
    const health = `${s.prefix}:health`;
    const historic = `${s.prefix}:budget:${previous(1)}`;
    const current = `${s.prefix}:budget:${p.month}`;
    const next = `${s.prefix}:budget:${p.end}`;
    const signal = () => new AbortController().signal;
    await command(
      "HSET",
      health,
      "epoch",
      "synthetic",
      "month",
      String(previous(2)),
      "next",
      String(previous(1)),
    );
    await command("SET", historic, "900");
    const r = request();
    await expect(s.limiter.acquire(r, signal())).rejects.toThrow("unavailable");
    await command("SET", current, "1700", "PXAT", String(p.retain));
    await expect(s.limiter.acquire(r, signal())).rejects.toThrow("unavailable");
    expect(await command("HGET", health, "month")).toBe(String(previous(2)));
    await command("SET", next, "800", "PXAT", String(p.nextRetain));
    await s.limiter.acquire(r, signal());
    expect(await command("HGET", health, "month")).toBe(String(p.month));
    expect(await command("GET", current)).toBe("21700");
    await s.limiter.finish(r.requestId, usage, settle);
    expect(await command("GET", current)).toBe("1800");
    expect(await command("GET", next)).toBe("800");
    expect(await command("GET", historic)).toBe("900");
  });
});
