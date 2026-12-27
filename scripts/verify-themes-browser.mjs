// Uses an existing isolated Chrome CDP session; installs/launches no browser.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import process from "node:process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const origin = process.env.THEME_TEST_ORIGIN ?? "http://localhost:3109";
const cdp = process.env.THEME_TEST_CDP ?? "http://127.0.0.1:9239";
if (
  ![origin, cdp].every((url) =>
    ["localhost", "127.0.0.1"].includes(new URL(url).hostname),
  )
)
  throw Error("Use isolated loopback servers only");
const out = resolve("browser-output/M0-09");
await mkdir(out, { recursive: true });
const passed = [],
  captures = [],
  tabs = [],
  contrast = [],
  paints = [];
const slug = "ai-engineer-core-track-llm-engineering";
const labels = { "en-US": "Theme", "it-IT": "Tema", "pt-BR": "Tema" };
const record = (name) => {
  passed.push(name);
  console.log("PASS", name);
};

async function tab(setup = "", os = "light") {
  const target = await (
    await fetch(`${cdp}/json/new?about:blank`, { method: "PUT" })
  ).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => socket.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map(),
    errors = [],
    requests = [];
  socket.addEventListener("message", (event) => {
    const m = JSON.parse(event.data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) p.reject(m.error);
      else p.resolve(m.result);
    }
    if (m.method === "Runtime.exceptionThrown")
      errors.push(m.params.exceptionDetails.text);
    if (
      m.method === "Runtime.consoleAPICalled" &&
      ["error", "warning"].includes(m.params.type)
    )
      errors.push(m.params.args.map((x) => x.value ?? x.description).join(" "));
    if (m.method === "Network.requestWillBeSent")
      requests.push(m.params.request);
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, { resolve, reject });
      socket.send(JSON.stringify({ id: n, method, params }));
    });
  const read = async (expression) => {
    const r = await send("Runtime.evaluate", {
      expression,
      returnByValue: true,
    });
    if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const until = async (expression) => {
    for (let n = 0; n < 150; n++) {
      if (await read(expression)) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw Error("Timed out: " + expression);
  };
  const go = async (path) => {
    await send("Page.navigate", { url: origin + path });
    await until(
      `location.pathname===${JSON.stringify(path.split(/[?#]/)[0])}&&document.readyState==='complete'&&!!document.querySelector('main')`,
    );
    await until(
      `!!document.querySelector('#theme-choice')&&!document.querySelector('#theme-choice').disabled`,
    );
  };
  const metrics = (width, height = 1000, mobile = false, scale = 1) =>
    send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: scale,
      mobile,
    });
  const media = (value) =>
    send("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-color-scheme", value },
        { name: "prefers-reduced-motion", value: "reduce" },
      ],
    });
  const key = async (key, code, vk) => {
    for (const type of ["keyDown", "keyUp"])
      await send("Input.dispatchKeyEvent", {
        type,
        key,
        code,
        windowsVirtualKeyCode: vk,
        ...(key.length === 1 ? { text: key, unmodifiedText: key } : {}),
      });
  };
  const choose = async (preference) => {
    await read(
      `[...document.querySelectorAll('#theme-choice input')].find(input=>input.value===${JSON.stringify(preference)}).click()`,
    );
    await until(
      `document.querySelector('#theme-choice input:checked')?.value===${JSON.stringify(preference)}`,
    );
  };
  const shot = async (name) => {
    await read("window.scrollTo(0,0)");
    const { data } = await send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: false,
    });
    await writeFile(`${out}/${name}.png`, Buffer.from(data, "base64"));
    captures.push(name);
  };
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Accessibility.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `
    window.__themeProbe={violations:[],paints:[],mutations:[],shifts:[]};
    document.addEventListener('securitypolicyviolation',e=>window.__themeProbe.violations.push({directive:e.effectiveDirective,blocked:e.blockedURI}));
    new MutationObserver(()=>{const t=document.documentElement?.dataset.theme;if(t)window.__themeProbe.mutations.push({time:performance.now(),theme:t})}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-theme']});
    new PerformanceObserver(list=>{for(const e of list.getEntries())window.__themeProbe.paints.push({name:e.name,time:e.startTime,theme:document.documentElement.dataset.theme,background:getComputedStyle(document.body).backgroundColor})}).observe({type:'paint',buffered:true});
    new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__themeProbe.shifts.push(e.value)}).observe({type:'layout-shift',buffered:true});
    ${setup}`,
  });
  await metrics(1440);
  await media(os);
  const t = {
    target,
    socket,
    send,
    read,
    until,
    go,
    metrics,
    media,
    key,
    choose,
    shot,
    errors,
    requests,
  };
  tabs.push(t);
  return t;
}
function assertClean(t) {
  assert.deepEqual(t.errors, [], "Runtime/hydration warnings");
}
async function checkCsp(t) {
  assert.deepEqual(await t.read("window.__themeProbe.violations"), []);
  assertClean(t);
}
async function layout(t) {
  assert.ok(
    await t.read("document.documentElement.scrollWidth<=innerWidth"),
    "Horizontal overflow",
  );
  assert.ok(
    await t.read(
      `(()=>{const controls=[...document.querySelectorAll('#theme-choice label > span, .mobile-preferences summary')].filter(el=>el.getClientRects().length);return controls.length===3&&controls.every(el=>{const r=el.getBoundingClientRect();return r.height>=44&&r.width>=44&&r.left>=0&&r.right<=innerWidth})})()`,
    ),
  );
  assert.ok(
    await t.read(
      "[...document.querySelectorAll('header nav a')].filter(a=>a.getClientRects().length).every(a=>{const r=a.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth})",
    ),
  );
}
async function measureContrast(t, locale, mode) {
  const measurements = await t.read(`(()=>{
    const rgb=s=>s.match(/[\\d.]+/g).slice(0,3).map(Number);
    const luminance=s=>rgb(s).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
    const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    const bg=el=>{for(let n=el;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c!=='rgba(0, 0, 0, 0)'&&c!=='transparent')return c}return getComputedStyle(document.body).backgroundColor};
    const active=document.activeElement.matches('#theme-choice input')?document.activeElement.nextElementSibling:null;
    return [['body text',document.querySelector('.hero-summary p'),4.5],['large heading',document.querySelector('h1'),3],['theme icon',document.querySelector('#theme-choice label > span'),4.5],...(active?[['focus ring',active,3]]:[])].map(([name,el,min])=>{const s=getComputedStyle(el),foreground=name==='focus ring'?s.outlineColor:s.color,background=bg(name==='focus ring'?el.parentElement:el);return {name,foreground,background,ratio:ratio(foreground,background),min}})
  })()`);
  for (const m of measurements) assert.ok(m.ratio >= m.min, JSON.stringify(m));
  contrast.push({ locale, mode, measurements });
}

try {
  const t = await tab(
    `if(!sessionStorage.getItem('theme-test-seeded')){localStorage.clear();sessionStorage.setItem('theme-test-seeded','yes')}`,
  );
  await t.go("/en-US");
  await t.until(
    "document.querySelector('#theme-choice input:checked')?.value==='dark'",
  );
  assert.equal(await t.read("document.documentElement.dataset.theme"), "dark");
  assert.equal(
    await t.read("localStorage.getItem('digital-twin-theme')"),
    null,
  );
  await t.choose("system");
  await t.until("document.documentElement.dataset.theme==='light'");
  await t.media("dark");
  await t.until("document.documentElement.dataset.theme==='dark'");
  await t.shot("desktop-en-system-dark");
  for (const [choice, os, resolved] of [
    ["light", "dark", "light"],
    ["dark", "light", "dark"],
    ["system", "dark", "dark"],
  ]) {
    await t.choose(choice);
    await t.media(os);
    await t.until(`document.documentElement.dataset.theme==='${resolved}'`);
    assert.equal(
      await t.read("localStorage.getItem('digital-twin-theme')"),
      choice,
    );
    await t.send("Page.reload");
    await t.until(
      `document.readyState==='complete'&&!!document.querySelector('#theme-choice')&&!document.querySelector('#theme-choice').disabled&&document.querySelector('#theme-choice input:checked')?.value==='${choice}'`,
    );
    assert.equal(
      await t.read("document.documentElement.dataset.theme"),
      resolved,
    );
    await checkCsp(t);
  }
  record(
    "All selections, actual preference storage, reload, System changes and explicit overrides",
  );
  await t.choose("dark");
  await t.go("/en-US");
  const navigation = await t.read(
    "performance.getEntriesByType('navigation')[0].name",
  );
  if (await t.read("!!document.querySelector('#projects-title')")) {
    for (let visit = 0; visit < 2; visit++) {
      await t.read("window.scrollTo({top: 0, behavior: 'instant'})");
      await t.until("scrollY === 0");
      await t.read(
        `document.querySelector('.primary-nav a[href$="#projects"]').focus()`,
      );
      await t.key("Enter", "Enter", 13);
      await t.until(`(() => {
        const title = document.querySelector('#projects-title').getBoundingClientRect();
        const header = document.querySelector('.site-header').getBoundingClientRect();
        return location.hash === '#projects' && scrollY > 0 &&
          title.top >= header.bottom && title.bottom <= innerHeight;
      })()`);
    }
    record("Header Projects returns to the visible heading on repeated Enter");
  }
  await t.read(
    "document.querySelector('.primary-nav a[href=\"/en-US/cv\"]').click()",
  );
  await t.until(
    "location.pathname==='/en-US/cv'&&!!document.querySelector('.cv-body')",
  );
  assert.equal(
    await t.read("performance.getEntriesByType('navigation')[0].name"),
    navigation,
  );
  assert.equal(
    await t.read(
      "document.querySelector('#theme-choice input:checked')?.value",
    ),
    "dark",
  );
  await t.read(
    `document.querySelector('.primary-nav a[href="/en-US/courses"]').click()`,
  );
  await t.until(
    "location.pathname==='/en-US/courses'&&document.querySelector('h1').textContent==='Courses'",
  );
  assert.ok(
    t.requests.some((r) => r.headers.RSC === "1" || r.headers.rsc === "1"),
    "RSC navigation/prefetch observed",
  );
  await t.go(`/en-US/courses/${slug}#week-5-retrieval-rag`);
  await t.choose("light");
  await t.read("document.querySelector('a[aria-label=\"Italiano\"]').focus()");
  await t.key("Enter", "Enter", 13);
  await t.until(
    `location.pathname==='/it-IT/courses/${slug}'&&location.hash==='#week-5-retrieval-rag'&&document.readyState==='complete'`,
  );
  await t.until(
    "!!document.querySelector('#theme-choice')&&!document.querySelector('#theme-choice').disabled",
  );
  assert.equal(
    await t.read(
      "document.querySelector('#theme-choice input:checked')?.value",
    ),
    "light",
  );
  assert.ok((await t.read("document.cookie")).includes("NEXT_LOCALE=it-IT"));
  await checkCsp(t);
  record(
    "Real client transitions/prefetch, persisted theme, locale switching, module fragment and cookie",
  );
  const second = await tab();
  await second.go("/en-US");
  await t.choose("light");
  await second.until(
    "document.querySelector('#theme-choice input:checked')?.value==='light'&&document.documentElement.dataset.theme==='light'",
  );
  await second.read(
    "localStorage.setItem('digital-twin-theme','<script>untrusted()</script>')",
  );
  await t.until(
    "document.querySelector('#theme-choice input:checked')?.value==='dark'",
  );
  await second.until(
    "document.querySelector('#theme-choice input:checked')?.value==='dark'",
  );
  assert.equal(
    await t.read("localStorage.getItem('digital-twin-theme')"),
    "dark",
  );
  await t.choose("light");
  await second.until(
    "document.querySelector('#theme-choice input:checked')?.value==='light'",
  );
  await second.read("localStorage.clear()");
  await t.until(
    "document.querySelector('#theme-choice input:checked')?.value==='dark'",
  );
  record(
    "Cross-tab changes, invalid storage events and clear events normalize safely",
  );
  const denied = await tab(
    `Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Synthetic storage denial','SecurityError')}})`,
    "light",
  );
  await denied.go("/en-US");
  assert.equal(
    await denied.read("document.documentElement.dataset.theme"),
    "dark",
  );
  await denied.choose("light");
  await denied.until("document.documentElement.dataset.theme==='light'");
  await denied.read(
    `document.querySelector('.primary-nav a[href="/en-US/cv"]').click()`,
  );
  await denied.until("location.pathname==='/en-US/cv'");
  assert.equal(
    await denied.read(
      "document.querySelector('#theme-choice input:checked')?.value",
    ),
    "light",
  );
  await checkCsp(denied);
  record(
    "Unavailable storage: Dark initialization and usable session choice across client navigation",
  );
  for (const api of [
    "undefined",
    "()=>{throw Error('Synthetic media denial')}",
  ]) {
    const missing = await tab(
      `localStorage.removeItem('digital-twin-theme');Object.defineProperty(window,'matchMedia',{configurable:true,writable:true,value:${api}})`,
      "dark",
    );
    await missing.go("/en-US");
    assert.equal(
      await missing.read("document.documentElement.dataset.theme"),
      "dark",
    );
    await missing.choose("light");
    await missing.until("document.documentElement.dataset.theme==='light'");
    await missing.choose("system");
    await missing.until("document.documentElement.dataset.theme==='light'");
    await checkCsp(missing);
  }
  record(
    "Missing/throwing preference API: safe System-to-Light fallback and working overrides",
  );
  const invalid = await tab(
    "localStorage.setItem('digital-twin-theme','invalid')",
  );
  await invalid.go("/en-US");
  assert.equal(
    await invalid.read(
      "document.querySelector('#theme-choice input:checked')?.value",
    ),
    "dark",
  );
  assert.equal(
    await invalid.read("document.documentElement.dataset.theme"),
    "dark",
  );
  await checkCsp(invalid);
  const baselinePolicy = (await (await fetch(origin + "/en-US")).text()).match(
    /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/,
  )[1];
  assert.equal(
    await invalid.read(
      `document.querySelector('meta[http-equiv="Content-Security-Policy"]').content`,
    ),
    baselinePolicy,
  );
  record(
    "Invalid persisted preference resolves Dark before hydration and leaves CSP unchanged",
  );
  for (const [stored, os, preference] of [
    [null, "light", "dark"],
    ["dark", "light", "dark"],
    ["light", "dark", "light"],
  ]) {
    const first = await tab(
      stored === null
        ? "localStorage.removeItem('digital-twin-theme')"
        : `localStorage.setItem('digital-twin-theme','${stored}')`,
      os,
    );
    await first.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 100,
      downloadThroughput: 125000,
      uploadThroughput: 125000,
    });
    await first.go("/en-US");
    await first.until(
      "window.__themeProbe.paints.some(p=>p.name==='first-contentful-paint')",
    );
    const sample = await first.read("window.__themeProbe");
    assert.ok(sample.paints.every((p) => p.theme === preference));
    const expectedBackground =
      preference === "dark" ? "rgb(12, 20, 36)" : "rgb(245, 247, 251)";
    assert.ok(sample.paints.every((p) => p.background === expectedBackground));
    assert.ok(sample.mutations.every((p) => p.theme === preference));
    assert.equal(
      sample.shifts.reduce((a, v) => a + v, 0),
      0,
    );
    paints.push({ stored, preference, os, ...sample });
    await checkCsp(first);
  }
  record(
    "Cold first-paint sampling with missing and explicit preferences: correct palette and no observed theme flip or layout shift",
  );
  for (const locale of ["en-US", "it-IT", "pt-BR"])
    for (const mode of ["light", "dark"]) {
      await t.media(mode === "light" ? "dark" : "light");
      await t.go(`/${locale}`);
      await t.choose(mode);
      await t.until(`document.documentElement.dataset.theme==='${mode}'`);
      await measureContrast(t, locale, mode);
      for (const suffix of ["", "/cv", "/courses", `/courses/${slug}`]) {
        await t.go(`/${locale}${suffix}`);
        assert.equal(
          await t.read("document.documentElement.dataset.theme"),
          mode,
        );
        assert.equal(await t.read("document.documentElement.lang"), locale);
        await layout(t);
        await checkCsp(t);
      }
      for (const width of [320, 390, 720]) {
        await t.metrics(width, 844, width < 500, width === 720 ? 2 : 1);
        await layout(t);
      }
      if (locale !== "en-US" || mode === "light") {
        await t.metrics(390, 844, true);
        await t.shot(`mobile-${locale}-${mode}`);
      }
      await t.metrics(1440);
      if (locale === "en-US") {
        await t.go(`/${locale}`);
        await t.shot(`desktop-${locale}-${mode}`);
      }
    }
  record(
    "All public families/locales in both palettes; 320/390px mobile and 200%-equivalent 720px reflow; measured rendered contrast",
  );
  await t.go("/en-US");
  await t.choose("system");
  await t.read("document.activeElement.blur()");
  let reached = false;
  for (let n = 0; n < 20; n++) {
    await t.key("Tab", "Tab", 9);
    if (await t.read("document.activeElement.matches('#theme-choice input')")) {
      reached = true;
      break;
    }
  }
  assert.ok(reached);
  assert.equal(
    await t.read(
      "getComputedStyle(document.activeElement.nextElementSibling).outlineWidth",
    ),
    "3px",
  );
  await t.send("Page.bringToFront");
  await t.key("ArrowRight", "ArrowRight", 39);
  await t.until(
    "document.querySelector('#theme-choice input:checked')?.value==='light'",
  );
  const ax = await t.send("Accessibility.getFullAXTree");
  assert.ok(
    ax.nodes.some(
      (n) => n.role?.value === "group" && n.name?.value === labels["en-US"],
    ),
  );
  assert.ok(
    ax.nodes.some(
      (n) =>
        n.role?.value === "radio" &&
        n.name?.value === "Light" &&
        n.properties?.some(
          (p) => p.name === "checked" && p.value.value === "true",
        ),
    ),
  );
  record(
    "Keyboard Tab and arrows, 3px focus, native accessible names and checked state",
  );
  const controlPosition = await t.read(
    "(()=>{const r=document.querySelector('#theme-choice').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()",
  );
  await t.send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    ...controlPosition,
  });
  await measureContrast(t, "en-US", "light-keyboard-focus-and-hover");
  await t.choose("dark");
  await measureContrast(t, "en-US", "dark-keyboard-focus-and-hover");
  for (const mode of ["light", "dark"]) {
    await t.choose(mode);
    await t.send("Emulation.setEmulatedMedia", {
      media: "print",
      features: [{ name: "prefers-color-scheme", value: "dark" }],
    });
    assert.equal(
      await t.read("getComputedStyle(document.body).backgroundColor"),
      "rgb(255, 255, 255)",
    );
    assert.equal(
      await t.read("getComputedStyle(document.documentElement).colorScheme"),
      "light",
    );
    assert.equal(
      await t.read(
        "getComputedStyle(document.querySelector('header')).display",
      ),
      "none",
    );
  }
  await t.send("Emulation.setEmulatedMedia", {
    media: "screen",
    features: [{ name: "prefers-color-scheme", value: "light" }],
  });
  await t.send("Emulation.setScriptExecutionDisabled", { value: true });
  for (const locale of ["en-US", "it-IT", "pt-BR"]) {
    await t.send("Page.navigate", { url: origin + `/${locale}/cv#experience` });
    await t.until(
      `location.pathname==='/${locale}/cv'&&document.readyState==='complete'&&!!document.querySelector('.cv-body')`,
    );
    assert.ok(
      await t.read("document.querySelector('main').innerText.length>1000"),
    );
    assert.equal(
      await t.read("getComputedStyle(document.body).backgroundColor"),
      "rgb(12, 20, 36)",
    );
    assert.ok(await t.read("document.querySelector('#theme-choice').disabled"));
  }
  await t.send("Emulation.setScriptExecutionDisabled", { value: false });
  record(
    "No-JavaScript published CVs remain readable in all locales with the Dark default on a light OS; print overrides both screen themes",
  );
  await t.go("/it-IT/cv");
  await t.choose("light");
  await t.metrics(1440);
  await t.shot("desktop-it-IT-cv-light");
  await t.go("/pt-BR/cv");
  await t.choose("dark");
  await t.shot("desktop-pt-BR-cv-dark");
  await t.read(
    `window.__transitionStyles=[];new MutationObserver(list=>{for(const m of list)for(const n of m.addedNodes)if(n.nodeName==='STYLE')window.__transitionStyles.push(n.textContent)}).observe(document.head,{childList:true})`,
  );
  await t.choose("light");
  await t.until(
    "window.__transitionStyles.some(s=>s.includes('transition:none!important'))",
  );
  await checkCsp(t);
  record(
    "Actual provider transition-suppression style executes under the enforced hash policy",
  );
  await t.read(
    `(()=>{const script=document.createElement('script');script.textContent='window.__unauthorizedInlineExecuted=true';document.head.append(script)})()`,
  );
  await t.until("window.__themeProbe.violations.length===1");
  assert.ok(await t.read("window.__unauthorizedInlineExecuted!==true"));
  assert.equal(
    (await t.read("window.__themeProbe.violations"))[0].directive,
    "script-src-elem",
  );
  record(
    "Unauthorized inline script is blocked after navigation and theme changes",
  );
  const errorPage = await tab();
  await errorPage.send("Page.navigate", {
    url: origin + "/en-US/courses/missing",
  });
  await errorPage.until(
    "document.readyState==='complete'&&document.querySelector('h1')?.textContent==='404'",
  );
  await checkCsp(errorPage);
  record(
    "Static 404 error HTML and its narrowly hashed style attributes load without CSP errors",
  );
  const gallery = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>M0-09 Stage A visual review</title><style>body{font:16px system-ui;margin:2rem;max-width:1100px}article{margin-block:3rem}img{max-width:100%;height:auto;border:1px solid #aaa}nav{display:flex;flex-wrap:wrap;gap:1rem}</style><h1>M0-09 — Stage A visual review</h1><p>Actual local production screenshots under enforced CSP. Pending owner visual approval. Native theme controls preserve platform keyboard and selected-state semantics.</p><nav>${captures.map((name) => `<a href="#${name}">${name}</a>`).join("")}</nav>${captures.map((name) => `<article id="${name}"><h2>${name}</h2><a href="${name}.png"><img src="${name}.png" alt="${name}"></a></article>`).join("")}</html>`;
  await writeFile(`${out}/index.html`, gallery);
  await t.send("Page.navigate", { url: "file://" + out + "/index.html" });
  await t.until(
    `document.readyState==='complete'&&document.images.length===${captures.length}&&[...document.images].every(image=>image.complete&&image.naturalWidth>0)`,
  );
  record("macOS file:// gallery opens and all relative PNGs decode");
  assertClean(t);
  await writeFile(
    `${out}/results.json`,
    JSON.stringify(
      {
        passed,
        contrast,
        paints,
        captures,
        limitations: [
          "Chrome emulation; 720px viewport with DPR 2 is a 200%-equivalent reflow check, not physical-device/native browser zoom certification.",
          "No Safari/Firefox or real screen-reader certification.",
        ],
      },
      null,
      2,
    ),
  );
} catch (error) {
  await writeFile(
    `${out}/failure.json`,
    JSON.stringify(
      { message: String(error), passed, errors: tabs.map((t) => t.errors) },
      null,
      2,
    ),
  );
  throw error;
} finally {
  for (const t of tabs) {
    t.socket.close();
    await fetch(`${cdp}/json/close/${t.target.id}`).catch(() => {});
  }
}
