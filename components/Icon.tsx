const paths = {
  info: <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-8h.01" />,
  document: <path d="M6 3h7l5 5v13H6V3Zm7 0v5h5m-9 5h6m-6 4h6" />,
  search: <path d="M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.6 4.4L20 20" />,
  zoomIn: (
    <path d="M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.6 4.4L20 20M7 10h6m-3-3v6" />
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  certificate: <path d="M5 4h14v11H5V4Zm3 4h8m-8 3h6m-3 4v5l2-1 2 1v-5" />,

  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  check: <path d="m5 12 4 4L19 6" />,
  globe: (
    <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18m-9-9c2.4 2.5 3.8 5.5 3.8 9s-1.4 6.5-3.8 9c-2.4-2.5-3.8-5.5-3.8-9S9.6 5.5 12 3Z" />
  ),

  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />,
  pin: (
    <>
      <path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z" />
      <path d="M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" />
    </>
  ),
  sun: (
    <>
      <path d="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
  moon: <path d="M20 15.2A8.8 8.8 0 0 1 8.8 4 8.8 8.8 0 1 0 20 15.2Z" />,
  system: (
    <>
      <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
      <path d="M8 21h8m-4-4v4" />
    </>
  ),
  spark: (
    <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z" />
  ),
  code: <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18" />,
  layers: <path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5" />,
  cap: <path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v6c3 3 9 3 12 0v-6m4-2v7" />,
  send: <path d="m4 11 16-7-7 16-2.5-6.5L4 11Zm6.5 2.5L20 4" />,
};

export default function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <span className="ui-icon" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        {paths[name]}
      </svg>
    </span>
  );
}
