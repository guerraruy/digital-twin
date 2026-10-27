import "server-only";
import { BoundaryError } from "./rate-limit";

declare const localAcceptanceBrand: unique symbol;
export type LocalAcceptancePolicy = Readonly<{ [localAcceptanceBrand]: true }>;
const issued = new WeakSet<object>();
const limits = Object.freeze({ deadlineMs: 60000, leaseMs: 80000 });

/** Trusted private test code only. Environment alone grants nothing: activation
 * additionally requires this nonserializable object identity at every layer. */
export function createLocalAcceptancePolicy(): LocalAcceptancePolicy {
  if (process.env.NODE_ENV !== "test")
    throw new BoundaryError("invalid_configuration");
  const policy = Object.freeze({}) as LocalAcceptancePolicy;
  issued.add(policy);
  return policy;
}

export function localAcceptanceLimits(policy?: LocalAcceptancePolicy) {
  if (policy === undefined) return undefined;
  if (
    process.env.NODE_ENV !== "test" ||
    typeof policy !== "object" ||
    policy === null ||
    !issued.has(policy)
  )
    throw new BoundaryError("invalid_configuration");
  return limits;
}
