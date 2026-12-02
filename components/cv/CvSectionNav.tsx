"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function activeSection() {
  const section = document
    .getElementById(location.hash.slice(1))
    ?.closest(".cv-body > section");
  return section?.id ?? "summary";
}

export default function CvSectionNav({
  label,
  sections,
}: {
  label: string;
  sections: { id: string; title: string }[];
}) {
  const current = useSyncExternalStore(
    subscribe,
    activeSection,
    () => "summary",
  );
  return (
    <nav aria-label={label}>
      <p className="eyebrow">{label}</p>
      <ul>
        {sections.map(({ id, title }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={current === id ? "location" : undefined}
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
