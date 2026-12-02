import Icon from "../Icon";

export default function PdfDownload({
  download,
  label,
  primary = false,
}: {
  download: { url: string; filename: string };
  label: string;
  primary?: boolean;
}) {
  return (
    <a
      className={primary ? "button-primary" : "button-secondary"}
      href={download.url}
      download={download.filename}
      type="application/pdf"
    >
      <Icon name="download" />
      {label}
    </a>
  );
}
