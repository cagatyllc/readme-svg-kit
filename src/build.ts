/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { renderBanner, type BannerOptions } from "./banner.js";
import { renderCard, type CardOptions } from "./card.js";
import { runCommand } from "./run.js";
import { renderTerminal, type TerminalOptions } from "./terminal.js";

export type TerminalImage = { type: "terminal"; out: string; run?: string; file?: string; cwd?: string; timeout?: number } & Partial<TerminalOptions>;
export type BannerImage = { type: "banner"; out: string } & BannerOptions;
export type CardImage = { type: "card"; out: string } & CardOptions;
export type ImageSpec = TerminalImage | BannerImage | CardImage;

export interface BuildConfig {
  /** Where images go, relative to the config file. Default `.` */
  outDir?: string;
  /** Options applied to every image of that type. */
  defaults?: {
    terminal?: Partial<TerminalOptions>;
    banner?: Partial<BannerOptions>;
    card?: Partial<CardOptions>;
  };
  images: ImageSpec[];
}

export interface BuildResult {
  out: string;
  status: "written" | "unchanged" | "outdated";
}

export interface BuildOptions {
  /** Compare instead of writing. Images that would change are reported as `outdated`. */
  check?: boolean;
  /** Called after each image. */
  onImage?: (result: BuildResult) => void;
}

function assertConfig(value: unknown): asserts value is BuildConfig {
  if (!value || typeof value !== "object" || !Array.isArray((value as BuildConfig).images)) {
    throw new Error('Config must be an object with an "images" array.');
  }
  (value as BuildConfig).images.forEach((img, i) => {
    if (!img || typeof img !== "object") throw new Error(`images[${i}] is not an object.`);
    if (!["terminal", "banner", "card"].includes(img.type)) {
      throw new Error(`images[${i}].type must be "terminal", "banner" or "card".`);
    }
    if (typeof img.out !== "string" || img.out === "") throw new Error(`images[${i}].out is missing.`);
  });
}

async function renderImage(spec: ImageSpec, config: BuildConfig, baseDir: string): Promise<string> {
  if (spec.type === "banner") {
    const { type: _t, out: _o, ...rest } = spec;
    return renderBanner({ ...config.defaults?.banner, ...rest });
  }
  if (spec.type === "card") {
    const { type: _t, out: _o, ...rest } = spec;
    return renderCard({ ...config.defaults?.card, ...rest });
  }

  const { type: _t, out: _o, run, file, cwd, timeout, ...rest } = spec;
  let output = rest.output;
  if (output === undefined && file) output = await readFile(resolve(baseDir, file), "utf8");
  const toRun = run ?? (output === undefined ? rest.command : undefined);
  if (output === undefined) {
    if (!toRun) throw new Error(`"${spec.out}": give one of "command", "run", "output" or "file".`);
    const result = await runCommand(toRun, {
      cwd: resolve(baseDir, cwd ?? "."),
      timeout,
      cols: rest.cols ?? config.defaults?.terminal?.cols,
    });
    if (result.timedOut) throw new Error(`"${spec.out}": "${toRun}" timed out.`);
    output = result.output;
  }
  const command = rest.command ?? toRun;
  return renderTerminal({ ...config.defaults?.terminal, ...rest, command, output });
}

/**
 * Renders every image listed in a config file. Paths in the file are
 * relative to the file itself, so it works the same from any directory.
 */
export async function buildFromConfig(configPath: string, options: BuildOptions = {}): Promise<BuildResult[]> {
  const fullPath = resolve(configPath);
  const baseDir = dirname(fullPath);
  const config: unknown = JSON.parse(await readFile(fullPath, "utf8"));
  assertConfig(config);

  const outDir = resolve(baseDir, config.outDir ?? ".");
  const results: BuildResult[] = [];
  for (const spec of config.images) {
    const svg = await renderImage(spec, config, baseDir);
    const target = resolve(outDir, spec.out);
    const existing = await readFile(target, "utf8").catch(() => undefined);
    let status: BuildResult["status"];
    if (existing === svg) status = "unchanged";
    else if (options.check) status = "outdated";
    else {
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, svg);
      status = "written";
    }
    const result = { out: target, status };
    results.push(result);
    options.onImage?.(result);
  }
  return results;
}
