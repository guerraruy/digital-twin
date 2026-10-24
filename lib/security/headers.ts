/** CSP remains the existing per-page hash policy, including the theme script.
 * No broad inline/script exception is added. TLS termination belongs to hosting. */
export function securityHeaders(production: boolean) {
  return [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
        ...(production
          ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
          : []),
      ],
    },
  ];
}
