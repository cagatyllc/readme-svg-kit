/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { describe, expect, it } from "vitest";
import { applySgr, measureLines, parseAnsi, stripAnsi, type Line } from "../src/ansi.js";
import { ESC } from "./helpers.js";

const text = (lines: Line[]) => lines.map((l) => l.map((s) => s.text).join(""));

describe("parseAnsi", () => {
  it("splits plain text into lines", () => {
    expect(text(parseAnsi("one\ntwo\r\nthree"))).toEqual(["one", "two", "three"]);
  });

  it("reads the 16 basic colors", () => {
    const [line] = parseAnsi(`${ESC}[31mred${ESC}[0m ${ESC}[92mbright${ESC}[39m`);
    expect(line).toEqual([
      { text: "red", col: 0, width: 3, style: { fg: 1 } },
      { text: " ", col: 3, width: 1, style: {} },
      { text: "bright", col: 4, width: 6, style: { fg: 10 } },
    ]);
  });

  it("reads 256-color and truecolor codes", () => {
    const [line] = parseAnsi(`${ESC}[38;5;208ma${ESC}[48;2;255;0;128mb`);
    expect(line![0]!.style).toEqual({ fg: 208 });
    expect(line![1]!.style).toEqual({ fg: 208, bg: "#ff0080" });
  });

  it("accepts colon-separated truecolor", () => {
    const [line] = parseAnsi(`${ESC}[38:2:16:32:48mx`);
    expect(line![0]!.style.fg).toBe("#102030");
  });

  it("tracks bold, dim, italic, underline, strike and inverse", () => {
    const [line] = parseAnsi(`${ESC}[1;2;3;4;9;7mx${ESC}[22;23;24;29;27my`);
    expect(line![0]!.style).toEqual({ bold: true, dim: true, italic: true, underline: true, strike: true, inverse: true });
    expect(line![1]!.style).toEqual({});
  });

  it("treats ESC[m as a reset", () => {
    const [line] = parseAnsi(`${ESC}[1mA${ESC}[mB`);
    expect(line![1]!.style).toEqual({});
  });

  it("keeps only the last frame of a progress bar redrawn with \\r", () => {
    const out = parseAnsi("progress 10%\rprogress 55%\rprogress 100%\ndone");
    expect(text(out)).toEqual(["progress 100%", "done"]);
  });

  it("overwrites part of a line after \\r and keeps the rest", () => {
    expect(text(parseAnsi("abcdef\rXY"))).toEqual(["XYcdef"]);
  });

  it("honours erase-line codes used by spinners", () => {
    expect(text(parseAnsi(`⠋ loading\r${ESC}[2K✔ loaded`))).toEqual(["✔ loaded"]);
    expect(text(parseAnsi(`abcdef${ESC}[3D${ESC}[K`))).toEqual(["abc"]);
  });

  it("moves the cursor up to rewrite an earlier line", () => {
    const out = parseAnsi(`step 1 ...\nstep 2 ...\n${ESC}[2A${ESC}[2Kstep 1 ok\n`);
    expect(text(out)).toEqual(["step 1 ok", "step 2 ..."]);
  });

  it("clears the screen on ESC[2J", () => {
    expect(text(parseAnsi(`old\nstuff${ESC}[2J${ESC}[Hnew`))).toEqual(["new"]);
  });

  it("expands tabs to the next stop", () => {
    expect(text(parseAnsi("a\tb", { tabSize: 4 }))).toEqual(["a   b"]);
  });

  it("drops OSC sequences such as hyperlinks and window titles", () => {
    const input = `${ESC}]0;title\u0007${ESC}]8;;https://example.com${ESC}\\link${ESC}]8;;${ESC}\\`;
    expect(text(parseAnsi(input))).toEqual(["link"]);
  });

  it("ignores private modes like hiding the cursor", () => {
    expect(text(parseAnsi(`${ESC}[?25lhi${ESC}[?25h`))).toEqual(["hi"]);
  });

  it("places wide characters on two columns", () => {
    const [line] = parseAnsi(`日本${ESC}[32mok`);
    expect(line).toEqual([
      { text: "日本", col: 0, width: 4, style: {} },
      { text: "ok", col: 4, width: 2, style: { fg: 2 } },
    ]);
  });

  it("trims trailing blank lines and unstyled trailing spaces", () => {
    expect(text(parseAnsi("hi   \n\n\n"))).toEqual(["hi"]);
  });

  it("keeps trailing spaces that have a background", () => {
    const [line] = parseAnsi(`x${ESC}[44m   ${ESC}[0m`);
    expect(measureLines([line!])).toBe(4);
  });

  it("keeps blank lines in the middle", () => {
    expect(text(parseAnsi("a\n\nb"))).toEqual(["a", "", "b"]);
  });
});

describe("applySgr", () => {
  it("does not mutate the style it is given", () => {
    const base = { fg: 1 };
    const next = applySgr(base, "1");
    expect(base).toEqual({ fg: 1 });
    expect(next).toEqual({ fg: 1, bold: true });
  });

  it("ignores broken extended color codes", () => {
    expect(applySgr({}, "38;5")).toEqual({});
    expect(applySgr({}, "38;2;1;2")).toEqual({});
  });
});

describe("stripAnsi", () => {
  it("removes every escape sequence", () => {
    expect(stripAnsi(`${ESC}[1;32m✔${ESC}[0m ${ESC}]0;t\u0007ok`)).toBe("✔ ok");
  });
});
