import { describe, it, expect } from "vitest";
import { finalizeHtml, sha256, transitionStyle } from "../../scripts/lib/csp";
const document = (head = "", body = "") =>
  `<!DOCTYPE html><html lang="en-US"><head>${head}</head><body>${body}<script>self.__next_f=[]</script></body></html>`;

describe("bounded production CSP finalization", () => {
  it("hashes exact script/style bytes, preserves the document except for the early policy, and is idempotent", () => {
    const input = document(
      '<link rel="stylesheet" href="/_next/static/a.css"><style>p { color: red; }</style>',
      '<p>Published content</p><script>const exact = "é & < >";</script>',
    );
    const { html, policy } = finalizeHtml(input);
    expect(
      html.replace(
        /<meta http-equiv="Content-Security-Policy" content="[^"]*">/,
        "",
      ),
    ).toBe(input);
    expect(html.indexOf('http-equiv="Content-Security-Policy"')).toBeLessThan(
      html.indexOf("<link"),
    );
    expect(policy).toContain(sha256('const exact = "é & < >";'));
    expect(policy).toContain(sha256("p { color: red; }"));
    expect(policy).toContain(sha256(transitionStyle));
    expect(policy).not.toContain("unsafe-inline");
    expect(policy).not.toContain("unsafe-eval");
    expect(finalizeHtml(html).html).toBe(html);
    expect(finalizeHtml(html, true).html).toBe(html);
  });
  it("narrowly hashes DOM-decoded styles on framework error pages", () => {
    const { policy } = finalizeHtml(
      document(
        "",
        '<p style="font-family:&quot;Segoe UI&quot;;color:red">Error</p>',
      ),
    );
    expect(policy).toContain(
      `style-src-attr 'unsafe-hashes' ${sha256('font-family:"Segoe UI";color:red')}`,
    );
  });
  it.each([
    document().replace(
      "<head>",
      '<head><meta http-equiv="Content-Security-Policy" content="default-src *">',
    ),
    document('<script src="https://unapproved.example/script.js"></script>'),
    document("", '<p onclick="bad()">text</p>'),
    document("", '<iframe srcdoc="bad"></iframe>'),
    document("", "<custom-embedding>unsupported</custom-embedding>"),
    document("", "<svg><script>bad()</script></svg>"),
    document().replace("</body>", ""),
    document().replace("<head>", "<head><script>unterminated"),
    document().replace("<head>", "<script>before()</script><head>"),
    document().replace("<head>", '<head><meta name="a" name="b">'),
  ])("rejects unsupported or unsafe output", (input) => {
    expect(() => finalizeHtml(input)).toThrow(/CSP finalization/);
  });
  it("detects missing, duplicate and stale policies instead of repairing them silently", () => {
    expect(() => finalizeHtml(document(), true)).toThrow("missing policy");
    const html = finalizeHtml(document()).html;
    const meta = html.match(/<meta[^>]+>/)![0];
    expect(() => finalizeHtml(html.replace(meta, meta + meta))).toThrow(
      "duplicate",
    );
    expect(() =>
      finalizeHtml(html.replace("self.__next_f=[]", "self.__next_f=[1]")),
    ).toThrow("incomplete");
    expect(() => finalizeHtml(html.replace(/sha256-/, "sha384-"))).toThrow(
      "incomplete",
    );
  });
  it("keeps script raw text unparsed and allows only local framework script assets", () => {
    const raw =
      'const text = "<meta http-equiv=\\"Content-Security-Policy\\">";';
    expect(
      finalizeHtml(
        document(
          `<script src="/_next/static/chunks/app.js" async=""></script>`,
          `<script>${raw}</script>`,
        ),
      ).policy,
    ).toContain(sha256(raw));
  });
});
