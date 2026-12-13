/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { SANS_FONT, el, escapeXml, estimateSansWidth, shortHash, svgDocument } from "./svg.js";
import { getGraphicTheme, type GraphicTheme } from "./themes.js";

export interface Stat {
  label: string;
  value: string | number;
  /** Overrides the theme accent for this value. */
  color?: string;
}

export interface CardOptions {
  title: string;
  subtitle?: string;
  stats: Stat[];
  /** Theme name or object. Default `midnight`. */
  theme?: string | GraphicTheme;
  /** Tiles per row. Default: all in one row, up to 4. */
  columns?: number;
  /** Total width in px. Default: sized to the tiles. */
  width?: number;
  alt?: string;
}

/**
 * Parses `"Tests=64"` or `"Tests: 64"` into a stat. Handy for CLI flags.
 */
export function parseStat(input: string): Stat {
  const match = /^\s*([^=:]+?)\s*[=:]\s*(.+?)\s*$/.exec(input);
  if (!match) throw new Error(`Cannot read stat "${input}". Use label=value, e.g. "Tests=64".`);
  return { label: match[1]!, value: match[2]! };
}

/**
 * Draws a card with a title and a row (or grid) of numbers.
 */
export function renderCard(options: CardOptions): string {
  if (!options.title) throw new Error("renderCard: title is required");
  const theme = getGraphicTheme(options.theme ?? "midnight");
  const stats = options.stats;
  const columns = Math.max(1, Math.min(options.columns ?? Math.min(4, stats.length || 1), Math.max(1, stats.length)));
  const pad = 24;
  const gap = 12;
  const tileH = 86;

  const widest = stats.reduce(
    (w, s) => Math.max(w, estimateSansWidth(String(s.value), 28, true), estimateSansWidth(s.label.toUpperCase(), 12) * 1.12),
    0,
  );
  const tileMin = Math.max(130, widest + 32);
  const headerW = estimateSansWidth(options.title, 20, true) + pad * 2;
  const width = options.width ?? Math.ceil(Math.max(headerW, pad * 2 + columns * tileMin + gap * (columns - 1), 360));
  const tileW = (width - pad * 2 - gap * (columns - 1)) / columns;
  const rows = Math.ceil(stats.length / columns);
  const headerH = options.subtitle ? 74 : 56;
  const height = Math.ceil(headerH + rows * tileH + Math.max(0, rows - 1) * gap + pad * 0.9);
  const id = `c${shortHash(options.title + stats.map((s) => s.label + s.value).join())}`;

  const defs = el(
    "linearGradient",
    { id: `${id}g`, x1: 0, y1: 0, x2: 1, y2: 0 },
    el("stop", { offset: 0, "stop-color": theme.accent }) +
      el("stop", { offset: 1, "stop-color": theme.accent, "stop-opacity": 0.15 }),
  );

  let body = el("rect", {
    x: 0.5,
    y: 0.5,
    width: width - 1,
    height: height - 1,
    rx: 12,
    fill: theme.surface,
    stroke: theme.border,
  });
  body += el("rect", { x: 1, y: 1, width: width - 2, height: 4, rx: 2, fill: `url(#${id}g)` });
  body += el("text", { x: pad, y: 38, "font-size": 20, "font-weight": 700, fill: theme.text }, escapeXml(options.title));
  if (options.subtitle) {
    body += el("text", { x: pad, y: 60, "font-size": 13, fill: theme.subtext }, escapeXml(options.subtitle));
  }

  stats.forEach((stat, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const x = pad + col * (tileW + gap);
    const y = headerH + row * (tileH + gap);
    body += el("rect", {
      x,
      y,
      width: tileW,
      height: tileH,
      rx: 10,
      fill: theme.text,
      "fill-opacity": 0.04,
      stroke: theme.border,
    });
    body += el(
      "text",
      { x: x + 16, y: y + 44, "font-size": 28, "font-weight": 700, fill: stat.color ?? theme.accent },
      escapeXml(String(stat.value)),
    );
    body += el(
      "text",
      { x: x + 16, y: y + 68, "font-size": 12, "font-weight": 600, "letter-spacing": 0.8, fill: theme.subtext },
      escapeXml(stat.label.toUpperCase()),
    );
  });

  return svgDocument({
    width,
    height,
    title: options.alt ?? `${options.title}: ${stats.map((s) => `${s.label} ${s.value}`).join(", ")}`,
    style: `text{font-family:${SANS_FONT}}`,
    defs,
    body,
  });
}
