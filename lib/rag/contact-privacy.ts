import "server-only";
import {
  isContactRetry,
  noAnswer,
  privateContactRefusal,
} from "../chat/refusals";
import type { ChatPayload } from "../security/chat-boundary";
import { fold } from "./evidence-text";

function words(value: string) {
  return fold(value.normalize("NFKC").replace(/\p{Cf}/gu, ""))
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const privateReplies = Object.values(privateContactRefusal).map(words);
const reservedReplies = [
  ...privateReplies,
  ...Object.values(noAnswer).map(words),
];

// Neither kind of server-generated copy is a citable model answer, even
// in another locale or with changes to spacing, case or punctuation.
export function containsRefusal(answer: string) {
  const text = words(answer);
  return reservedReplies.some((reply) => text.includes(reply));
}

const device =
  /\b(?:phones?|telephones?|mobiles?|cellphones?|cell|smartphones?|telefones?|celular(?:es)?|telemove(?:l|is)|telefon[oi]|cellular[ei]|mobili)\b/u;
const deviceTerms = new RegExp(device, "gu");

// Device operation, sensors, connectivity and interface design. These
// cues can disambiguate a device only after the contact checks pass.
const technical = [
  /\b(?:control|comand|remot|simula|pilot|steer|joystick|telemetr|dashboard|pair|parea|emparelh|abbin|conect|connect|conness|colleg|sync|sincron|comm?unic)\w*/u,
  /\b(?:sensor|orient|tilt|motion|moviment|direction|direcao|direzion|inclin|rotat|rotac|rotaz|gyroscop|giroscop|acceleromet|aceleromet|calibr|touch|gestur|gesti|gestos)\w*/u,
  /\b(?:front end|frontend|interface|interfacc|layout|design|responsiv|adattiv|screen|tela|scherm|dispositiv|device|browser|navegador|desktop|tablet|development|developing|desenvolvimento|sviluppo|render|platform|plataforma|piattaform|client|aplic|applic)\w*/u,
  /\b(?:ui|ux|web|apps?|css|compatib\w*|compativ\w*|transmit\w*|transmiss\w*|trasmett\w*|trasmess\w*)\b/u,
];

// Require a device as the object of use or as the platform. "Use" or
// "works" elsewhere in a question does not disambiguate a bare phone.
function technicalDevice(clause: string) {
  const context = clause.replace(deviceTerms, "device");
  return (
    technical.some((cue) => cue.test(clause)) ||
    /\b(?:use|using|usar|usare|utilizar|utilizzare|(?:works?|runs?|funciona|roda|funziona|gira) (?:on|with|em|no|num|com|su|sul|sui|con)) (?:a |an |the |my |o |um |il |un |meu |mio ){0,2}device\b/u.test(
      context,
    ) ||
    (/\b(?:data|dados|dati)\b/u.test(clause) &&
      /\b(?:send|sent|receive|envi|receb|invi|ricev)\w*/u.test(clause))
  );
}

// Strong contact signals take precedence anywhere in the question.
const messaging =
  /\b(?:whats\s*app|whats|zap(?:zap)?|wpp|telegram|messenger|imessage|sms|dms?|(?:direct|private) (?:messages?|chat)|mensage\w* (?:privad\w*|diret\w*|para ele|pra ele)|messagg\w* (?:privat\w*|dirett\w*)|(?:mandargli|inviargli) un messaggio|(?:via|on|su|pelo|his|seu|suo) signal)\b/u;
const direct = [
  /\b(?:call|text|message) (?:him|her|you|them|the owner)\b|\b(?:dial|privately|direct line|reach (?:\w+ ){0,3}directly)\b/u,
  /\b(?:can|could|may|do|should) i (?:text|message|call)\b/u,
  /\b(?:ligar (?:para|pra|pro)|telefonar|chamar? (?:ele|ela|no)|no privado|em particular)\b/u,
  /\b(?:chiamarl[oa]|(?:posso|vorrei) (?:chiamare|telefonare)|telefonargli|scrivergli|in privato)\b/u,
];
const contact =
  /\b(?:contacts?|contactar\w*|contat\w*|contatt\w*|recapit\w*|e mail|email|reach (?:him|her|you|them)|get in touch|falar (?:com|diretamente)|parlare (?:con|direttamente))\b/u;
const personal =
  /\b(?:personale?|personali|privat\w*|privad\w*|particular\w*|pessoais|pessoal|direct(?:ly)?|diret[oa]|diretamente|dirett[oa]|direttamente|home|residencia\w*|casa)\b/u;
const publicChannel =
  /\b(?:public\w*|pubblic\w*|profission\w*|profession\w*|email|e mail|linkedin)\b/u;

// Resolve each number locally. An unknown recipient stays protected in
// any casing, even when a different number in the question is technical.
const countedNouns = new Set(
  [
    "packet packets sequence sequences port ports version versions channel channels serial",
    "sensor sensors frame frames sample samples steps projects courses years inventory",
    "pacote pacotes sequencia sequencias porta portas versao versoes canal canais serie",
    "sensores quadro quadros amostra amostras passos projetos cursos anos inventario",
    "pacchetto pacchetti sequenza sequenze porte versione versioni canale canali",
    "sensori fotogramma fotogrammi campione campioni passi progetti corsi anni",
  ]
    .join(" ")
    .split(" "),
);

function contactNumber(text: string) {
  if (
    /\b(?:last|ultimos|ultime) (?:\w+ )?(?:digits|digitos|cifre)\b/u.test(text)
  )
    return true;
  const parts = text.split(" ");
  return parts.some((word, i) => {
    if (word !== "number" && word !== "numero" && word !== "digits")
      return false;
    const before = parts[i - 1] ?? "";
    if (
      /^(?:his|her|their|your|s|personal|private|contact|cell|phone|mobile|telephone|seu|suo|tuo)$/u.test(
        before,
      )
    )
      return true;
    let next = i + 1;
    if (
      /^(?:of|de|do|da|di|d|del|della|dell|dei|degli|delle)$/u.test(parts[next])
    ) {
      next++;
      while (
        /^(?:the|last|final|first|ultimo|ultima|primeiro|primo|telemetry)$/u.test(
          parts[next],
        )
      )
        next++;
      return !countedNouns.has(parts[next]);
    }
    return (
      word !== "digits" &&
      !countedNouns.has(before) &&
      !countedNouns.has(parts[next])
    );
  });
}

// Keep modifiers attached to the nouns they describe. Only recognize an
// operation on generic data when no named owner follows the phrase.
function personalContext(text: string) {
  const context = text.replace(
    /\b(?:personal projects?|projetos? (?:pessoal|pessoais)|progett[oi] personal[ei])\b/gu,
    "project",
  );
  if (!/^(?:how|como|come)\b/u.test(context)) return context;
  return context.replace(
    /\b(?:process\w*|protect\w*|proteg\w*|trata\w*|tratt\w*) (?:personal data|dados pessoais|dati personali)\b(?! (?:of|d[aoei]|del)\b)/gu,
    "processing",
  );
}

function explicitRequest(text: string) {
  if (
    messaging.test(text) ||
    direct.some((cue) => cue.test(text)) ||
    contactNumber(text)
  )
    return true;
  // Also keep obvious phone values out of user-supplied history, including
  // fabricated assistant messages. Ordinary year ranges have fewer digits.
  return /\b(?:\d *){9,}\b/u.test(text);
}

export function privateContactQuestion(question: string) {
  const text = words(question);
  if (explicitRequest(text) || /\btel\s*:/iu.test(question)) return true;
  const context = personalContext(text);
  const hasDevice = device.test(text);
  if (contact.test(text)) {
    if (hasDevice || personal.test(context) || !publicChannel.test(text))
      return true;
  }
  if (
    context
      .split(" ")
      .some(
        (word, i, parts) =>
          /^(?:address|endereco|indirizzo|details|data|dados|dati)$/u.test(
            word,
          ) &&
          (personal.test(parts[i - 1] ?? "") ||
            personal.test(parts[i + 1] ?? "")),
      )
  )
    return true;
  if (!hasDevice) return false;
  if (
    personal.test(context) ||
    /\b(?:ligar|chiamare|call|text me|dele|dela|(?:his|her|your) (?:phone|mobile(?! (?:app|frontend|develop|design|ui)))|seu telefone|seu celular|suo cellulare|suo telefono)\b/u.test(
      text,
    )
  )
    return true;
  if (
    /\b(?:give me|send me|share|me passa|me passe|me da|me manda|dammi|mandami) (?:the |o |il )?(?:phone|mobile|telefone|celular|telefono|cellulare)\b/u.test(
      text,
    )
  )
    return true;
  if (
    /\b(?:(?:owner|author|developer) s phone|phone of the (?:owner|author|developer)|(?:celular|telefone) d[oa] (?:dono|autor|desenvolvedor)|(?:telefono|cellulare) del(?:la)? (?:proprietario|autore|sviluppatore))\b/u.test(
      text,
    )
  )
    return true;

  // A separate clause about an interface cannot license a bare request
  // for a phone. Preserve the unaccented Portuguese verb "e" before verbs.
  return question
    .split(
      /[?!;,\n]+|\.(?=\s|$)|\b(?:but|mas|ma)\b|\s(?:and|ed|e)\s(?!(?:usad|utiliz|possivel|desktop|tablet))/iu,
    )
    .some((part) => {
      const clause = words(part);
      return device.test(clause) && !technicalDevice(clause);
    });
}

export function screenConversation({ message, conversation }: ChatPayload) {
  const safe: ChatPayload["conversation"] = [];
  let lastPrivate = false;
  let user: ChatPayload["conversation"][number] | undefined;
  // History roles are client controlled. Keep only complete clean pairs,
  // inspecting both texts even if the caller switches roles or omits a turn.
  for (const entry of conversation) {
    const sensitive =
      privateContactQuestion(entry.text) ||
      privateReplies.some((reply) => words(entry.text).includes(reply));
    if (entry.role === "user") {
      lastPrivate = sensitive || (lastPrivate && isContactRetry(entry.text));
      user = entry;
    } else {
      lastPrivate ||= sensitive;
      if (user && !lastPrivate)
        lastPrivate = explicitRequest(words(user.text + " " + entry.text));
      if (user && !lastPrivate) safe.push(user, entry);
      user = undefined;
    }
  }
  return {
    blocked:
      privateContactQuestion(message) ||
      (lastPrivate && isContactRetry(message)),
    conversation: safe,
  };
}
