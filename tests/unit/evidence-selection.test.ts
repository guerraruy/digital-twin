import { describe, expect, it } from "vitest";
import {
  projectCoverage,
  selectEvidence,
} from "../../lib/rag/evidence-selection";
import type { PublicSource } from "../../lib/rag/manifest";
import type { RetrievedEvidence } from "../../lib/rag/types";

// Minimal post-authorization fixtures. The catalog is for identifying subjects
// only, including when a requested source has no retrieved evidence.
const sources = [
  {
    entry: { id: "cv" },
    document: {
      meta: {},
      skills: [{ plainText: "React, Next.js, SQL." }],
      experiences: ["Orion", "Orion Norte", "Café Azul", "SQL Works"].map(
        (company) => ({ company }),
      ),
    },
  },
  ...["Alpha Lab", "Beta Studio", "Café Vert"].map((title) => ({
    entry: { id: title },
    document: {
      meta: {
        title,
        slug: title.toLowerCase().replace(" ", "-"),
        stack: ["C#", ".NET 10", "Next.js"],
      },
    },
  })),
] as PublicSource[];

function row(
  kind: "employment" | "cv_section" | "project_technical",
  body: string,
  source = "cv",
) {
  return {
    source_id: source,
    source_type: source === "cv" ? "cv" : "project",
    evidence_kind: kind,
    metadata: {
      chunk: {
        body,
        attribution: { source_type: source === "cv" ? "cv" : "project" },
      },
    },
  } as RetrievedEvidence;
}
const skills = row("cv_section", "React, Next.js, SQL.");
const summary = row(
  "cv_section",
  "Frontend engineer focused on Next.js and React.",
);
const unrelated = row("employment", "Developed React interfaces.");
const job = row("employment", "Delivered applications with React, Next.js.");
const project = row(
  "project_technical",
  "Next.js and React interfaces.",
  "Alpha Lab",
);
const flight = row(
  "project_technical",
  "C# calculations on .NET.",
  "Beta Studio",
);
const extra = row("project_technical", "Request handling.", "Alpha Lab");

function select(question: string, ...rows: RetrievedEvidence[]) {
  return selectEvidence(question, rows, sources);
}

describe("RAG-08 explicit technology coverage", () => {
  const service = row("project_technical", "A .NET service.", "Alpha Lab");
  const model = row("project_technical", "Built the model in C#.", "Alpha Lab");
  it.each([
    "What did he build with C# and .NET, and was it paid work?",
    "O que ele desenvolveu com C# e .NET e isso foi trabalho remunerado?",
    "Che cosa ha realizzato con C# e .NET ed era un lavoro retribuito?",
  ])("complements a verified project without inferring employment: %s", (q) => {
    const first = select(q, unrelated, service, skills);
    const plan = projectCoverage(q, first, sources)!;
    expect(plan.sourceId).toBe(service.source_id);
    expect(plan.needsSearch).toBe(true);
    expect(plan.complete([extra, model, model])).toEqual([service, model]);
    expect(projectCoverage(q, [service, model], sources)?.needsSearch).toBe(
      false,
    );
    expect(projectCoverage(q, [service], sources)?.complete([extra])).toEqual([
      service,
    ]);
  });
  it("preserves the first passage and promotes missing coverage before repeats", () => {
    const rows = [service, extra, project, model];
    const plan = projectCoverage("Alpha Lab with C# and .NET", rows, sources)!;
    expect(plan.needsSearch).toBe(false);
    expect(plan.complete([])).toEqual([service, model, extra, project]);
  });
  it("does not expand a job, comparison, unknown tool, partial spelling or empty selection", () => {
    for (const selected of [[job, service], [service, flight], []])
      expect(projectCoverage("C# and .NET", selected, sources)).toBeUndefined();
    for (const q of ["C and NET", "C++", "unknown tool", "Next"])
      expect(projectCoverage(q, [service], sources)).toBeUndefined();
  });
});

describe("named employment coverage", () => {
  function role(company: string, body: string) {
    const record = row("employment", body);
    return {
      ...record,
      metadata: {
        chunk: {
          body,
          attribution: {
            source_type: "cv",
            employment: { company, role: "Engineer" },
          },
        },
      },
    } as RetrievedEvidence;
  }
  const north = role("Orion Norte", "React frontend.");
  const older = role("Orion Norte", "Maintained Nimbus.");
  const cafe = role("Café Azul", "React and Next.js.");
  const other = role(
    "Orion",
    "React, Next.js and Nimbus. Supported Café Azul.",
  );

  it.each([
    "Che differenza c'è tra il lavoro in Orion Norte e quello in Café Azul?",
    "Compare o trabalho em Orion Norte com o trabalho em Cafe Azul.",
    "Confronta il lavoro in Orion Norte con quello in Café Azul.",
    "Compare his role at Orion Norte with his work at Café Azul.",
    "How did his work in ORION NORTE compare with Café Azul?",
    "Compare Café Azul and Orion Norte.",
  ])("covers both employers before repeated roles: %s", (q) => {
    const rows = [other, skills, north, older, project, cafe];
    expect(select(q, ...rows)).toEqual([north, cafe, older]);
    expect(select(q, cafe, other, older, north)).toEqual([cafe, older, north]);
    expect(select(q, other, summary, cafe)).toEqual([cafe]);
    expect(select(q, other, skills, project)).toEqual([]);
  });

  it.each([
    "Confronta l'esperienza con Next.js in Orion Norte e in Café Azul.",
    "Compare o trabalho em Orion Norte e em Café Azul com Next.js.",
    "Compare Next.js work at Orion Norte and Café Azul.",
  ])("requires the technology at each named employer: %s", (q) => {
    expect(select(q, other, skills, north, cafe, project)).toEqual([cafe]);
    expect(select(q, other, north, skills, project)).toEqual([]);
  });

  it.each([
    "Ha lavorato in Orion Norte con Nimbus?",
    "Trabalhou em Orion Norte usando Nimbus?",
    "Trabalhou em Orion Norte com o Nimbus?",
    "Did he work in Orion Norte with Nimbus?",
    "Did he work with Nimbus at Orion Norte?",
  ])("keeps the explicit uncatalogued tool requirement: %s", (q) => {
    expect(select(q, other, north, older)).toEqual([older]);
    expect(
      select(q, other, north, row("cv_section", "Orion Norte, Nimbus")),
    ).toEqual([]);
  });

  it("does not count a skill inside the employer's name as the requested technology", () => {
    const company = role("SQL Works", "Maintained Nimbus.");
    expect(select("Experience in SQL Works?", skills, company)).toEqual([
      company,
    ]);
    expect(select("Work in SQL Works with SQL?", skills, company)).toEqual([]);
    expect(select("Work in SQL Works with MissingTool?", company)).toEqual([]);
  });

  it("requires structured attribution and keeps punctuation significant", () => {
    const cpp = role("Orion Norte", "Developed in C++.");
    const cs = role("Orion Norte", "Developed in C#.");
    const mention = row(
      "employment",
      "Collaborated with Orion Norte using C#.",
    );
    expect(
      select("C# experience at Orion Norte?", mention, cpp, cs, flight),
    ).toEqual([cs]);
    expect(
      select("Experience in Orion Norte?", mention, other, project),
    ).toEqual([]);
  });

  it("keeps named project selection separate from an employer reference", () => {
    expect(
      select(
        "Compare Alpha Lab and Beta Studio with Orion Norte.",
        north,
        project,
        flight,
      ),
    ).toEqual([project, flight]);
  });
});

describe("experience evidence", () => {
  it.each([
    "Em que situação o Ruy ajudou outros desenvolvedores a crescer profissionalmente?",
    "Em quais situações orientou profissionais na carreira?",
    "In which job did he mentor developers?",
    "In quale situazione professionale ha guidato altri sviluppatori?",
  ])("does not turn a question word into a required skill: %s", (q) => {
    const mentor = row("employment", "Mentored junior developers.");
    expect(select(q, skills, mentor, job)).toEqual([mentor, skills, job]);
    expect(select(q, skills, project)).toEqual([]);
  });
  it.each([
    "Em que emprego trabalhou com Nimbus?",
    "In which job did he work with Nimbus?",
    "In quale lavoro ha lavorato con Nimbus?",
  ])("still enforces an uncatalogued professional subject: %s", (q) => {
    const direct = row("employment", "Used Nimbus.");
    expect(select(q, job, direct)).toEqual([direct]);
    expect(
      select(q, job, row("project_technical", "Nimbus", "Alpha Lab")),
    ).toEqual([]);
  });
  it.each([
    ["Qual a experiencia com Next.js?", 4],
    ["Qual é a experiência profissional com Next.js?", 6],
    ["Che esperienza professionale ha con Next.js?", 8],
    ["What professional experience does he have with Next.js?", 8],
  ] as const)("%s protects matching work at rank %i", (question, rank) => {
    const rows = [
      skills,
      project,
      summary,
      unrelated,
      extra,
      flight,
      row("employment", "SQL"),
    ];
    rows.splice(rank - 1, 0, job);
    const input = rows.map((r, i) => ({ ...r, rank: i + 1 }));
    const selected = select(question, ...input);
    expect(selected[0]).toBe(input[rank - 1]);
    expect(selected.slice(0, 4).map((r) => r.metadata.chunk.body)).toEqual(
      [job, skills, project, summary].map((r) => r.metadata.chunk.body),
    );
    expect(selected.slice(0, 3)).toContain(input[rank - 1]);
    expect(input[0].rank).toBe(1);
  });

  it.each([
    "Experiência com React?",
    "Esperienza con react?",
    "Experience with React?",
  ])("keeps employment ties in semantic order: %s", (q) => {
    expect(select(q, skills, unrelated, project, job)).toEqual([
      unrelated,
      job,
      skills,
      project,
    ]);
  });

  it.each([
    "Experiência com C#/.NET?",
    "Che esperienza ha con C# e .NET?",
    "Experience with C# and .NET?",
  ])("uses project-only support: %s", (q) => {
    expect(select(q, skills, unrelated, flight)).toEqual([flight]);
    expect(select(q, flight)).toEqual([flight]);
  });
  it.each([
    "Experiência profissional com C#?",
    "Esperienza lavorativa con .NET?",
    "Where has he worked with C#?",
    "What professional experience does Beta Studio establish with C#?",
    "Qual a experiência profissional no Beta Studio?",
    "Quale esperienza professionale documenta Beta Studio?",
  ])("requires actual employment: %s", (q) => {
    expect(select(q, skills, unrelated, flight)).toEqual([]);
  });
  it.each([
    ["C++", "C, C#"],
    ["C#", "C++"],
    [".NET", "internet net"],
    ["Next.js", "Next JS"],
    ["SQL", "NoSQL"],
  ])("respects boundaries for %s", (tech, other) => {
    const hit = row("employment", "Implemented with " + tech + ".");
    expect(
      select("Experience with " + tech + "?", row("employment", other), hit),
    ).toEqual([hit]);
  });
  it("finds a technology documented only in a work record", () => {
    const direct = row("employment", "Delivered with UnlistedTool.");
    expect(select("Esperienza con unlistedtool?", unrelated, direct)).toEqual([
      direct,
    ]);
  });
  it("does not promote unrelated evidence when the subject is missing", () => {
    expect(select("Experiencia com Next.js?", unrelated, flight)).toEqual([]);
    expect(select("Experience with UnlistedTool?", unrelated, flight)).toEqual(
      [],
    );
    expect(select("Experience with C++?", skills, unrelated, flight)).toEqual(
      [],
    );
  });
});

describe("project coverage", () => {
  it.each([
    "Qual a experiência no Alpha Lab?",
    "Come funziona Alpha Lab?",
    "How does Alpha Lab work?",
    "Experience in alpha-lab?",
  ])("keeps named project evidence: %s", (q) => {
    expect(select(q, skills, unrelated, flight, project, extra)).toEqual([
      project,
      extra,
    ]);
  });
  it.each([
    "Compare Alpha Lab e Beta Studio",
    "Confronta Beta Studio e Alpha Lab",
    "How do Alpha Lab and Beta Studio compare?",
    "Compare os projetos.",
    "Confronta i progetti.",
    "Compare the projects.",
  ])("covers each project before repeats: %s", (q) => {
    const third = row("project_technical", "Storage", "Alpha Lab");
    expect(select(q, skills, extra, project, third, job, flight)).toEqual([
      extra,
      flight,
      project,
      third,
    ]);
  });
  it("prefers the requested subject within a named project", () => {
    expect(select("Next.js in Alpha Lab?", extra, job, project)).toEqual([
      project,
      extra,
    ]);
  });
  it("keeps only available coverage when another approved project is missing", () => {
    expect(select("Compare Beta Studio and Cafe Vert", extra, flight)).toEqual([
      flight,
    ]);
    expect(select("Como funciona Cafe Vert?", skills, project)).toEqual([]);
  });
  it("keeps the original order for a general question", () => {
    const rows = [extra, skills, flight, job];
    expect(select("What is Next.js?", ...rows)).toEqual(rows);
    expect(select("How does indexing work?", ...rows)).toEqual(rows);
  });
});

describe("separate implementation and employment questions", () => {
  it.each([
    "What did Ruy actually build with C# and .NET, and was it part of a paid job?",
    "O que ele desenvolveu com C# e .NET e isso foi trabalho remunerado?",
    "Che cosa ha realizzato con C# e .NET ed era un lavoro retribuito?",
    "What did he build with C#? Was it professional work?",
  ])(
    "retains supported project facts without promoting them to employment: %s",
    (q) => {
      expect(select(q, unrelated, skills, flight, project)).toEqual([flight]);
      expect(select(q, unrelated, skills, project)).toEqual([]);
      const pro = row("employment", "Wrote C#.");
      expect(select(q, flight, pro)).toEqual([pro, flight]);
    },
  );
  it.each([
    "What did Ruy build with C# and .NET in a paid job?",
    "O que Ruy construiu com C# e .NET em um emprego remunerado?",
    "Che cosa ha realizzato Ruy con C# e .NET in un lavoro retribuito?",
    "Did he use C# for paid work?",
    "Em qual emprego desenvolveu com C#?",
    "Ha sviluppato con C# in un lavoro retribuito?",
  ])("keeps the professional gate: %s", (q) => {
    expect(select(q, flight, unrelated, skills)).toEqual([]);
  });
  it("does not fill an employer's missing implementation from unrelated sources", () => {
    const study = {
      ...project,
      source_type: "course",
      evidence_kind: "syllabus",
    } as RetrievedEvidence;
    expect(
      select("Which API did he use at Orion Norte?", study, project, unrelated),
    ).toEqual([]);
  });
});
