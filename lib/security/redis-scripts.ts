import "server-only";

/** One Redis primary, explicit keys and server TIME. No prompt or raw IP data.
 * Scripts serialize mutations, but Redis Lua errors do NOT roll writes back.
 * Charge before admission writes; mark settlement before refunding. Partial
 * failures therefore retain excess charges instead of granting extra budget. */
export const bootstrapScript = `
if redis.call('EXISTS', KEYS[1]) == 1 then return 'exists' end
if redis.call('EXISTS', KEYS[2]) == 1 or redis.call('EXISTS', KEYS[3]) == 1 then return 'unavailable' end
local t = redis.call('TIME'); local now = t[1]*1000 + math.floor(t[2]/1000)
if now < tonumber(ARGV[2]) or now >= tonumber(ARGV[3]) then return 'unavailable' end
redis.call('SET', KEYS[2], ARGV[6], 'PXAT', ARGV[4])
redis.call('SET', KEYS[3], ARGV[7], 'PXAT', ARGV[5])
redis.call('HSET', KEYS[1], 'epoch', ARGV[1], 'month', ARGV[2], 'next', ARGV[3])
return 'ok'
`;

// KEYS: health, current month, next month, active leases, request, rate aliases...
// ARGV: epoch, month start/end, retention current/next, day start/end,
// id, reserve, monthly ceiling, lease ms, minute/day/10min quotas, 10min window,
// visitor/global concurrency, pricing version.
export const acquireScript = `
local t = redis.call('TIME'); local now = t[1]*1000 + math.floor(t[2]/1000)
local month = tonumber(ARGV[2]); local monthEnd = tonumber(ARGV[3])
local day = tonumber(ARGV[6]); local dayEnd = tonumber(ARGV[7])
if now < month or now >= monthEnd or now < day or now >= dayEnd then return 'unavailable' end
if now + tonumber(ARGV[11]) >= tonumber(ARGV[19]) then return 'unavailable' end
if redis.call('HGET', KEYS[1], 'epoch') ~= ARGV[1] or redis.call('HGET', KEYS[1], 'halt') then return 'unavailable' end
local recorded = tonumber(redis.call('HGET', KEYS[1], 'month'))
local recordedNext = tonumber(redis.call('HGET', KEYS[1], 'next'))
if not recorded or not recordedNext or recorded >= recordedNext or recorded > month then return 'unavailable' end
if recorded == month and recordedNext ~= monthEnd then return 'unavailable' end
if recorded < month and recordedNext > month then return 'unavailable' end
local function budget(raw)
  if raw == '0' then return 0 end
  if raw and string.match(raw, '^[1-9]%d*$') then return tonumber(raw) end
end
local spent = budget(redis.call('GET', KEYS[2]))
local rawNext = redis.call('GET', KEYS[3])
local nextSpent = budget(rawNext)
-- Only an ordinary adjacent rollover can create the new future counter.
-- A skipped rollover requires both counters to have been explicitly recovered.
local createNext = not rawNext and recordedNext == month
if createNext then nextSpent = 0 end
if not spent or not nextSpent then return 'unavailable' end
if redis.call('EXISTS', KEYS[5]) == 1 then return 'unavailable' end
redis.call('ZREMRANGEBYSCORE', KEYS[4], '-inf', now)
local seen = {}; local minute = 0; local daily = 0; local window = 0; local concurrent = 0
local cutoff = now - tonumber(ARGV[15])
for i = 6, #KEYS do
  local rows = redis.call('ZRANGEBYSCORE', KEYS[i], math.min(day, cutoff), '+inf', 'WITHSCORES')
  for j = 1, #rows, 2 do
    local id = rows[j]; local at = tonumber(rows[j+1])
    if not seen[id] then
      seen[id] = true
      if at > now - 60000 then minute = minute + 1 end
      if at >= day then daily = daily + 1 end
      if at > cutoff then window = window + 1 end
      if redis.call('ZSCORE', KEYS[4], id) then concurrent = concurrent + 1 end
    end
  end
end
if seen[ARGV[8]] then return 'unavailable' end
if minute >= tonumber(ARGV[12]) or daily >= tonumber(ARGV[13]) or window >= tonumber(ARGV[14]) then return 'rate_limited' end
if concurrent >= tonumber(ARGV[16]) or redis.call('ZCARD', KEYS[4]) >= tonumber(ARGV[17]) then return 'concurrency_limit' end
local reserve = tonumber(ARGV[9]); local ceiling = tonumber(ARGV[10]); local leaseEnd = now + tonumber(ARGV[11])
local cross = leaseEnd >= monthEnd
if spent + reserve > ceiling then return 'spending_limit' end
if cross and nextSpent + reserve > ceiling then return 'spending_limit' end
if createNext then redis.call('SET', KEYS[3], 0, 'PXAT', ARGV[5]) end
if recorded ~= month then redis.call('HSET', KEYS[1], 'month', ARGV[2], 'next', ARGV[3]) end
redis.call('INCRBY', KEYS[2], reserve)
if cross then redis.call('INCRBY', KEYS[3], reserve) end
redis.call('ZADD', KEYS[6], now, ARGV[8])
redis.call('PEXPIREAT', KEYS[6], math.max(dayEnd, now + tonumber(ARGV[15])))
redis.call('ZADD', KEYS[4], leaseEnd, ARGV[8])
redis.call('PEXPIRE', KEYS[4], ARGV[11])
redis.call('HSET', KEYS[5], 'reserve', reserve, 'cross', cross and '1' or '0', 'price', ARGV[18], 'expires', leaseEnd)
redis.call('PEXPIREAT', KEYS[5], leaseEnd)
return 'ok'
`;

// KEYS: same first five as admission. ARGV: id, known-cost-or--1, price version.
export const finishScript = `
if redis.call('EXISTS', KEYS[5]) == 0 then return 'expired' end
if redis.call('HGET', KEYS[5], 'done') then return 'ok' end
local t = redis.call('TIME'); local now = t[1]*1000 + math.floor(t[2]/1000)
if now >= tonumber(redis.call('HGET', KEYS[5], 'expires')) then return 'expired' end
local cost = tonumber(ARGV[2]); local reserve = tonumber(redis.call('HGET', KEYS[5], 'reserve'))
if cost >= 0 and redis.call('HGET', KEYS[5], 'price') ~= ARGV[3] then cost = -1 end
if cost > reserve then
  redis.call('HSET', KEYS[1], 'halt', 'cost_envelope')
  return 'spending_limit'
end
local cross = redis.call('HGET', KEYS[5], 'cross') == '1'
if cost >= 0 and (redis.call('EXISTS', KEYS[2]) == 0 or (cross and redis.call('EXISTS', KEYS[3]) == 0)) then return 'unavailable' end
redis.call('HSET', KEYS[5], 'done', '1')
if cost >= 0 then
  redis.call('DECRBY', KEYS[2], reserve - cost)
  if cross then redis.call('DECRBY', KEYS[3], reserve - cost) end
  redis.call('ZREM', KEYS[4], ARGV[1])
end
-- Unknown usage retains both cost and concurrency lease until expiry.
return 'ok'
`;
