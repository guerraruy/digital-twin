"use client";

import { useState } from "react";
import type { Locale } from "../../i18n/routing";
import Icon from "../Icon";
import type { ChatLabels } from "./ChatPanel";
import styles from "./TwinNetwork.module.css";

const knowledge = [
  {
    id: "cv",
    label: "networkCv",
    path: "/cv",
    icon: "document",
  },
  {
    id: "skills",
    label: "networkSkills",
    path: "#skills",
    icon: "code",
  },
  {
    id: "courses",
    label: "networkCourses",
    path: "/courses",
    icon: "cap",
  },
] as const;
const intelligence = [
  {
    id: "retrieval",
    label: "networkRetrieval",
    detail: "networkRetrievalDetail",
    icon: "search",
  },
  { id: "llm", label: "networkLlm", detail: "networkLlmDetail", icon: "spark" },
  {
    id: "sources",
    label: "networkSources",
    detail: "networkSourcesDetail",
    icon: "layers",
  },
] as const;

type IntelligenceNode = (typeof intelligence)[number];
const projects = {
  id: "projects",
  label: "projects",
  path: "#projects",
  icon: "layers",
} as const;
const baseWidePaths = [
  "M160 40h10c31 0 28 65 61 77",
  "M160 120h71",
  "M160 200h10c31 0 28-65 61-77",
  "M309 117c33-12 30-77 61-77h10",
  "M309 120h71",
  "M309 123c33 12 30 77 61 77h10",
];
const baseNarrowPaths = [
  "M104 35h5c13 0 6 54 19 67",
  "M104 105h24",
  "M104 175h5c13 0 6-54 19-67",
  "M192 102c13-13 6-67 19-67h5",
  "M192 105h24",
  "M192 108c13 13 6 67 19 67h5",
];

const groups = [
  { label: "networkKnowledge", nodes: knowledge, style: "knowledge" },
  { label: "networkIntelligence", nodes: intelligence, style: "intelligence" },
] as const;

const widePaths = [
  "M160 30h10c31 0 28 75 61 87",
  "M160 90h10c31 0 28 23 61 29",
  "M160 150h10c31 0 28-23 61-29",
  "M160 210h10c31 0 28-75 61-87",
  "M309 117c33-12 30-77 61-77h10",
  "M309 120h71",
  "M309 123c33 12 30 77 61 77h10",
];
const narrowPaths = [
  "M104 26.25h5c13 0 6 62.75 19 75.75",
  "M104 78.75h5c13 0 6 18 19 25",
  "M104 131.25h5c13 0 6-18 19-25",
  "M104 183.75h5c13 0 6-62.75 19-75.75",
  "M192 102c13-13 6-67 19-67h5",
  "M192 105h24",
  "M192 108c13 13 6 67 19 67h5",
];

export default function TwinNetwork({
  labels,
  locale,
  projectsLabel,
}: {
  labels: ChatLabels;
  locale: Locale;
  projectsLabel?: string;
}) {
  const [selected, setSelected] = useState<IntelligenceNode | null>(null);
  return (
    <div className={styles.network}>
      <div className={styles.diagram}>
        <div className={styles.groups} aria-hidden="true">
          <span>{labels.networkKnowledge}</span>
          <span>{labels.networkIntelligence}</span>
        </div>
        <div className={styles.canvas} data-projects={!!projectsLabel}>
          <div className={styles.traces} aria-hidden="true">
            <svg
              width="540"
              height="240"
              viewBox="0 0 540 240"
              preserveAspectRatio="none"
              fill="none"
            >
              {(projectsLabel ? widePaths : baseWidePaths).map((path) => (
                <path key={path} d={path} />
              ))}
            </svg>
            <svg
              width="320"
              height="210"
              viewBox="0 0 320 210"
              preserveAspectRatio="none"
              fill="none"
            >
              {(projectsLabel ? narrowPaths : baseNarrowPaths).map((path) => (
                <path key={path} d={path} />
              ))}
            </svg>
          </div>
          <div className={styles.core} aria-hidden="true">
            <div className={styles.identity}>RG</div>
            <span>{labels.assistantTitle}</span>
          </div>
          {groups.map((group) => (
            <ul
              className={styles[group.style]}
              aria-label={labels[group.label]}
              key={group.style}
            >
              {(group.style === "knowledge" && projectsLabel
                ? [...group.nodes, projects]
                : group.nodes
              ).map((node) => (
                <li key={node.id}>
                  {"path" in node ? (
                    <a
                      href={
                        node.path.startsWith("#")
                          ? node.path
                          : `/${locale}${node.path}`
                      }
                      data-node={node.id}
                    >
                      <Icon name={node.icon} />
                      <span className={styles.label}>
                        {node.label === "projects"
                          ? projectsLabel
                          : labels[node.label]}
                      </span>
                      <span className={styles.indicator}>
                        <Icon name="arrow" />
                      </span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      data-node={node.id}
                      aria-pressed={selected?.id === node.id}
                      aria-controls="twin-network-info"
                      onClick={() => setSelected(node)}
                    >
                      <Icon name={node.icon} />
                      <span className={styles.label}>{labels[node.label]}</span>
                      <span className={styles.indicator}>
                        <Icon name="info" />
                      </span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <div className={styles.info} id="twin-network-info">
        <div aria-live="polite" aria-atomic="true">
          <div key={selected?.id ?? "intro"} className={styles.explanation}>
            <p className={styles.infoTitle}>
              {labels[selected?.label ?? "networkIntroTitle"]}
            </p>
            <p>
              {labels[selected?.detail ?? "networkDescription"]}{" "}
              {projectsLabel && !selected ? ` · ${projectsLabel}` : ""}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
