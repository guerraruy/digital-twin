import "server-only";
import { fold, tokens } from "./evidence-text";
import { contradictsAngleBound } from "./angle-bounds";
import type { PublicSource } from "./manifest";
import type { RetrievedEvidence } from "./types";

function phrase(text: string) {
  return " " + tokens(text).join(" ") + " ";
}

// Recognition only. No employer-to-skill mapping, roles, dates or source
// bodies from this vocabulary can authorize a claim.
export function claimVocabulary(sources: readonly PublicSource[]) {
  const companies = new Set<string>();
  const projects = new Set<string>();
  const terms = new Set<string>();
  const courses = new Map<string, string>();
  for (const { document, entry } of sources) {
    if ("experiences" in document) {
      for (const job of document.experiences)
        companies.add(phrase(job.company));
      for (const group of document.skills)
        for (const skill of group.plainText.split(","))
          terms.add(phrase(skill.split("(")[0]));
    } else if ("modules" in document) {
      courses.set(phrase(document.meta.title), entry.id);
    } else if ("stack" in document.meta) {
      projects.add(phrase(document.meta.title));
      for (const item of document.meta.stack)
        for (const term of item.split("/"))
          terms.add(phrase(term.replace(/\s+\d+(\.\d+)*$/, "")));
    }
  }
  terms.delete("  ");
  return { companies, projects, terms, courses };
}
export type ClaimVocabulary = ReturnType<typeof claimVocabulary>;

const paidEmployment =
  /\b(?:paid (?:job|work|role|employment)|(?:emprego|trabalho) (?:pago|remunerado)|lavoro (?:pagato|retribuito))\b/u;
const professional = [
  paidEmployment,
  /\b(?:employ(?:ed|ment|er|ee)s?|hired|careers?|professionally|professional (?:use|work)|(?:professional|work|job) (?:experience|history|background|skills?|qualifications?|achievements?|responsibilities))\b/u,
  /\b(?:empregos?|empregad[oa]s?|contratad[oa]s?|carreira|profissionalmente|(?:experiencia|historico|atuacao|uso|trabalho) profissional|experiencia (?:de trabalho|laboral)|responsabilidades profissionais)\b/u,
  /\b(?:assunt[oaie]|carriera|professionalmente|esperienza (?:di lavoro|lavorativa|professionale)|(?:percorso|uso|lavoro) professionale|responsabilita professionali)\b/u,
];
const workplace =
  /\b(?:work(?:s|ed)? (?:at|for)|(?:trabalh(?:a|ou|ava)|atu(?:a|ou)) (?:na|no|para)|(?:ha lavorato|lavor(?:a|ava|o)) (?:presso|per)) /u;
const namedWorkplace =
  /\b(?:[Ww]ork(?:s|ed)? (?:at|for)|[Tt]rabalh(?:a|ou|ava) para|[Ll]avor(?:a|ava|ò|ato) (?:presso|per)|[Ee]mployed by) \p{Lu}/u;
const organization =
  /\b(?:company|employer|agency|startup|empresa|agencia|azienda|societa|agenzia)\b/u;
const denial =
  /\b(?:never|nunca|jamais|mai|(?:did not|didn't|does not|doesn't) work|nao (?:trabalh\w*|tem|teve)|non (?:ha )?(?:lavor\w*|ha|aveva)|has no professional experience)\b/u;
const generalExperience =
  /\b(?:(?:has|have|had|tem|possui|tinha|ha|aveva) (?:\d+\+? (?:years? of|anos? de|anni? di) )?(?:experience|experiencia|esperienza)|mastery|expert\w*|qualifica\w*|domini\w*)\b/u;
const independent =
  /\b(?:independent projects?|personal projects?|projetos? (?:independentes?|pessoais|pessoal)|progett[oi] (?:indipendent[ei]|personal[ei]))\b/u;
function qualified(text: string) {
  return (
    /^(?:(?:there (?:is|are) )?no (?:published )?(?:evidence|records?)|nao (?:ha|consta|existe|encontrei)|non (?:risulta|ci sono|e documentat\w*))\b/u.test(
      text,
    ) ||
    /\b(?:do(?:es)? not|doesn't|don't|nao|non) (?:document\w*|establish\w*|confirm\w*|prove|show|provide|support\w*|indica\w*|comprova\w*|demonstr\w*|mostra\w*|conferm\w*|dimostr\w*|attest\w*|risulta\w*)\b/u.test(
      text,
    ) ||
    /\b(?:is not|isn't|nao (?:e|esta)|non e) (?:document\w*|established|confirmed|comprovad\w*|confermat\w*)\b/u.test(
      text,
    )
  );
}

const roles = [
  "engineer engenheiro engenheira ingegnere",
  "developer desenvolvedor desenvolvedora sviluppatore sviluppatrice",
  "architect arquiteto arquiteta architetto architetta",
  "manager gerente gestore",
  "director diretor diretora direttore direttrice",
  "analyst analista",
  "designer",
  "consultant consultor consultora consulente",
  "cto",
  "ceo",
].map((group) => group.split(" "));
const levels = ["senior", "junior", "lead", "principal"];

type Job = NonNullable<
  Extract<
    RetrievedEvidence["metadata"]["chunk"]["attribution"],
    { source_type: "cv" }
  >["employment"]
>;

const months = new Map<string, string>();
for (const locale of ["en-US", "pt-BR", "it-IT"]) {
  const format = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  });
  for (let i = 0; i < 12; i++)
    months.set(
      fold(format.format(Date.UTC(2000, i, 1))),
      String(i + 1).padStart(2, "0"),
    );
}

// Compare explicit endpoints at the precision given. A single year can
// describe work anywhere inside the interval.
function periodMatches(text: string, job: Job) {
  const dated = text.replace(
    /\b(\p{L}+) (?:de )?((?:19|20)\d{2})\b/gu,
    (original, name, year) =>
      months.has(name) ? year + "-" + months.get(name) : original,
  );
  const dates = dated.match(/\b(?:19|20)\d{2}(?:-\d{2}\b)?\b/g) ?? [];
  if (
    /\b(currently|present|atualmente|presente|attualmente|oggi)\b/u.test(
      text,
    ) &&
    job.end !== "Present"
  )
    return false;
  if (dates.length === 1 && /\b(?:since|desde|dal)\b/u.test(text))
    return job.start.startsWith(dates[0]) && job.end === "Present";
  if (dates.length === 2)
    return job.start.startsWith(dates[0]) && job.end.startsWith(dates[1]);
  return dates.every(
    (date) =>
      date >= job.start.slice(0, date.length) &&
      (job.end === "Present" || date <= job.end.slice(0, date.length)),
  );
}

// Technical identifiers and distinctive named techniques can be checked
// literally. Common prose and translated responsibilities are not entailment.
function technicalTerms(
  raw: string,
  vocabulary: Set<string>,
  citedFacts: string[],
) {
  const text = phrase(raw);
  const required = [...vocabulary].filter((term) => text.includes(term));
  for (const identifier of raw.match(/[\p{L}\d.+#]+/gu) ?? []) {
    const word = identifier.replace(/\.+$/, "");
    const [token] = tokens(word);
    if (
      token &&
      /\p{L}/u.test(token) &&
      (/[.#+]/.test(token) ||
        /^[A-Z]{3,}$/.test(word) ||
        /[a-z][A-Z]/.test(word))
    )
      required.push(phrase(token));
  }
  // An identifier followed by a named feature is more specific than the
  // identifier alone. This also applies when only the job is cited.
  for (const match of raw.matchAll(/[.+#]\w+ ([A-Z][a-z]+ [A-Z][a-z]+)\b/g))
    required.push(phrase(match[1]));

  // Detect literal transfers of distinctive wording between cited sources.
  // Ignore short/common fragments. A hit can only add a requirement.
  const words = tokens(raw);
  for (let i = 0; i + 2 < words.length; i++) {
    const span = words.slice(i, i + 3);
    if (span.some((word) => word.length < 3)) continue;
    const fragment = " " + span.join(" ") + " ";
    if (
      fragment.length >= 20 &&
      citedFacts.some((facts) => facts.includes(fragment))
    )
      required.push(fragment);
  }
  return required;
}

function statements(answer: string, names: string[]) {
  const named = (part: string) => {
    const normalized = phrase(part);
    return names.some((name) => normalized.includes(name));
  };
  return answer
    .split(
      /[!?;\n]+|\.(?=\s|$)|\b(?:but|however|mas|porém|porem|ma|tuttavia|while|enquanto|mentre)\b/iu,
    )
    .flatMap((sentence) => {
      const parts = sentence.split(/\s+(?:and|e|ed)\s+/iu);
      // Keep joint subjects and technology lists intact. A qualification
      // applies only to its own clause, never to an adjacent assertion.
      if (parts.length === 1) return parts;
      const groups: string[] = [];
      for (const part of parts) {
        const previous = groups.at(-1);
        const joint = names.includes(
          phrase(part.replace(/^(at|na|no|presso) /iu, "")),
        );
        if (
          !previous ||
          qualified(fold(part.trim())) ||
          qualified(fold(previous.trim())) ||
          (named(previous) &&
            named(part) &&
            !joint &&
            !names.includes(phrase(previous)))
        )
          groups.push(part);
        else groups[groups.length - 1] += " " + part;
      }
      return groups;
    })
    .map((s) => s.trim())
    .filter(Boolean);
}

export function employmentSupportFailure(
  answer: string,
  cited: readonly RetrievedEvidence[],
  vocabulary = claimVocabulary([]),
) {
  const companies = new Set(vocabulary.companies);
  const projects = new Set(vocabulary.projects);
  const terms = new Set(vocabulary.terms);
  const jobs: { company: string; job: Job; facts: string }[] = [];
  const projectBodies = new Map<string, string[]>();
  const citedFacts: string[] = [];
  for (const row of cited) {
    const { attribution, body } = row.metadata.chunk;
    if (
      row.evidence_kind === "employment" &&
      attribution.source_type === "cv" &&
      attribution.employment
    ) {
      const job = attribution.employment;
      const company = phrase(job.company);
      companies.add(company);
      jobs.push({ company, job, facts: phrase(job.role + " " + body) });
      citedFacts.push(phrase(body));
    }
    if (attribution.source_type === "project") {
      const name = phrase(attribution.project_title);
      projects.add(name);
      const facts = phrase(body);
      projectBodies.set(name, [...(projectBodies.get(name) ?? []), body]);
      citedFacts.push(facts);
      // A project-specific named technique cannot be borrowed by a job
      // merely because both sources use the same parent framework.
      for (const match of body.matchAll(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g))
        terms.add(phrase(match[0]));
    }
  }
  for (const raw of statements(answer, [...companies, ...projects])) {
    const text = fold(raw);
    if (qualified(text)) continue;
    const normalized = phrase(text);
    // Overall tenure plus a skill mention cannot establish a duration.
    // Require direct support in one cited job for explicit years per tool.
    if (
      /\b(?:years?|anos?|anni?)\b/u.test(text) &&
      [...vocabulary.terms].some((term) => normalized.includes(term)) &&
      !jobs.some(({ facts }) => facts.includes(normalized))
    )
      return "missing_cv_support";
    const employers = [...companies].filter((name) =>
      normalized.includes(name),
    );
    const namedProjects = [...projects].filter((name) =>
      normalized.includes(name),
    );
    const project = namedProjects.length > 0 || independent.test(text);
    if (
      project &&
      (!projectBodies.size ||
        namedProjects.some((name) => !projectBodies.has(name)))
    )
      return "missing_project_support";
    const words = tokens(text);
    const claimedRoles = roles.filter((group) =>
      group.some((word) => words.includes(word)),
    );
    const workplaceClaim = workplace.test(text);
    if (
      !employers.length &&
      (namedWorkplace.test(raw) ||
        (!project &&
          /(?:^(?:[Aa]t|[Nn][ao]|[Pp]resso) \p{Lu}[^,]*,|[Tt]rabalh(?:a|ou|ava) n[ao] \p{Lu})/u.test(
            raw,
          )))
    )
      return "missing_cv_support";
    const jobClaim =
      employers.length > 0 ||
      professional.some((cue) => cue.test(text)) ||
      (workplaceClaim && organization.test(text)) ||
      (!project &&
        claimedRoles.length > 0 &&
        /\b(?:as|como|come|was|is|foi|era|e|cargo|ruolo|role)\b/u.test(text));
    // An unrelated cited job cannot establish pay for a personal project.
    if (project && paidEmployment.test(text)) return "missing_cv_support";
    if (!jobClaim) {
      // Check the reverse transfer only for an unambiguous single project.
      // A comparison has no per-side citation binding in the draft schema.
      const subject =
        namedProjects.length === 1
          ? namedProjects[0]
          : !namedProjects.length &&
              projectBodies.size === 1 &&
              cited.every((row) => row.source_type === "project")
            ? [...projectBodies.keys()][0]
            : undefined;
      if (subject) {
        const title = subject;
        const own = projectBodies.get(title)!.map(phrase);
        // A cross-reference can mention the subject by its approved name.
        // Only discount identifiers inside that exact title. A separate
        // occurrence in the predicate still requires support.
        const predicate = normalized.replaceAll(title, " ");
        // A catalogued tool needs direct support even when it appeared
        // only in the question. The catalog itself supplies no facts.
        const unsupported = technicalTerms(raw, terms, citedFacts).some(
          (term) =>
            (!title.includes(term) || predicate.includes(term)) &&
            (vocabulary.terms.has(term) ||
              citedFacts.some((body) => body.includes(term))) &&
            !own.some((body) => body.includes(term)),
        );
        if (unsupported) return "missing_project_support";
      }
      if (subject && contradictsAngleBound(text, projectBodies.get(subject)!))
        return "missing_project_support";
      if (
        generalExperience.test(text) &&
        !project &&
        !cited.some((row) => row.source_type === "cv")
      )
        return "missing_cv_support";
      continue;
    }
    if (denial.test(text)) return "missing_cv_support";
    const required = technicalTerms(raw, terms, citedFacts);
    if (claimedRoles.length) {
      for (const level of levels) {
        if (words.includes(level)) claimedRoles.push([level]);
      }
    }
    const supports = (name?: string) =>
      jobs.some(
        ({ company, job, facts }) =>
          (!name || name === company) &&
          claimedRoles.every((group) =>
            group.some((word) => tokens(job.role).includes(word)),
          ) &&
          periodMatches(text, job) &&
          required.every(
            (term) => facts.includes(term) || company.includes(term),
          ),
      );
    if (employers.length ? !employers.every(supports) : !supports())
      return "missing_cv_support";
  }
}
