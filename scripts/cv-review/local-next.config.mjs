import createNextIntlPlugin from "next-intl/plugin";

export default createNextIntlPlugin("./i18n/request.ts")({
  agentRules: false,
  devIndicators: false,
  poweredByHeader: false,
  skipProxyUrlNormalize: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
});
