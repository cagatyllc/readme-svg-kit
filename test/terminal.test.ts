/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { describe, expect, it } from "vitest";
import { parseAnsi } from "../src/ansi.js";
import { renderTerminal, wrapLines } from "../src/terminal.js";
import { ESC, expectValidSvg } from "./helpers.js";

const sample = `${ESC}[32m✔${ESC}[0m 3 passed\n${ESC}[31m✗${ESC}[0m 1 failed`;

describe("renderTerminal", () => {
  it("produces valid SVG with the output text in it", () => {
    const svg = renderTerminal({ output: sample, command: "npm test" });
    expectValidSvg(svg);
    expect(svg).toContain("3 passed");
    expect(svg).toContain("npm test");
    expect(svg).toContain('fill="#3fb950"');
  });

  it("escapes text that looks like markup", () => {
    const svg = renderTerminal({ output: '<script>alert("x")</script> & co', command: "echo '<b>'" });
    expectValidSvg(svg);
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).toContain("&amp; co");
  });

  it("uses the theme's palette", () => {
    const svg = renderTerminal({ output: `${ESC}[31mred`, theme: "dracula" });
    expect(svg).toContain("#282a36");
    expect(svg).toContain("#ff5555");
  });

  it("accepts a custom theme object", () => {
    const svg = renderTerminal({
      output: "hi",
      theme: {
        name: "mine",
        background: "#101010",
        foreground: "#fafafa",
        chrome: "#202020",
        muted: "#888888",
        cursor: "#ff0000",
        palette: Array(16).fill("#123456"),
      },
    });
    expect(svg).toContain("#101010");
  });

  it("rejects an unknown theme with the list of real ones", () => {
    expect(() => renderTerminal({ output: "x", theme: "nope" })).toThrow(/github-dark/);
  });

  it("draws background colors as rectangles and swaps colors for inverse", () => {
    const svg = renderTerminal({ output: `${ESC}[44m BG ${ESC}[0m ${ESC}[7mINV`, chrome: "none" });
    expect(svg).toMatch(/<rect x="20" y="[\d.]+" width="33.6" height="21" fill="#58a6ff"\/>/);
    expect(svg).toMatch(/<tspan x="62" fill="#0d1117"[^>]*>INV<\/tspan>/);
  });

  it("sizes the window to the content, within limits", () => {
    const narrow = renderTerminal({ output: "hi", chrome: "none" });
    expect(narrow).toContain('width="376"');
    const wide = renderTerminal({ output: "x".repeat(300), chrome: "none" });
    expect(wide).toContain('width="880"');
  });

  it("wraps long lines at the given column count", () => {
    const svg = renderTerminal({ output: "abcdefghij", cols: 4, chrome: "none" });
    expect(svg).toContain(">abcd<");
    expect(svg).toContain(">efgh<");
    expect(svg).toContain(">ij<");
  });

  it("cuts very long output and says how much was left out", () => {
    const output = Array.from({ length: 100 }, (_, i) => `line ${i}`).join("\n");
    const svg = renderTerminal({ output, maxLines: 10 });
    expect(svg).toContain("line 8");
    expect(svg).not.toContain("line 9<");
    expect(svg).toContain("… 91 more lines");
  });

  it("draws mac, windows and bare windows", () => {
    expect(renderTerminal({ output: "x", chrome: "mac" })).toContain("#ff5f57");
    const win = renderTerminal({ output: "x", chrome: "windows", title: "PowerShell" });
    expect(win).not.toContain("#ff5f57");
    expect(win).toContain("PowerShell");
    expect(renderTerminal({ output: "x", chrome: "none" })).not.toContain("<circle");
  });

  it("is static unless asked to animate", () => {
    expect(renderTerminal({ output: sample, command: "npm test" })).not.toContain("@keyframes");
  });

  it("types the command and reveals each line when animated", () => {
    const svg = renderTerminal({ output: sample, command: "npm test", animate: true });
    expectValidSvg(svg);
    expect(svg).toContain("steps(8,end)");
    expect(svg.match(/@keyframes \w+r\d+/g)).toHaveLength(2);
    expect(svg).toContain("infinite");
    expect(svg).toContain("prefers-reduced-motion");
  });

  it("plays once with loop off", () => {
    const svg = renderTerminal({ output: sample, command: "ls", animate: true, loop: false });
    expect(svg).not.toContain("linear infinite");
    expect(svg).toContain("1 both");
  });

  it("gives the image an accessible name", () => {
    expect(renderTerminal({ output: "x", command: "ls -la" })).toContain('aria-label="Terminal: ls -la"');
    expect(renderTerminal({ output: "x", alt: "Install demo" })).toContain("<title>Install demo</title>");
  });

  it("produces the same file for the same input", () => {
    const a = renderTerminal({ output: sample, command: "npm test", animate: true });
    const b = renderTerminal({ output: sample, command: "npm test", animate: true });
    expect(a).toBe(b);
  });
});

describe("wrapLines", () => {
  it("does not split a wide character across rows", () => {
    const rows = wrapLines(parseAnsi("ab日本"), 3);
    expect(rows.map((r) => r.map((s) => s.text).join(""))).toEqual(["ab", "日", "本"]);
  });

  it("keeps styles when wrapping", () => {
    const rows = wrapLines(parseAnsi(`${ESC}[31mabcdef`), 3);
    expect(rows[1]).toEqual([{ text: "def", col: 0, width: 3, style: { fg: 1 } }]);
  });
});
