import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import {
  BoundaryError,
  chatOutputFailures,
  type BoundaryCode,
  type ChatOutputFailure,
} from "./rate-limit";

/** The caller must supply a canonical IP from a deployment-trusted proxy, never
 * an arbitrary visitor header. Retain prior-secret aliases during rotation. */
export function privateSubject(
  ip: string,
  secret: string,
  epochDay = Math.floor(Date.now() / 86400000),
): string {
  if (!isIP(ip) || secret.length < 32)
    throw new BoundaryError("invalid_configuration");
  let canonical = isIP(ip) === 6 ? new URL(`http://[${ip}]/`).hostname : ip;
  const mapped = /^\[::ffff:([a-f0-9]{1,4}):([a-f0-9]{1,4})\]$/.exec(canonical);
  if (mapped) {
    const high = parseInt(mapped[1], 16),
      low = parseInt(mapped[2], 16);
    canonical = [high >> 8, high & 255, low >> 8, low & 255].join(".");
  }
  return createHmac("sha256", secret)
    .update(`${epochDay}\0${canonical}`)
    .digest("hex");
}

/** Daily unlinkable primary ID; previous-day/rotation aliases bridge live windows.
 * Keep a previous secret only until the last prior-day window/lease has expired. */
export function privateIdentity(
  ip: string,
  secret: string,
  previousSecret?: string,
  now = Date.now(),
) {
  const epochDay = Math.floor(now / 86400000);
  const subject = privateSubject(ip, secret, epochDay);
  const aliases = [privateSubject(ip, secret, epochDay - 1)];
  if (previousSecret)
    aliases.push(
      privateSubject(ip, previousSecret, epochDay),
      privateSubject(ip, previousSecret, epochDay - 1),
    );
  return { subject, identity: { epochDay, aliases } };
}

/** Explicit server-side deployment attestation, not a visitor header assertion.
 * Only use on verified direct Vercel ingress. No generic forwarded-header fallback. */
export function createTrustedIpReader(
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  if (
    env.VERCEL !== "1" ||
    env.CHAT_TRUSTED_PROXY !== "vercel" ||
    env.CHAT_PROXY_VERIFIED !== "true"
  )
    throw new BoundaryError("invalid_configuration");
  return (headers: Headers) => {
    const ip = headers.get("x-vercel-forwarded-for") ?? "";
    if (!isIP(ip) || ip.includes("%")) throw new BoundaryError("invalid_input");
    return ip;
  };
}

export const privacyNotices = {
  "en-US":
    "This AI assistant uses published professional and educational information. Avoid sharing sensitive personal data.",
  "it-IT":
    "Questo assistente IA utilizza informazioni professionali e formative pubblicate. Evita di condividere dati personali sensibili.",
  "pt-BR":
    "Este assistente de IA usa informações profissionais e educacionais publicadas. Evite compartilhar dados pessoais sensíveis.",
} as const;
const errors = {
  "en-US": "The request could not be completed. Please try again later.",
  "it-IT": "Non è stato possibile completare la richiesta. Riprova più tardi.",
  "pt-BR":
    "Não foi possível concluir a solicitação. Tente novamente mais tarde.",
};
export function publicBoundaryError(
  code: BoundaryCode,
  locale: keyof typeof errors,
  requestId: string,
) {
  return {
    status:
      code === "invalid_input" || code === "token_limit"
        ? 400
        : code === "rate_limited" ||
            code === "concurrency_limit" ||
            code === "spending_limit"
          ? 429
          : 503,
    headers: { "Cache-Control": "private, no-store" },
    body: { message: errors[locale], requestId },
  };
}

/** Allowlist logging is the redaction boundary: never spread caller/error objects.
 * Unknown fields, including secrets, prompts, IPs and abort reasons, are discarded. */
export function safeBoundaryLog(input: {
  requestId: string;
  code: BoundaryCode | "ok";
  elapsedMs: number;
  outputFailure?: ChatOutputFailure;
}) {
  const codes: (BoundaryCode | "ok")[] = [
    "ok",
    "invalid_configuration",
    "invalid_input",
    "token_limit",
    "rate_limited",
    "concurrency_limit",
    "spending_limit",
    "unavailable",
    "timeout",
    "cancelled",
    "provider_failure",
  ];
  return {
    event: "chat_request",
    requestId: /^[0-9a-f-]{36}$/.test(input.requestId)
      ? input.requestId
      : "invalid",
    code: codes.includes(input.code) ? input.code : "unavailable",
    elapsedMs: Number.isFinite(input.elapsedMs)
      ? Math.max(0, Math.round(input.elapsedMs))
      : 0,
    ...(input.code === "provider_failure" &&
    input.outputFailure &&
    chatOutputFailures.includes(input.outputFailure)
      ? { outputFailure: input.outputFailure }
      : {}),
  };
}
