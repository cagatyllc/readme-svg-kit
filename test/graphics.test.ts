/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { describe, expect, it } from "vitest";
import { renderBanner } from "../src/banner.js";
import { parseStat, renderCard } from "../src/card.js";
import { getGraphicTheme, getTerminalTheme, resolveColor, TERMINAL_THEMES } from "../src/themes.js";
import { expectValidSvg } from "./helpers.js";

describe("renderBanner", () => {
  it("draws title, subtitle and tags", () => {
    const svg = renderBanner({ title: "my-lib", subtitle: "Does a thing & more", tags: ["fast", "tiny"] });
    expectValidSvg(svg);
    expect(svg).toContain(">my-lib<");
    expect(svg).toContain("Does a thing &amp; more");
    expect(svg).toContain(">fast<");
    expect(svg).toContain('width="1200" height="300"');
  });

  it("shrinks a long title so it fits", () => {
    const short = renderBanner({ title: "abc" });
    const long = renderBanner({ title: "a-very-long-project-name-that-goes-on-and-on-forever" });
    const size = (svg: string) => Number(/font-size="(\d+)" font-weight="800"/.exec(svg)![1]);
    expect(size(long)).toBeLessThan(size(short));
  });

  it("takes custom gradient colors and alignment", () => {
    const svg = renderBanner({ title: "x", colors: ["#111111", "#222222"], align: "left", pattern: "dots" });
    expect(svg).toContain('stop-color="#111111"');
    expect(svg).toContain('text-anchor="start"');
    expect(svg).toContain("<pattern");
  });

  it("draws waves without a pattern element", () => {
    const svg = renderBanner({ title: "x", pattern: "waves" });
    expectValidSvg(svg);
    expect(svg).not.toContain("<pattern");
  });

  it("requires a title", () => {
    expect(() => renderBanner({ title: "" })).toThrow(/title/);
  });
});

describe("renderCard", () => {
  it("draws one tile per stat", () => {
    const svg = renderCard({
      title: "Stats",
      stats: [
        { label: "Stars", value: 1200 },
        { label: "Downloads", value: "48k" },
        { label: "Size", value: "3 KB", color: "#ff0000" },
      ],
    });
    expectValidSvg(svg);
    expect(svg.match(/rx="10"/g)).toHaveLength(3);
    expect(svg).toContain(">1200<");
    expect(svg).toContain(">DOWNLOADS<");
    expect(svg).toContain('fill="#ff0000"');
  });

  it("wraps tiles into rows", () => {
    const stats = Array.from({ length: 6 }, (_, i) => ({ label: `s${i}`, value: i }));
    const oneRow = renderCard({ title: "x", stats, columns: 6 });
    const twoRows = renderCard({ title: "x", stats, columns: 3 });
    const height = (svg: string) => Number(/height="(\d+)"/.exec(svg)![1]);
    expect(height(twoRows)).toBeGreaterThan(height(oneRow));
  });
});

describe("parseStat", () => {
  it("reads label=value and label: value", () => {
    expect(parseStat("Tests=64")).toEqual({ label: "Tests", value: "64" });
    expect(parseStat(" Bundle size : 3.2 KB ")).toEqual({ label: "Bundle size", value: "3.2 KB" });
  });

  it("explains the format when it cannot read one", () => {
    expect(() => parseStat("nothing")).toThrow(/label=value/);
  });
});

describe("themes", () => {
  it("every terminal theme has 16 hex colors", () => {
    for (const theme of Object.values(TERMINAL_THEMES)) {
      expect(theme.palette).toHaveLength(16);
      for (const c of [...theme.palette, theme.background, theme.foreground]) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("resolves the xterm 256-color cube and gray ramp", () => {
    const t = getTerminalTheme();
    expect(resolveColor(1, t)).toBe(t.palette[1]);
    expect(resolveColor(16, t)).toBe("#000000");
    expect(resolveColor(196, t)).toBe("#ff0000");
    expect(resolveColor(208, t)).toBe("#ff8700");
    expect(resolveColor(232, t)).toBe("#080808");
    expect(resolveColor(255, t)).toBe("#eeeeee");
    expect(resolveColor("#abcdef", t)).toBe("#abcdef");
  });

  it("looks up graphic themes by name", () => {
    expect(getGraphicTheme("ocean").name).toBe("ocean");
    expect(() => getGraphicTheme("plaid")).toThrow(/aurora/);
  });
});
