import { formatPrintContactUrl } from "../../lib/cv/print-template";
import type { CvMeta } from "../../lib/cv/schema";
import styles from "../../styles/CvPrint.module.css";

export default function PrintContacts({
  meta,
  label,
  newTabLabel,
}: {
  meta: CvMeta;
  label: string;
  newTabLabel: string;
}) {
  return (
    <address
      aria-label={label}
      className={`${styles.printContacts} not-italic`}
    >
      {(meta.location || meta.email) && (
        <div className={styles.contactRow}>
          {meta.location && <span>{meta.location}</span>}
          {meta.email && <a href={`mailto:${meta.email}`}>{meta.email}</a>}
        </div>
      )}
      {meta.links.length > 0 && (
        <div className={styles.contactRow}>
          {meta.links.map(({ label, url }) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              <strong>{label}:</strong> {formatPrintContactUrl(url)}
              <span className="sr-only"> ({newTabLabel})</span>
            </a>
          ))}
        </div>
      )}
    </address>
  );
}
