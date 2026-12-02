"use client";

import Icon from "./Icon";
import { useEffect, useRef, useState, type ReactNode } from "react";

export default function HeaderDisclosure({
  label,
  trigger,
  children,
  indicator = false,
}: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  indicator?: boolean;
}) {
  const summary = useRef<HTMLElement>(null);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      const current = disclosure.current;
      if (
        current &&
        event.target instanceof Node &&
        !current.contains(event.target)
      )
        current.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  return (
    <details
      className="header-disclosure"
      name="header-disclosure"
      ref={disclosure}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.preventDefault();
        event.currentTarget.open = false;
        summary.current?.focus({ preventScroll: true });
      }}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("a") &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.currentTarget.open = false;
          summary.current?.focus({ preventScroll: true });
        }
      }}
    >
      <summary ref={summary} aria-label={label} title={label}>
        {trigger}
        {indicator && (
          <span className="disclosure-indicator">
            <Icon name="chevron" />
          </span>
        )}
      </summary>
      <div className="header-disclosure-panel">{children}</div>
    </details>
  );
}
