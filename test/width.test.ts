/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { describe, expect, it } from "vitest";
import { graphemeWidth, graphemes, stringWidth } from "../src/width.js";

describe("stringWidth", () => {
  it("counts ASCII and Turkish letters as one column each", () => {
    expect(stringWidth("hello")).toBe(5);
    expect(stringWidth("Çağatay İŞÖ")).toBe(11);
  });

  it("counts CJK and fullwidth characters as two", () => {
    expect(stringWidth("日本語")).toBe(6);
    expect(stringWidth("한국")).toBe(4);
    expect(stringWidth("ＡＢ")).toBe(4);
  });

  it("counts emoji, including joined ones, as two", () => {
    expect(stringWidth("🎉")).toBe(2);
    expect(stringWidth("👩‍💻")).toBe(2);
    expect(stringWidth("🇹🇷")).toBe(2);
    expect(stringWidth("❤️")).toBe(2);
  });

  it("keeps text-style symbols narrow", () => {
    expect(stringWidth("✔ ✗ → │")).toBe(7);
  });

  it("ignores combining marks", () => {
    expect(stringWidth("é")).toBe(1);
    expect(graphemes("éx")).toEqual(["é", "x"]);
  });

  it("gives control characters no width", () => {
    expect(graphemeWidth("\u0007")).toBe(0);
    expect(graphemeWidth("")).toBe(0);
  });
});
