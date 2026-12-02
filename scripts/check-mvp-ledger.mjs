import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";

const namespace = "dt:{digital-twin-production}";
const reservation = 20_000;
const monthlyCeiling = 5_000_000;
const pricingExpires = Date.UTC(2027, 2, 1);

function requireCheck(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const args = process.argv.slice(2);
  const baseline = args[0] === "--baseline";
  const requestIds = baseline ? [] : args;
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  requireCheck(
    (baseline && args.length === 1) ||
      (requestIds.length <= 2 &&
        new Set(requestIds).size === requestIds.length &&
        requestIds.every((id) => uuid.test(id))),
    "Use --baseline, no arguments, or one or two distinct chat request UUIDs",
  );
  const env = parseEnv(await readFile(".env", "utf8"));
  const origin = new URL(env.UPSTASH_REDIS_REST_URL);
  requireCheck(
    origin.protocol === "https:" &&
      /^[a-z0-9-]+\.upstash\.io$/i.test(origin.hostname) &&
      origin.href === `https://${origin.hostname}/` &&
      /^[\x21-\x7e]+$/.test(env.UPSTASH_REDIS_REST_TOKEN ?? ""),
    "Expected existing Upstash REST credentials in the ignored .env file",
  );

  async function redis(...command) {
    const response = await fetch(origin, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(6000),
      headers: {
        Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
    });
    requireCheck(response.ok, `Redis read failed (HTTP ${response.status})`);
    const value = await response.json();
    requireCheck(
      Object.hasOwn(value, "result"),
      "Redis rejected a read command",
    );
    return value.result;
  }

  const [seconds, micros] = await redis("TIME");
  const now = Number(seconds) * 1000 + Math.floor(Number(micros) / 1000);
  const date = new Date(now);
  requireCheck(Number.isFinite(now), "Redis TIME is invalid");
  const month = (offset) =>
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1);
  const [current, next] = [month(0), month(1)];
  const activeKey = `${namespace}:active`;
  const [[epoch, storedMonth, storedNext, halted], ttl, budgets, active] =
    await Promise.all([
      redis("HMGET", `${namespace}:health`, "epoch", "month", "next", "halt"),
      redis("PTTL", `${namespace}:health`),
      redis(
        "MGET",
        `${namespace}:budget:${current}`,
        `${namespace}:budget:${next}`,
      ),
      redis("ZCOUNT", activeKey, `(${now}`, "+inf"),
    ]);
  requireCheck(
    epoch === "v1" &&
      Number(ttl) === -1 &&
      Number(storedMonth) === current &&
      Number(storedNext) === next &&
      halted === null,
    "Production ledger needs operator reconciliation (health, epoch, rollover, or halt)",
  );
  requireCheck(
    Array.isArray(budgets) &&
      budgets.length === 2 &&
      budgets.every(
        (v) =>
          /^(0|[1-9][0-9]*)$/.test(String(v)) && Number(v) <= monthlyCeiling,
      ),
    "Production month balances are missing or exceed the ceiling",
  );

  if (baseline) {
    requireCheck(Number(active) === 0, "Production has an active lease");
    requireCheck(
      Number(budgets[0]) + 2 * reservation <= monthlyCeiling,
      "Production monthly balance cannot reserve USD 0.04",
    );
    const untilDayEnd = 86400000 - (now % 86400000);
    requireCheck(
      untilDayEnd >= 300000 && pricingExpires - now >= 300000,
      "Complete the smoke away from UTC rollover and pricing expiry",
    );
  }

  let admissions;
  let sameIdentity;
  if (requestIds.length) {
    const keys = new Map(requestIds.map((id) => [id, new Set()]));
    let cursor = "0";
    for (let page = 0; ; page++) {
      requireCheck(
        page < 30,
        "Too many rate keys for a bounded owner verification",
      );
      const [nextCursor, rateKeys] = await redis(
        "SCAN",
        cursor,
        "MATCH",
        `${namespace}:rate:*`,
        "COUNT",
        100,
      );
      for (const key of rateKeys) {
        const members = await redis("ZMSCORE", key, ...requestIds);
        requestIds.forEach((id, i) => {
          if (members[i] !== null) keys.get(id).add(key);
        });
      }
      cursor = String(nextCursor);
      if (cursor === "0") break;
    }
    const leases = await redis("ZMSCORE", activeKey, ...requestIds);
    admissions = requestIds.map((id, i) => ({
      admitted: keys.get(id).size > 0,
      activeLease: leases[i] !== null && Number(leases[i]) > now,
    }));
    if (requestIds.length === 2) {
      const [first, second] = requestIds.map((id) => keys.get(id));
      sameIdentity = [...first].some((key) => second.has(key));
    }
  }

  console.log(
    JSON.stringify(
      {
        utc: date.toISOString(),
        epoch,
        currentMonthMicrousd: Number(budgets[0]),
        nextMonthMicrousd: Number(budgets[1]),
        activeLeases: Number(active),
        preflight: baseline ? "ready" : undefined,
        admissions,
        sameIdentity,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  const message =
    error.cause || error instanceof TypeError || error instanceof SyntaxError
      ? "Read-only ledger check could not complete"
      : error.message;
  console.error(message);
  process.exitCode = 1;
});
