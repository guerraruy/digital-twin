import { runInNewContext } from "node:vm";
import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ThemeSwitcher from "../../components/ThemeSwitcher";
import {
  normalizeTheme,
  themeBootstrapScript,
} from "../../lib/theme/bootstrap";

function boot({
  stored = null,
  osDark = false,
  storageDenied = false,
  writeDenied = false,
  api = "working",
}: {
  stored?: string | null;
  osDark?: boolean;
  storageDenied?: boolean;
  writeDenied?: boolean;
  api?: string;
} = {}) {
  let value = stored;
  const attributes = new Map<string, string>();
  const style = { colorScheme: "" };
  const media = { matches: osDark, addListener() {}, removeListener() {} };
  const window = {
    matchMedia:
      api === "missing"
        ? undefined
        : () => {
            if (api === "throws") throw Error("unavailable");
            return media;
          },
    localStorage: {
      getItem() {
        if (storageDenied) throw Error("denied");
        return value;
      },
      setItem(_key: string, next: string) {
        if (storageDenied || writeDenied) throw Error("denied");
        value = next;
      },
    },
  };
  runInNewContext(themeBootstrapScript, {
    window,
    document: {
      documentElement: {
        setAttribute: (key: string, v: string) => attributes.set(key, v),
        style,
      },
    },
  });
  return {
    applied: attributes.get("data-theme"),
    api: attributes.get("data-theme-api"),
    style,
    stored: value,
    window,
    media,
  };
}

describe("theme first-paint boundaries", () => {
  it.each([
    [null, false, "dark"],
    [null, true, "dark"],
    ["system", false, "light"],
    ["system", true, "dark"],
    ["light", true, "light"],
    ["dark", false, "dark"],
  ] as const)("%s with OS dark=%s resolves %s", (stored, osDark, resolved) => {
    const result = boot({ stored, osDark });
    expect(result.applied).toBe(resolved);
    expect(result.style.colorScheme).toBe(resolved);
    expect(result.stored).toBe(stored);
  });
  it("repairs invalid storage and never executes it", () => {
    const result = boot({ stored: "<script>bad()</script>" });
    expect(result.applied).toBe("dark");
    expect(result.stored).toBe("dark");
  });
  it("invalid readable but unwritable storage still resolves Dark", () => {
    expect(boot({ stored: "invalid", writeDenied: true }).applied).toBe("dark");
  });
  it("denied storage still resolves Dark without throwing", () => {
    expect(boot({ storageDenied: true }).applied).toBe("dark");
  });
  it.each(["missing", "throws"])(
    "%s preference API defaults System to Light and supports provider listener calls",
    (api) => {
      expect(boot({ api }).applied).toBe("dark");
      const r = boot({ api, osDark: true, stored: "system" });
      expect(r.applied).toBe("light");
      expect(r.api).toBe("unavailable");
      expect(() => r.window.matchMedia!().addListener()).not.toThrow();
    },
  );
  it("keeps working native preference APIs intact", () => {
    const r = boot();
    expect(r.window.matchMedia!()).toBe(r.media);
  });
  it("accepts only the three defined preference values", () => {
    for (const v of [undefined, null, {}, "", "LIGHT", "invalid"])
      expect(normalizeTheme(v)).toBe("dark");
    for (const v of ["system", "light", "dark"])
      expect(normalizeTheme(v)).toBe(v);
  });
  it("server-renders stable labeled native choices without guessing selected preference", () => {
    const html = renderToStaticMarkup(
      createElement(ThemeSwitcher, {
        labels: {
          label: "Theme",
          system: "System",
          light: "Light",
          dark: "Dark",
        },
      }),
    );
    expect(html).toContain('aria-label="Theme"');
    expect(html).toContain('disabled=""');
    expect(html).not.toContain('checked=""');
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    for (const v of ["system", "light", "dark"])
      expect(html).toContain(`value="${v}"`);
  });
});
