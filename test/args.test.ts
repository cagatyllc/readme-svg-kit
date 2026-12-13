/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { describe, expect, it } from "vitest";
import { listFlag, numberFlag, parseArgs } from "../src/args.js";

const spec = { string: ["out", "title"], boolean: ["animate", "loop"], multiple: ["stat"], alias: { o: "out" } };

describe("parseArgs", () => {
  it("reads values in both --name value and --name=value form", () => {
    const { flags } = parseArgs(["--title", "Hello", "--out=a.svg"], spec);
    expect(flags).toEqual({ title: "Hello", out: "a.svg" });
  });

  it("supports short aliases, booleans and --no-", () => {
    const { flags } = parseArgs(["-o", "x.svg", "--animate", "--no-loop"], spec);
    expect(flags).toEqual({ out: "x.svg", animate: true, loop: false });
  });

  it("collects repeated flags", () => {
    expect(parseArgs(["--stat", "a=1", "--stat", "b=2"], spec).flags.stat).toEqual(["a=1", "b=2"]);
  });

  it("keeps everything after -- untouched", () => {
    const parsed = parseArgs(["--animate", "--", "ls", "-la", "--color"], spec);
    expect(parsed.rest).toEqual(["ls", "-la", "--color"]);
    expect(parsed.flags).toEqual({ animate: true });
  });

  it("rejects unknown flags and missing values", () => {
    expect(() => parseArgs(["--titel", "x"], spec)).toThrow(/Unknown option: --titel/);
    expect(() => parseArgs(["-x"], spec)).toThrow(/Unknown option/);
    expect(() => parseArgs(["--title"], spec)).toThrow(/needs a value/);
    expect(() => parseArgs(["--animate=yes"], spec)).toThrow(/does not take a value/);
  });

  it("collects positionals", () => {
    expect(parseArgs(["build", "conf.json"], spec).positionals).toEqual(["build", "conf.json"]);
  });
});

describe("numberFlag and listFlag", () => {
  it("parses numbers and complains about junk", () => {
    expect(numberFlag({ cols: "80" }, "cols")).toBe(80);
    expect(numberFlag({}, "cols")).toBeUndefined();
    expect(() => numberFlag({ cols: "wide" }, "cols")).toThrow(/must be a number/);
  });

  it("splits comma lists", () => {
    expect(listFlag({ tags: "a, b,,c" }, "tags")).toEqual(["a", "b", "c"]);
  });
});
