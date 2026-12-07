import type { Locale } from "../../i18n/routing";

const labels = {
  "en-US": {
    projects: "Projects",
    selected: "Selected Projects",
    open: "View project",
    demo: "Live Demo",
    source: "Source Code",
    enlarge: "Enlarge screenshot",
    close: "Close screenshot",
    stack: "Technology stack",
    architecture: "Architecture",
    technical: "Technical details",
    implemented: "Verified implementation",
    documented: "Documented rationale",
    inferred: "Inferred explanation",
    planned: "Planned",
  },
  "it-IT": {
    projects: "Progetti",
    selected: "Progetti selezionati",
    open: "Vedi progetto",
    demo: "Demo online",
    source: "Codice sorgente",
    enlarge: "Ingrandisci lo screenshot",
    close: "Chiudi lo screenshot",
    stack: "Tecnologie",
    architecture: "Architettura",
    technical: "Dettagli tecnici",
    implemented: "Implementazione verificata",
    documented: "Motivazione documentata",
    inferred: "Spiegazione dedotta",
    planned: "Pianificato",
  },
  "pt-BR": {
    projects: "Projetos",
    selected: "Projetos selecionados",
    open: "Ver projeto",
    demo: "Demo online",
    source: "Código-fonte",
    enlarge: "Ampliar captura de tela",
    close: "Fechar captura de tela",
    stack: "Tecnologias",
    architecture: "Arquitetura",
    technical: "Detalhes técnicos",
    implemented: "Implementação verificada",
    documented: "Justificativa documentada",
    inferred: "Explicação inferida",
    planned: "Planejado",
  },
};

export function projectLabels(locale: Locale) {
  return labels[locale];
}
