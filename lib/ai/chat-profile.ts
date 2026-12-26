// Public provider identity only. Shared by Next's offline build and the server.
// A provider selects exactly one model. Keys never enter build constants.
export const terraModel = "gpt-6.1-terra";
export const geminiModel = "gemini-3.5-flash-lite";
export type ChatProvider = "gemini" | "openai";

export function configuredProvider(
  env: Readonly<Record<string, string | undefined>>,
): ChatProvider {
  const name = env.LLM_PROVIDER ?? "gemini";
  if (
    name === "openai" &&
    env.LLM_CHAT_MODEL === terraModel &&
    env.LLM_SERVICE_TIER === "default"
  )
    return name;
  if (
    name === "gemini" &&
    (env.LLM_CHAT_MODEL ?? geminiModel) === geminiModel &&
    env.LLM_SERVICE_TIER === undefined
  )
    return name;
  throw Error("Invalid chat provider configuration");
}

export function builtProvider(): ChatProvider {
  const provider = process.env.STATIC_CHAT_PROVIDER ?? "gemini";
  if (provider !== "openai" && provider !== "gemini")
    throw Error("Invalid chat build");
  return provider;
}
