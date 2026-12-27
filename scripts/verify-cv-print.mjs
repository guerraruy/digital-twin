// Production HTTP checks; no browser, generation, credentials or paid services.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fromMarkdown } from "mdast-util-from-markdown";
import {
  formatPrintContactUrl,
  printProjectUrl,
  cvPrintTemplateVersion,
} from "../lib/cv/print-template.ts";

const origin = process.env.PRINT_TEST_ORIGIN ?? "http://127.0.0.1:3111";
if (!["localhost", "127.0.0.1"].includes(new URL(origin).hostname))
  throw Error("Use an authorized loopback production server");
const normalize = (value) => value.replace(/\s+/g, " ").trim();
const visible = (html) =>
  normalize(
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">"),
  );
let cases = 0;
for (const locale of ["en-US", "it-IT", "pt-BR"]) {
  const { content: cv } = JSON.parse(
    await readFile(`content/generated/cv.${locale}.json`, "utf8"),
  );
  const messages = JSON.parse(
    await readFile(`messages/${locale}.json`, "utf8"),
  );
  const url = `${origin}/${locale}/cv/print`;
  const response = await fetch(url);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes(`<html lang="${locale}"`));
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.ok(
    html.includes(`<title>${cv.meta.name} — ${messages.Portfolio.cv}</title>`),
  );
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
  assert.ok(main);
  assert.ok(
    main.includes(
      `data-print-template-version="${cvPrintTemplateVersion(cv)}"`,
    ),
  );
  assert.ok(!main.includes("cv-sidebar"));
  assert.ok(
    !/tel:|sourceHash|translationHash|reviewer|needs-review|privateContact/.test(
      main,
    ),
  );
  for (const section of cv.sections) {
    assert.ok(main.includes(`id="${section.id}"`));
    assert.ok(visible(main).includes(section.title));
    const visit = (node) => {
      if (node.type === "text" && node.value)
        assert.ok(
          visible(main).includes(normalize(node.value)),
          `Missing approved text in ${locale}/${section.id}`,
        );
      node.children?.forEach(visit);
    };
    visit(fromMarkdown(section.markdown));
  }
  assert.equal(cv.experiences.length, 4);
  assert.equal(cv.skills.length, 6);
  for (const job of cv.experiences) {
    assert.ok(visible(main).includes(job.company));
    assert.ok(visible(main).includes(job.role));
    for (const month of [job.start, job.end]) {
      assert.ok(main.includes(`dateTime="${month}"`));
      const date = new Intl.DateTimeFormat(locale, {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${month}-01T00:00:00Z`));
      assert.ok(visible(main).includes(normalize(date)));
    }
  }
  const allowed = [
    `mailto:${cv.meta.email}`,
    ...cv.meta.links.map((link) => link.url),
    ...cv.projects
      .map(({ id }) => printProjectUrl(cv.meta.siteUrl, locale, id))
      .filter(Boolean),
    ...(cv.meta.selectedCourses ?? []).map((c) => c.certificateUrl),
  ];
  const actual = [...main.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(actual, allowed);
  for (const link of cv.meta.links)
    assert.ok(
      visible(main).includes(
        `${link.label}: ${formatPrintContactUrl(link.url)}`,
      ),
    );
  cases++;
  for (const cookie of [
    "NEXT_LOCALE=it-IT; theme=dark",
    "NEXT_LOCALE=pt-BR; theme=light",
    "NEXT_LOCALE=invalid; digital-twin-theme=system",
  ]) {
    const variant = await fetch(url, {
      headers: { cookie, "accept-language": "fr-FR" },
    });
    assert.equal(variant.status, 200);
    assert.equal(
      await variant.text(),
      html,
      "Preferences must not change explicit-locale HTML",
    );
    cases++;
  }
  const normal = await fetch(`${origin}/${locale}/cv`);
  assert.equal(normal.status, 200);
  const normalHtml = await normal.text();
  assert.ok(normalHtml.includes('class="cv-sidebar"'));
  assert.ok(!normalHtml.includes("data-print-template-version="));
  assert.ok(!normalHtml.includes('name="robots" content="noindex'));
  cases++;
  const cssPaths = [
    ...html.matchAll(/<link[^>]+href="([^"]+\.css(?:\?[^"]*)?)"/g),
  ].map((match) => match[1]);
  const css = (
    await Promise.all(
      cssPaths.map(async (path) => {
        const asset = await fetch(origin + path);
        assert.equal(asset.status, 200);
        return asset.text();
      }),
    )
  ).join("\n");
  assert.match(css, /@page\s*\{[^}]*size:\s*A4[^}]*margin:\s*15mm/);
  assert.match(css, /:has\([^)]*printView/);
  assert.match(css, /--print-heading:\s*#1f4e79/i);
  assert.match(css, /--print-background:\s*#(?:fff|ffffff)[;}]/);
  cases++;
}
for (const path of ["/fr-FR/cv/print", "/en-US/cv/print/debug"]) {
  assert.equal((await fetch(origin + path)).status, 404);
  cases++;
}
const redirect = await fetch(origin + "/cv/print", {
  redirect: "manual",
  headers: { cookie: "NEXT_LOCALE=pt-BR" },
});
assert.equal(redirect.status, 307);
assert.match(redirect.headers.get("location"), /\/pt-BR\/cv\/print$/);
assert.match(redirect.headers.get("cache-control"), /private, no-store/);
cases++;
console.log(
  `CV print production: ${cases} checks pass across three locales; full approved text, dates, contacts, noindex, cookie independence, A4 CSS and normal CV preservation`,
);
