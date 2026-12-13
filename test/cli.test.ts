/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildFromConfig } from "../src/build.js";
import { main } from "../src/cli.js";
import { runCommand } from "../src/run.js";
import { expectValidSvg } from "./helpers.js";

function fakeIO(stdin?: string, cwd?: string) {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: {
      stdout: { write: (s: string) => out.push(s) },
      stderr: { write: (s: string) => err.push(s) },
      readStdin: async () => stdin,
      cwd,
    },
    out: () => out.join(""),
    err: () => err.join(""),
  };
}

const node = JSON.stringify(process.execPath);

describe("runCommand", () => {
  it("captures colored output from a real process", async () => {
    const result = await runCommand(`${node} -e "process.stdout.write('\\x1b[32mok\\x1b[0m')"`);
    expect(result.exitCode).toBe(0);
    expect(result.output).toBe("\u001b[32mok\u001b[0m");
  });

  it("asks programs for color", async () => {
    const result = await runCommand(`${node} -e "console.log(process.env.FORCE_COLOR)"`);
    expect(result.output.trim()).toBe("1");
  });

  it("reports the exit code and stderr", async () => {
    const result = await runCommand(`${node} -e "console.error('boom'); process.exit(3)"`);
    expect(result.exitCode).toBe(3);
    expect(result.output).toContain("boom");
  });

  it("stops a command that runs too long", async () => {
    const result = await runCommand(`${node} -e "setTimeout(() => {}, 10000)"`, { timeout: 200 });
    expect(result.timedOut).toBe(true);
  });
});

describe("cli", () => {
  it("prints help with no arguments", async () => {
    const t = fakeIO();
    expect(await main([], t.io)).toBe(0);
    expect(t.out()).toContain("readme-svg term");
  });

  it("draws --text to stdout", async () => {
    const t = fakeIO();
    expect(await main(["term", "--text", "\\e[1mhello\\nworld", "--theme", "nord"], t.io)).toBe(0);
    expectValidSvg(t.out());
    expect(t.out()).toMatch(/font-weight="bold"[^>]*>hello</);
    expect(t.out()).toContain(">world<");
  });

  it("draws piped input", async () => {
    const t = fakeIO("from a pipe");
    expect(await main(["term"], t.io)).toBe(0);
    expect(t.out()).toContain("from a pipe");
  });

  it("runs the command after -- and shows it on the prompt line", async () => {
    const t = fakeIO();
    const code = await main(["term", "--", process.execPath, "-e", "\"console.log('from child')\""], t.io);
    expect(code).toBe(0);
    expect(t.out()).toContain("from child");
    expect(t.out()).toContain("console.log");
  });

  it("passes a failing exit code through only with --fail", async () => {
    const failing = ["--", process.execPath, "-e", "\"process.exit(4)\""];
    const a = fakeIO();
    expect(await main(["term", ...failing], a.io)).toBe(0);
    expect(a.err()).toContain("exited with code 4");
    const b = fakeIO();
    expect(await main(["term", "--fail", ...failing], b.io)).toBe(4);
  });

  it("writes banner and card files with -o", async () => {
    const dir = await mkdtemp(join(tmpdir(), "readme-svg-"));
    const t = fakeIO(undefined, dir);
    expect(await main(["banner", "--title", "Hi", "--tags", "a,b", "-o", "out/banner.svg"], t.io)).toBe(0);
    expect(await main(["card", "--title", "Numbers", "--stat", "Stars=9", "--stat", "Forks=2", "-o", "card.svg"], t.io)).toBe(0);
    expectValidSvg(await readFile(join(dir, "out/banner.svg"), "utf8"));
    expect(await readFile(join(dir, "card.svg"), "utf8")).toContain(">FORKS<");
    expect(t.err()).toContain("✔ out/banner.svg");
  });

  it("explains what is wrong instead of throwing", async () => {
    const t = fakeIO();
    expect(await main(["card", "--title", "x"], t.io)).toBe(1);
    expect(t.err()).toContain("at least one --stat");
    expect(await main(["term", "--chrome", "linux", "--text", "x"], t.io)).toBe(1);
    expect(await main(["dance"], t.io)).toBe(2);
  });

  it("lists themes", async () => {
    const t = fakeIO();
    await main(["themes"], t.io);
    expect(t.out()).toContain("dracula");
    expect(t.out()).toContain("aurora");
  });
});

describe("build", () => {
  async function project() {
    const dir = await mkdtemp(join(tmpdir(), "readme-svg-build-"));
    await writeFile(
      join(dir, "readme-svg.json"),
      JSON.stringify({
        outDir: "assets",
        defaults: { terminal: { theme: "monokai" } },
        images: [
          { type: "banner", out: "banner.svg", title: "Proj" },
          { type: "card", out: "card.svg", title: "Proj", stats: [{ label: "A", value: 1 }] },
          { type: "terminal", out: "demo.svg", run: `${node} -e "console.log('built')"`, command: "npm start" },
          { type: "terminal", out: "text.svg", output: "static text" },
        ],
      }),
    );
    return dir;
  }

  it("renders every image and applies defaults", async () => {
    const dir = await project();
    const results = await buildFromConfig(join(dir, "readme-svg.json"));
    expect(results.map((r) => r.status)).toEqual(["written", "written", "written", "written"]);
    const demo = await readFile(join(dir, "assets/demo.svg"), "utf8");
    expect(demo).toContain("built");
    expect(demo).toContain("npm start");
    expect(demo).toContain("#272822");
  });

  it("--check passes when nothing changed and fails when something did", async () => {
    const dir = await project();
    const config = join(dir, "readme-svg.json");
    await buildFromConfig(config);
    const t = fakeIO(undefined, dir);
    expect(await main(["build", "--check"], t.io)).toBe(0);
    await writeFile(join(dir, "assets/banner.svg"), "<svg/>");
    expect(await main(["build", "--check"], t.io)).toBe(1);
    expect(t.err()).toContain("1 image is out of date");
    expect(await readFile(join(dir, "assets/banner.svg"), "utf8")).toBe("<svg/>");
  });

  it("rejects a config without images", async () => {
    const dir = await mkdtemp(join(tmpdir(), "readme-svg-bad-"));
    await writeFile(join(dir, "c.json"), JSON.stringify({ images: [{ type: "gif", out: "x" }] }));
    await expect(buildFromConfig(join(dir, "c.json"))).rejects.toThrow(/terminal/);
  });
});
