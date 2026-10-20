import type { CvMeta } from "../../lib/cv/schema";

export default function Contacts({
  meta,
  label,
  newTabLabel,
  showUrls = false,
}: {
  meta: CvMeta;
  label: string;
  newTabLabel: string;
  showUrls?: boolean;
}) {
  return (
    <address aria-label={label} className="contacts not-italic">
      {meta.location ? <span>{meta.location}</span> : null}
      {meta.email ? <a href={`mailto:${meta.email}`}>{meta.email}</a> : null}
      {meta.links.map((link) => (
        <a
          key={link.url}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {link.label}
          {showUrls ? `: ${link.url}` : ""}
          <span className="sr-only"> ({newTabLabel})</span>
          {!showUrls && <span aria-hidden="true"> ↗</span>}
        </a>
      ))}
    </address>
  );
}
