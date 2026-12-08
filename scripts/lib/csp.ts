import { createHash } from "node:crypto";
import { profilePhotoUrl } from "../../lib/cv/profile-photo.ts";

// Exact runtime style emitted by the pinned next-themes@0.4.6 package.
export const transitionStyle =
  "*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}";

export function sha256(text: string) {
  return `'sha256-${createHash("sha256").update(text, "utf8").digest("base64")}'`;
}

function fail(message: string): never {
  throw new Error(`CSP finalization: ${message}`);
}

function decodeAttribute(value: string) {
  // Next escapes attributes with this small HTML entity set. Reject unknown
  // entities rather than hashing different bytes from the browser's DOM value.
  return value.replace(/&([^;\s]+);/g, (_, entity: string) => {
    const known: Record<string, string> = {
      quot: '"',
      amp: "&",
      lt: "<",
      gt: ">",
      apos: "'",
      "#x27": "'",
      "#39": "'",
    };
    return known[entity] ?? fail("unsupported attribute entity");
  });
}

const supportedTags = new Set(
  "a address article aside blockquote body br button code dd details dialog div dl dt em fieldset figure footer form h1 h2 h3 h4 h5 h6 head header hr html img input label li link main meta nav ol option p path pre progress script section select small span strong style summary svg table tbody td textarea th thead time title tr ul".split(
    " ",
  ),
);

type Tag = { name: string; end: number; attributes: Map<string, string> };
function openingTag(html: string, start: number): Tag {
  const match = /^<([a-z][a-z0-9-]*)\b/i.exec(html.slice(start));
  if (!match) fail("unsupported opening tag");
  const attributes = new Map<string, string>();
  let i = start + match[0].length;
  while (i < html.length) {
    const spacing = /^\s*/.exec(html.slice(i))![0].length;
    i += spacing;
    const close = /^(?:\/?>)/.exec(html.slice(i));
    if (close)
      return {
        name: match[1].toLowerCase(),
        end: i + close[0].length,
        attributes,
      };
    if (!spacing) fail("malformed tag attributes");
    const attribute =
      /^([a-z_:][a-z0-9_:.-]*)(?:=(?:"([^"]*)"|'([^']*)'))?/i.exec(
        html.slice(i),
      );
    if (!attribute) fail("unsupported attribute structure");
    const name = attribute[1].toLowerCase();
    if (attributes.has(name)) fail("duplicate HTML attribute");
    if (name.startsWith("on")) fail("inline event handler is unsupported");
    attributes.set(name, decodeAttribute(attribute[2] ?? attribute[3] ?? ""));
    i += attribute[0].length;
  }
  return fail("unterminated tag");
}

/** A deliberately bounded scanner, not a general HTML reserializer. It keeps
 * original bytes, including script/style raw text, intact. New raw-text or
 * embedded document structures must be reviewed instead of silently accepted. */
export function finalizeHtml(input: string, verifyOnly = false) {
  if (!input.startsWith("<!DOCTYPE html><html") || !input.endsWith("</html>"))
    fail("expected complete Next.js HTML document");
  const htmlTag = openingTag(input, "<!DOCTYPE html>".length);
  if (
    input.slice(htmlTag.end, htmlTag.end + 6) !== "<head>" ||
    input.match(/<\/head>/g)?.length !== 1 ||
    input.match(/<\/body>/g)?.length !== 1
  )
    fail("unsupported document shell");
  const scripts: string[] = [],
    styles: string[] = [transitionStyle],
    attributes: string[] = [];
  const policies: { start: number; end: number; value: string }[] = [];
  let headEnd = -1,
    headCount = 0,
    headClosed = false,
    bodyCount = 0;
  let inSvg = false;
  let i = "<!DOCTYPE html>".length;
  while (i < input.length) {
    const start = input.indexOf("<", i);
    if (start < 0) break;
    if (input.startsWith("<!--", start)) {
      const end = input.indexOf("-->", start + 4);
      if (end < 0) fail("unterminated comment");
      i = end + 3;
      continue;
    }
    if (input.startsWith("</", start)) {
      const close = /^<\/([a-z][a-z0-9-]*)>/i.exec(input.slice(start));
      if (!close) fail("unsupported closing tag");
      if (close[1].toLowerCase() === "head") headClosed = true;
      if (close[1].toLowerCase() === "svg") inSvg = false;
      i = start + close[0].length;
      continue;
    }
    const tag = openingTag(input, start);
    i = tag.end;
    if (!supportedTags.has(tag.name)) fail(`unsupported ${tag.name} element`);
    // Site icons and Next's generated error icon use inert svg/path pairs. No foreign
    // content, URLs or executable raw text is accepted inside this SVG subset.
    if (tag.name === "svg") {
      if (inSvg) fail("nested SVG");
      inSvg = true;
      if (
        [...tag.attributes.keys()].some(
          (k) =>
            ![
              "width",
              "height",
              "viewbox",
              "fill",
              "style",
              "preserveaspectratio",
            ].includes(k),
        ) ||
        (tag.attributes.has("preserveaspectratio") &&
          tag.attributes.get("preserveaspectratio") !== "none")
      )
        fail("unsupported SVG attribute");
    } else if (
      inSvg &&
      (tag.name !== "path" ||
        [...tag.attributes.keys()].some((k) => !["d", "fill"].includes(k)))
    )
      fail("unsupported SVG content");
    if (
      [
        "iframe",
        "object",
        "embed",
        "base",
        "template",
        "xmp",
        "plaintext",
        "noscript",
        "math",
      ].includes(tag.name)
    )
      fail(`unsupported ${tag.name} structure`);
    if (
      tag.name === "img" &&
      (tag.attributes.has("srcset") ||
        (tag.attributes.get("src") !== profilePhotoUrl &&
          !/^\/project-media\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.(?:png|jpg|webp)$/.test(
            tag.attributes.get("src") ?? "",
          )))
    )
      fail("unsupported image destination");
    if (tag.name === "head") {
      if (++headCount !== 1 || headClosed || bodyCount)
        fail("invalid head structure");
      headEnd = tag.end;
    }
    if (tag.name === "body" && (++bodyCount !== 1 || !headClosed))
      fail("invalid body structure");
    if (tag.attributes.has("nonce")) fail("unexpected nonce");
    if (tag.attributes.has("style"))
      attributes.push(tag.attributes.get("style")!);
    if (
      tag.name === "meta" &&
      tag.attributes.get("http-equiv")?.toLowerCase() ===
        "content-security-policy"
    ) {
      if (headClosed || headEnd < 0 || tag.attributes.size !== 2)
        fail("invalid CSP meta element");
      policies.push({
        start,
        end: tag.end,
        value: tag.attributes.get("content") ?? "",
      });
    }
    if (["script", "style", "title", "textarea"].includes(tag.name)) {
      const endTag = new RegExp(`</${tag.name}>`, "ig");
      endTag.lastIndex = tag.end;
      const end = endTag.exec(input);
      if (!end) fail(`missing ${tag.name} closing tag`);
      const text = input.slice(tag.end, end.index);
      if (tag.name === "script") {
        const src = tag.attributes.get("src");
        if (src !== undefined) {
          if (
            !/^\/_next\/static\/[a-zA-Z0-9_./~-]+\.js$/.test(src) ||
            src.includes("..") ||
            text
          )
            fail("unsupported external script");
        } else scripts.push(text);
      }
      if (tag.name === "style") styles.push(text);
      i = endTag.lastIndex;
    }
  }
  if (headCount !== 1 || !headClosed || bodyCount !== 1 || scripts.length === 0)
    fail("missing document structure or hydration scripts");
  if (policies.length > 1) fail("duplicate policies");
  const hashes = (values: string[]) =>
    [...new Set(values.map(sha256))].sort().join(" ");
  const policy = [
    "default-src 'self'",
    `script-src 'self' ${hashes(scripts)}`,
    "script-src-attr 'none'",
    `style-src 'self' ${hashes(styles)}`,
    attributes.length
      ? `style-src-attr 'unsafe-hashes' ${hashes(attributes)}`
      : "style-src-attr 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  if (policies.length) {
    const current = policies[0];
    if (
      current.start !== headEnd ||
      current.value !== policy ||
      input.slice(current.start, current.end) !== meta
    )
      fail("malformed, misplaced, stale or incomplete policy");
    return { html: input, policy };
  }
  if (verifyOnly) fail("missing policy");
  return {
    html: input.slice(0, headEnd) + meta + input.slice(headEnd),
    policy,
  };
}
