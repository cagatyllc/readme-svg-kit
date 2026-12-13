/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { listFlag, numberFlag, parseArgs, type ParsedArgs } from "./args.js";
import { renderBanner, type BannerPattern } from "./banner.js";
import { buildFromConfig } from "./build.js";
import { parseStat, renderCard } from "./card.js";
import { runCommand } from "./run.js";
import { renderTerminal, type WindowChrome } from "./terminal.js";
import { GRAPHIC_THEMES, TERMINAL_THEMES } from "./themes.js";

export interface CliIO {
  stdout: { write(chunk: string): unknown };
  stderr: { write(chunk: string): unknown };
  /** Returns piped stdin, or undefined when stdin is a terminal. */
  readStdin?: () => Promise<string | undefined>;
  cwd?: string;
}

const HELP = `readme-svg: draw terminal demos, banners and stat cards as SVG for your README

Usage
  readme-svg term [options] -- <command...>   run a command and draw its output
  readme-svg term [options] --text "..."     draw given text (escape codes are fine)
  some-cmd | readme-svg term [options]       draw piped input
  readme-svg banner --title "..." [options]  draw a header banner
  readme-svg card --title "..." --stat "Tests=64" [--stat ...]
  readme-svg build [readme-svg.json] [--check]
  readme-svg themes

Common options
  -o, --out <file>      write to a file instead of stdout
  -t, --theme <name>    see "readme-svg themes"
      --alt <text>      accessible description

term
      --title <text>    window title
      --command <text>  command to show (default: the one that ran)
      --prompt <text>   prompt symbol, default "$"
      --chrome <kind>   mac | windows | none
      --cols <n>        wrap width in columns
      --max-lines <n>   cut long output, default 60
      --font-size <px>  default 14
      --animate         type the command and print lines one by one
      --no-loop         play the animation once
      --speed <ms>      typing speed per character, default 55
      --hold <ms>       pause before the loop restarts, default 3500
      --cwd <dir>       working directory for the command
      --timeout <ms>    kill the command after this long, default 60000
      --file <path>     read output from a file
      --fail            exit with the command's exit code if it fails

banner
      --subtitle <text>  --tags a,b,c  --colors "#hex,#hex"
      --width <px>  --height <px>  --align center|left  --pattern grid|dots|waves|none

card
      --subtitle <text>  --stat "Label=value" (repeat)  --columns <n>  --width <px>

build
      --check           don't write; exit 1 if any image is out of date

Docs: https://github.com/cagatyllc/readme-svg-kit
`;

function version(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version?: string };
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

async function emit(svg: string, flags: ParsedArgs["flags"], io: CliIO): Promise<void> {
  const out = flags.out;
  if (typeof out !== "string") {
    io.stdout.write(svg);
    return;
  }
  const target = resolve(io.cwd ?? process.cwd(), out);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, svg);
  const kb = (Buffer.byteLength(svg) / 1024).toFixed(1);
  io.stderr.write(`✔ ${relative(io.cwd ?? process.cwd(), target) || target} (${kb} KB)\n`);
}

const COMMON = { string: ["out", "theme", "alt"], boolean: ["help"], alias: { o: "out", t: "theme", h: "help" } };

async function term(argv: string[], io: CliIO): Promise<number> {
  const args = parseArgs(argv, {
    string: [
      ...COMMON.string,
      "title", "command", "prompt", "chrome", "cols", "max-lines", "font-size",
      "speed", "hold", "line-delay", "cwd", "timeout", "file", "text",
    ],
    boolean: [...COMMON.boolean, "animate", "loop", "final-prompt", "fail"],
    alias: COMMON.alias,
  });
  const f = args.flags;
  if (f.help) {
    io.stdout.write(HELP);
    return 0;
  }
  const chrome = f.chrome as string | undefined;
  if (chrome !== undefined && !["mac", "windows", "none"].includes(chrome)) {
    throw new Error(`--chrome must be mac, windows or none`);
  }

  const cwd = resolve(io.cwd ?? process.cwd(), typeof f.cwd === "string" ? f.cwd : ".");
  let output: string | undefined;
  let ran: string | undefined;
  let exitCode = 0;

  const toRun = [...args.positionals, ...args.rest].join(" ").trim();
  if (typeof f.text === "string") output = f.text.replace(/\\n/g, "\n").replace(/\\e|\\x1b|\\u001b/g, "\u001b");
  else if (typeof f.file === "string") output = await readFile(resolve(cwd, f.file), "utf8");
  else if (toRun) {
    ran = toRun;
    const result = await runCommand(toRun, { cwd, timeout: numberFlag(f, "timeout"), cols: numberFlag(f, "cols") });
    if (result.timedOut) io.stderr.write(`! "${toRun}" timed out; drawing what it printed so far\n`);
    else if (result.exitCode !== 0) io.stderr.write(`! "${toRun}" exited with code ${result.exitCode}\n`);
    exitCode = result.exitCode ?? 1;
    output = result.output;
  } else {
    output = await io.readStdin?.();
  }
  if (output === undefined) {
    throw new Error('Nothing to draw. Pass a command after "--", or use --text, --file or a pipe.');
  }

  const svg = renderTerminal({
    output,
    command: typeof f.command === "string" ? f.command : ran,
    prompt: f.prompt as string | undefined,
    title: f.title as string | undefined,
    theme: f.theme as string | undefined,
    chrome: chrome as WindowChrome | undefined,
    cols: numberFlag(f, "cols"),
    maxLines: numberFlag(f, "max-lines"),
    fontSize: numberFlag(f, "font-size"),
    animate: f.animate === true,
    loop: f.loop as boolean | undefined,
    typingSpeed: numberFlag(f, "speed"),
    lineDelay: numberFlag(f, "line-delay"),
    hold: numberFlag(f, "hold"),
    finalPrompt: f["final-prompt"] as boolean | undefined,
    alt: f.alt as string | undefined,
  });
  await emit(svg, f, io);
  return f.fail === true && exitCode !== 0 ? exitCode : 0;
}

async function banner(argv: string[], io: CliIO): Promise<number> {
  const { flags: f } = parseArgs(argv, {
    string: [...COMMON.string, "title", "subtitle", "tags", "colors", "width", "height", "align", "pattern"],
    boolean: COMMON.boolean,
    alias: COMMON.alias,
  });
  if (f.help) {
    io.stdout.write(HELP);
    return 0;
  }
  if (typeof f.title !== "string") throw new Error("banner needs --title");
  const align = f.align as string | undefined;
  if (align !== undefined && align !== "center" && align !== "left") throw new Error("--align must be center or left");
  const pattern = f.pattern as string | undefined;
  if (pattern !== undefined && !["grid", "dots", "waves", "none"].includes(pattern)) {
    throw new Error("--pattern must be grid, dots, waves or none");
  }
  const svg = renderBanner({
    title: f.title,
    subtitle: f.subtitle as string | undefined,
    tags: listFlag(f, "tags"),
    colors: listFlag(f, "colors"),
    theme: f.theme as string | undefined,
    width: numberFlag(f, "width"),
    height: numberFlag(f, "height"),
    align: align as "center" | "left" | undefined,
    pattern: pattern as BannerPattern | undefined,
    alt: f.alt as string | undefined,
  });
  await emit(svg, f, io);
  return 0;
}

async function card(argv: string[], io: CliIO): Promise<number> {
  const { flags: f } = parseArgs(argv, {
    string: [...COMMON.string, "title", "subtitle", "columns", "width"],
    multiple: ["stat"],
    boolean: COMMON.boolean,
    alias: COMMON.alias,
  });
  if (f.help) {
    io.stdout.write(HELP);
    return 0;
  }
  if (typeof f.title !== "string") throw new Error("card needs --title");
  const stats = ((f.stat as string[] | undefined) ?? []).map(parseStat);
  if (stats.length === 0) throw new Error('card needs at least one --stat "Label=value"');
  const svg = renderCard({
    title: f.title,
    subtitle: f.subtitle as string | undefined,
    stats,
    theme: f.theme as string | undefined,
    columns: numberFlag(f, "columns"),
    width: numberFlag(f, "width"),
    alt: f.alt as string | undefined,
  });
  await emit(svg, f, io);
  return 0;
}

async function build(argv: string[], io: CliIO): Promise<number> {
  const { flags: f, positionals } = parseArgs(argv, { boolean: ["check", "help"], alias: { h: "help" } });
  if (f.help) {
    io.stdout.write(HELP);
    return 0;
  }
  const base = io.cwd ?? process.cwd();
  const configPath = resolve(base, positionals[0] ?? "readme-svg.json");
  const results = await buildFromConfig(configPath, {
    check: f.check === true,
    onImage: (r) => {
      const mark = r.status === "outdated" ? "✘" : r.status === "written" ? "✔" : "·";
      io.stderr.write(`${mark} ${relative(base, r.out)} ${r.status}\n`);
    },
  });
  const outdated = results.filter((r) => r.status === "outdated").length;
  if (outdated > 0) {
    io.stderr.write(`${outdated} image${outdated === 1 ? " is" : "s are"} out of date. Run "readme-svg build" to update.\n`);
    return 1;
  }
  return 0;
}

function themes(io: CliIO): number {
  io.stdout.write(`Terminal themes (term):\n  ${Object.keys(TERMINAL_THEMES).join(", ")}\n`);
  io.stdout.write(`Graphic themes (banner, card):\n  ${Object.keys(GRAPHIC_THEMES).join(", ")}\n`);
  return 0;
}

/**
 * Entry point. Returns the exit code instead of exiting, which keeps it
 * easy to test.
 */
export async function main(argv: string[], io: CliIO): Promise<number> {
  const [command, ...rest] = argv;
  try {
    switch (command) {
      case "term":
      case "terminal":
      case "run":
        return await term(rest, io);
      case "banner":
        return await banner(rest, io);
      case "card":
        return await card(rest, io);
      case "build":
        return await build(rest, io);
      case "themes":
        return themes(io);
      case "-v":
      case "--version":
        io.stdout.write(`${version()}\n`);
        return 0;
      case undefined:
      case "-h":
      case "--help":
      case "help":
        io.stdout.write(HELP);
        return 0;
      default:
        io.stderr.write(`Unknown command "${command}". Try "readme-svg --help".\n`);
        return 2;
    }
  } catch (err) {
    io.stderr.write(`readme-svg: ${err instanceof Error ? err.message : String(err)}\n`);
    return 1;
  }
}
