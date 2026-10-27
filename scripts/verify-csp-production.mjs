import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import process from "node:process";
import { finalizeHtml } from "./lib/csp.ts";

const origin = process.env.THEME_TEST_ORIGIN ?? "http://localhost:3109";
if (!["localhost", "127.0.0.1"].includes(new URL(origin).hostname))
  throw Error("Use an authorized loopback production server");
const manifest = JSON.parse(
  await readFile(".next/prerender-manifest.json", "utf8"),
);
const routes = Object.keys(manifest.routes).filter((route) =>
  /^\/(en-US|it-IT|pt-BR)/.test(route),
);
let cases = 0;
const policies = {};
for (const route of routes) {
  const isError = route.endsWith("/404");
  const status = isError ? 404 : 200;
  const file = await readFile(`.next/server/app${route}.html`, "utf8");
  policies[route] = finalizeHtml(file, true).policy;
  for (const variant of [
    {},
    { "next-router-prefetch": "1" },
    { "user-agent": "Googlebot" },
    { "user-agent": "Twitterbot" },
    { "next-action": "invalid" },
    { "content-type": "multipart/form-data; boundary=synthetic" },
  ]) {
    const response = await fetch(origin + route, {
      headers: { cookie: "NEXT_LOCALE=" + route.split("/")[1], ...variant },
    });
    assert.equal(response.status, status);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.equal(
      await response.text(),
      file,
      `Alternate HTML rendering: ${route} ${JSON.stringify(variant)}`,
    );
    assert.match(
      response.headers.get("cache-control"),
      isError ? /private, no-store/ : /s-maxage=/,
    );
    cases++;
  }
  const query = await fetch(
    origin + route + "?source=synthetic&_rsc=synthetic",
  );
  assert.equal(
    await query.text(),
    file,
    "Query must not bypass finalized static document",
  );
  cases++;
  for (const prefetch of [false, true]) {
    const response = await fetch(origin + route + "?_rsc=synthetic", {
      headers: {
        rsc: "1",
        ...(prefetch ? { "next-router-prefetch": "1" } : {}),
      },
    });
    assert.equal(response.status, status);
    assert.match(response.headers.get("content-type"), /text\/x-component/);
    const payload = await response.text();
    assert.equal(
      payload,
      await readFile(`.next/server/app${route}.rsc`, "utf8"),
      "RSC payload must stay unchanged",
    );
    assert.ok(!payload.includes('http-equiv="Content-Security-Policy"'));
    cases++;
  }
}
const denied = [
  "/en-US/courses/missing",
  "/en-US/courses/_template",
  "/fr-FR",
  "/fr-FR/cv",
  "/fr-FR/cv/print",
  "/en-US/cv/print/debug",
  "/en-US/missing",
];
for (const route of denied) {
  const response = await fetch(origin + route);
  assert.equal(response.status, 404);
  finalizeHtml(await response.text(), true);
  cases++;
}
const preference = await fetch(origin + "/it-IT");
assert.match(preference.headers.get("cache-control"), /private, no-store/);
assert.match(preference.headers.get("set-cookie"), /NEXT_LOCALE=it-IT/);
cases++;
const redirect = await fetch(origin + "/cv", {
  redirect: "manual",
  headers: { cookie: "NEXT_LOCALE=pt-BR" },
});
assert.ok([307, 308].includes(redirect.status));
assert.match(redirect.headers.get("location"), /\/pt-BR\/cv$/);
assert.match(redirect.headers.get("cache-control"), /private, no-store/);
cases++;
for (const route of ["/_not-found", "/_global-error"]) {
  policies[route] = finalizeHtml(
    await readFile(`.next/server/app${route}.html`, "utf8"),
    true,
  ).policy;
}
const output = process.env.CSP_TEST_OUTPUT ?? "browser-output/M0-09";
await mkdir(output, { recursive: true });
await writeFile(
  `${output}/csp-policies.json`,
  JSON.stringify(policies, null, 2),
);
console.log(
  `Production CSP: ${cases} HTTP checks pass; ${routes.length} public documents exactly match finalized HTML; RSC unchanged; denial and cache behavior preserved`,
);
