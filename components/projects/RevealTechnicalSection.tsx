"use client";

import { useEffect } from "react";

export default function RevealTechnicalSection() {
  useEffect(() => {
    function reveal() {
      const id = location.hash.slice(1);
      const target = document.getElementById(id);
      if (
        target instanceof HTMLDetailsElement &&
        target.dataset.projectTechnical !== undefined &&
        !target.open
      ) {
        target.open = true;
        target.scrollIntoView();
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return null;
}
