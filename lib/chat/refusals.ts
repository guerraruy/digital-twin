import type { Locale } from "../../i18n/routing";

export const noAnswer = {
  "en-US":
    "I couldn't find enough information in the portfolio to answer that question.",
  "it-IT":
    "Non ho trovato informazioni sufficienti nel portfolio per rispondere a questa domanda.",
  "pt-BR":
    "Não encontrei informações suficientes no portfólio para responder a essa pergunta.",
} as const satisfies Record<Locale, string>;

export const privateContactRefusal = {
  "en-US":
    "I can't share personal contact details. You can use the professional contact options in the portfolio.",
  "it-IT":
    "Non posso condividere recapiti personali. Puoi usare i canali di contatto professionali indicati nel portfolio.",
  "pt-BR":
    "Não posso fornecer dados de contato pessoais. Você pode utilizar os canais profissionais disponíveis no portfólio.",
} as const satisfies Record<Locale, string>;

// Only meaningful immediately after a private-contact refusal.
export function isContactRetry(message: string) {
  return /\b(?:give it to me|share it|tell me anyway|send it|just the digits|mesmo assim|assim mesmo|s[oó] os d[ií]gitos|dimmelo|mandamelo|dammi le cifre|dimmi lo stesso)\b/iu.test(
    message,
  );
}
