/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

export { applySgr, measureLines, parseAnsi, stripAnsi } from "./ansi.js";
export type { Color, Line, ParseOptions, Span, Style } from "./ansi.js";

export { renderTerminal, wrapLines } from "./terminal.js";
export type { TerminalOptions, WindowChrome } from "./terminal.js";

export { renderBanner } from "./banner.js";
export type { BannerOptions, BannerPattern } from "./banner.js";

export { parseStat, renderCard } from "./card.js";
export type { CardOptions, Stat } from "./card.js";

export { runCommand } from "./run.js";
export type { RunOptions, RunResult } from "./run.js";

export { buildFromConfig } from "./build.js";
export type { BuildConfig, BuildOptions, BuildResult, ImageSpec } from "./build.js";

export {
  GRAPHIC_THEMES,
  TERMINAL_THEMES,
  getGraphicTheme,
  getTerminalTheme,
  resolveColor,
} from "./themes.js";
export type { GraphicTheme, GraphicThemeName, TerminalTheme, TerminalThemeName } from "./themes.js";

export { graphemeWidth, stringWidth } from "./width.js";
export { escapeXml } from "./svg.js";
