import Icon from "../Icon";
import { residenceLabel } from "../../i18n/presentation-location";
import type { Locale } from "../../i18n/routing";
import type { CvMeta } from "../../lib/cv/schema";

export default function Contacts({
  meta,
  label,
  newTabLabel,
  showUrls = false,
  showLocation = true,
  emailLabel,
  locale,
}: {
  meta: CvMeta;
  label: string;
  newTabLabel: string;
  showUrls?: boolean;
  showLocation?: boolean;
  emailLabel?: string;
  locale?: Locale;
}) {
  return (
    <address aria-label={label} className="contacts not-italic">
      {showLocation && meta.location ? (
        <span>
          {locale && <Icon name="pin" />}
          {locale ? residenceLabel(meta.location, locale) : meta.location}
        </span>
      ) : null}
      {meta.email ? (
        <a href={`mailto:${meta.email}`}>
          {emailLabel ? (
            <>
              <span className="contact-email-full">{meta.email}</span>
              <span className="contact-email-short">{emailLabel}</span>
            </>
          ) : (
            meta.email
          )}
        </a>
      ) : null}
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
