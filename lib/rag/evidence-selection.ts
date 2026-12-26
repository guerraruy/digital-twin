import "server-only";
import type { PublicSource } from "./manifest";
import type { RetrievedEvidence } from "./types";
import { fold, tokens } from "./evidence-text";

const professional =
  /\b(?:employ\w*|professional\w*|profission\w*|jobs?|career\w*|hired|empreg\w*|carreira|assunt\w*|carriera|lavorativ\w*|occupazion\w*)\b/u;
const work = /\b(?:worked|work|trabalh\w*|lavor\w*)\b/u;
const experience =
  /\b(?:experien\w*|esperienz\w*|qualifica\w*|mastery|expert\w*|domini\w*)\b/u;

function companyPhrase(company: string) {
  return " " + tokens(company).join(" ") + " ";
}

// Only a separate question about employment can leave a supported
// implementation question answerable without job evidence.
const paidWork =
  /\b(?:paid work|paid roles?|trabalho remunerado|lavoro retribuito)\b/u;
function asksBoth(text: string) {
  // A list of tools joined by "and" is not a second question.
  const parts = text.split(
    /[?;]|\b(?:and|e|ed)\s+(?=(?:was|is|did|were|has|foi|era|isso|esse|essa|se|si|questo|questa|faceva|trattava|what|how|como|o que|cosa|che cosa)\b)/u,
  );
  const asksAboutJob = (part: string) =>
    professional.test(part) || paidWork.test(part);
  return (
    parts.some(asksAboutJob) &&
    parts.some(
      (part) =>
        !asksAboutJob(part) &&
        /\b(?:build|built|develop\w*|implement\w*|creat\w*|constru\w*|desenvolv\w*|criou|realizz\w*|svilupp\w*|costru\w*)\b/u.test(
          part,
        ),
    )
  );
}

// The catalog identifies subjects only. No catalog text becomes evidence.
// This also recognizes requests for an approved project absent from the top k.
function subjects(question: string, sources: readonly PublicSource[]) {
  const phrase = " " + tokens(question).join(" ") + " ";
  const projects = new Set<string>();
  const companies = new Set<string>();
  const vocabulary = new Set<string>();
  for (const { entry, document } of sources) {
    if ("stack" in document.meta) {
      const { title, slug, stack } = document.meta;
      if (
        [title, slug].some((name) =>
          phrase.includes(" " + tokens(name).join(" ") + " "),
        )
      )
        projects.add(entry.id);
      for (const word of tokens(stack.join(" "))) vocabulary.add(word);
    } else if ("skills" in document) {
      for (const group of document.skills)
        for (const word of tokens(group.plainText)) vocabulary.add(word);
      for (const job of document.experiences) {
        const name = companyPhrase(job.company);
        if (name.trim() && phrase.includes(name)) companies.add(name);
      }
    }
  }
  // Match whole employer names longest first. Keep a delimiter so "in"
  // cannot bind to the next word after a name. A later "with <tool>"
  // remains visible even when the tool is absent from the skills catalog.
  const employers = new Set<string>();
  let remainder = phrase;
  for (const name of [...companies].sort((a, b) => b.length - a.length)) {
    if (!remainder.includes(name)) continue;
    employers.add(name);
    remainder = remainder.replaceAll(name, " , ");
  }
  // In employer comparisons, "with the work at …" introduces the other
  // employer. Keep an actual tool after an article as a possible subject.
  const topic =
    employers.size && !projects.size
      ? remainder
          .replace(/\b(with|com|con|using|usando) (?:the|o|a|il|la) /gu, "$1 ")
          .replace(
            /\b(?:with|com|con) (?:(?:his|her) )?(?:work|role|job|experience|trabalho|cargo|experiencia|lavoro|ruolo|esperienza|quello|quella)\b/gu,
            " ",
          )
      : question;
  const terms = new Set(
    tokens(topic).filter(
      (word) =>
        (vocabulary.has(word) && !/^\d+$/.test(word)) || /[.+#]/.test(word),
    ),
  );
  // A new identifier may occur only in a role or a project body. Match
  // an explicit subject even before it enters the curated skills/stack.
  if (!terms.size) {
    // Interrogative complements introduce a question, not a skill. Keep
    // scanning for a later explicit subject, even if it is uncatalogued.
    const subject =
      /\b(?:with|using|com|usando|con|su|in|em)\s+(?!(?:what|which|whom?|que|qual|quais|quem|quale|quali|chi|che)\b)([^\s,?!]+)/u.exec(
        topic,
      )?.[1];
    if (subject) for (const word of tokens(subject)) terms.add(word);
  }
  return { projects, employers, terms };
}

function mentions(row: RetrievedEvidence, terms: Set<string>) {
  const { body, attribution } = row.metadata.chunk;
  const job = attribution.source_type === "cv" && attribution.employment;
  const text = job ? body + " " + job.role : body;
  return tokens(text).some((word) => terms.has(word));
}

// Only an already selected project can lead to a narrower search. Its
// approved stack identifies search terms, never facts to put in the answer.
export function projectCoverage(
  question: string,
  selected: RetrievedEvidence[],
  sources: readonly PublicSource[],
) {
  const first = selected[0];
  if (
    first?.source_type !== "project" ||
    selected.some((row) => row.source_id !== first.source_id)
  )
    return;
  const meta = sources.find((s) => s.entry.id === first.source_id)?.document
    .meta;
  if (!meta || !("stack" in meta)) return;
  const phrase = (text: string) => " " + tokens(text).join(" ") + " ";
  const asked = phrase(question);
  const missing = new Set(
    meta.stack
      .flatMap((item) => item.split("/"))
      .map((tool) => phrase(tool.trim().replace(/\s+\d+(?:\.\d+)*$/, "")))
      .filter((term) => term.trim() && asked.includes(term)),
  );
  if (!missing.size) return;

  // Keep the leading passage and promote only rows that cover another
  // requested tool. Semantic order breaks ties within each search.
  const priority = [first];
  function consider(row: RetrievedEvidence) {
    if (row.source_id !== first.source_id) return;
    const body = phrase(row.metadata.chunk.body);
    const before = missing.size;
    for (const term of missing) if (body.includes(term)) missing.delete(term);
    if (missing.size < before && row !== first) priority.push(row);
  }
  selected.forEach(consider);
  return {
    sourceId: first.source_id,
    needsSearch: missing.size > 0,
    complete(extra: RetrievedEvidence[]) {
      extra.forEach(consider);
      return [
        ...priority,
        ...selected.filter((row) => !priority.includes(row)),
      ];
    },
  };
}

// Keep the first relevant record per requested identity ahead of repeats.
function coverage(
  rows: RetrievedEvidence[],
  key: (row: RetrievedEvidence) => string,
) {
  const seen = new Set<string>();
  const first: RetrievedEvidence[] = [],
    repeats: RetrievedEvidence[] = [];
  for (const row of rows) {
    const id = key(row);
    (seen.has(id) ? repeats : first).push(row);
    seen.add(id);
  }
  return [...first, ...repeats];
}

function employer(row: RetrievedEvidence) {
  const { attribution } = row.metadata.chunk;
  return row.evidence_kind === "employment" &&
    attribution.source_type === "cv" &&
    attribution.employment
    ? companyPhrase(attribution.employment.company)
    : "";
}

// Called only after candidate verification. Stable partitions retain the
// original rows, ranks and provenance. Both packing paths consume this order.
export function selectEvidence(
  question: string,
  rows: RetrievedEvidence[],
  sources: readonly PublicSource[],
): RetrievedEvidence[] {
  const text = fold(question);
  const { projects, employers, terms } = subjects(text, sources);
  const explicitJob = professional.test(text) || paidWork.test(text);
  const mixed = explicitJob && asksBoth(text);
  const comparison =
    /\b(?:compar\w*|confront\w*|differenc\w*|diferenc\w*|differenz\w*)\b/u.test(
      text,
    );
  if (
    !explicitJob &&
    !projects.size &&
    comparison &&
    /\b(?:projects?|projetos?|progett[oi])\b/u.test(text)
  ) {
    for (const row of rows)
      if (row.source_type === "project") projects.add(row.source_id);
    if (!projects.size) return [];
  }
  if (projects.size && (!explicitJob || mixed)) {
    const named = rows.filter((row) => projects.has(row.source_id));
    const direct = named.filter((row) => mentions(row, terms));
    const ordered = [
      ...direct,
      ...named.filter((row) => !direct.includes(row)),
    ];
    return coverage(ordered, (row) => row.source_id);
  }

  if (employers.size && !projects.size) {
    const jobs = rows.filter(
      (row) =>
        employers.has(employer(row)) && (!terms.size || mentions(row, terms)),
    );
    return coverage(jobs, employer);
  }

  // Named projects may include "work" or "experience". An explicit
  // employment request still requires matching work history.
  const requiresJob =
    explicitJob ||
    work.test(text.replace(/\bhow (?:does|do) (.+) work\b/u, "$1"));
  if (!requiresJob && !experience.test(text)) return rows;

  if (terms.size) {
    const matching = rows.filter(
      (row) => row.source_type !== "course" && mentions(row, terms),
    );
    const jobs = matching.filter((row) => row.evidence_kind === "employment");
    if (requiresJob && !jobs.length) {
      return mixed
        ? coverage(
            matching.filter((row) => row.source_type === "project"),
            (row) => row.source_id,
          )
        : [];
    }
    return [
      ...jobs,
      ...matching.filter((row) => row.evidence_kind !== "employment"),
    ];
  }

  if (projects.size) return [];
  // Broad career questions retain a CV gate without inventing a topic.
  const cv =
    rows.find((row) => row.evidence_kind === "employment") ??
    (!requiresJob && rows.find((row) => row.source_type === "cv"));
  return cv ? [cv, ...rows.filter((row) => row !== cv)] : [];
}
