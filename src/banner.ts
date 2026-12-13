/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { SANS_FONT, el, escapeXml, estimateSansWidth, num, shortHash, svgDocument } from "./svg.js";
import { getGraphicTheme, type GraphicTheme } from "./themes.js";

export type BannerPattern = "grid" | "dots" | "waves" | "none";

export interface BannerOptions {
  title: string;
  subtitle?: string;
  /** Small pills under the subtitle, e.g. ["zero deps", "CLI"]. */
  tags?: string[];
  /** Theme name or object. Default `aurora`. */
  theme?: string | GraphicTheme;
  /** Replaces the theme gradient. */
  colors?: string[];
  /** Default 1200. */
  width?: number;
  /** Default 300. */
  height?: number;
  /** Default `center`. */
  align?: "center" | "left";
  /** Background decoration. Default `grid`. */
  pattern?: BannerPattern;
  /** Accessible description. Default: title and subtitle. */
  alt?: string;
}

function fitFont(text: string, maxWidth: number, preferred: number, min: number, bold: boolean): number {
  const at1 = estimateSansWidth(text, 1, bold);
  if (at1 === 0) return preferred;
  return Math.max(min, Math.min(preferred, Math.floor(maxWidth / at1)));
}

function patternDefs(id: string, pattern: BannerPattern, color: string): string {
  if (pattern === "grid") {
    return el(
      "pattern",
      { id: `${id}p`, width: 32, height: 32, patternUnits: "userSpaceOnUse" },
      el("path", { d: "M32 0H0V32", fill: "none", stroke: color, "stroke-opacity": 0.07, "stroke-width": 1 }),
    );
  }
  if (pattern === "dots") {
    return el(
      "pattern",
      { id: `${id}p`, width: 22, height: 22, patternUnits: "userSpaceOnUse" },
      el("circle", { cx: 2, cy: 2, r: 1.4, fill: color, "fill-opacity": 0.13 }),
    );
  }
  return "";
}

function waves(width: number, height: number, color: string): string {
  let out = "";
  for (let i = 0; i < 3; i++) {
    const base = height * (0.62 + i * 0.12);
    const amp = height * (0.06 - i * 0.012);
    const d = `M0 ${num(base)} C${num(width * 0.25)} ${num(base - amp * 2)} ${num(width * 0.5)} ${num(base + amp * 2)} ${num(width)} ${num(base - amp)} V${num(height)} H0 Z`;
    out += el("path", { d, fill: color, "fill-opacity": 0.05 + i * 0.02 });
  }
  return out;
}

/**
 * Draws a header banner with a gradient background, title, subtitle and tags.
 */
export function renderBanner(options: BannerOptions): string {
  if (!options.title) throw new Error("renderBanner: title is required");
  const theme = getGraphicTheme(options.theme);
  const width = options.width ?? 1200;
  const height = options.height ?? 300;
  const align = options.align ?? "center";
  const pattern = options.pattern ?? "grid";
  const stops = options.colors && options.colors.length > 0 ? options.colors : theme.gradient;
  const id = `b${shortHash(options.title + (options.subtitle ?? "") + stops.join())}`;

  const padX = width * 0.07;
  const textWidth = width - padX * 2;
  const titleSize = fitFont(options.title, textWidth, Math.round(height * 0.22), 18, true);
  const subtitleSize = options.subtitle ? fitFont(options.subtitle, textWidth, Math.round(titleSize * 0.38), 12, false) : 0;
  const tags = (options.tags ?? []).filter(Boolean);
  const tagSize = Math.max(11, Math.round(height * 0.05));
  const tagH = tagSize * 2;

  const blockH =
    titleSize + (subtitleSize ? subtitleSize * 0.9 + titleSize * 0.35 : 0) + (tags.length ? tagH + titleSize * 0.45 : 0);
  let y = (height - blockH) / 2;
  const x = align === "center" ? width / 2 : padX;
  const anchor = align === "center" ? "middle" : "start";

  const gradient = el(
    "linearGradient",
    { id: `${id}g`, x1: 0, y1: 0, x2: 1, y2: 1 },
    stops.map((c, i) => el("stop", { offset: stops.length === 1 ? 0 : i / (stops.length - 1), "stop-color": c })).join(""),
  );
  const glow = el(
    "radialGradient",
    { id: `${id}r`, cx: 0.85, cy: 0.1, r: 0.6 },
    el("stop", { offset: 0, "stop-color": theme.accent, "stop-opacity": 0.35 }) +
      el("stop", { offset: 1, "stop-color": theme.accent, "stop-opacity": 0 }),
  );
  const clip = el("clipPath", { id: `${id}c` }, el("rect", { width, height, rx: 16 }));

  let art = el("rect", { width, height, fill: `url(#${id}g)` });
  art += el("rect", { width, height, fill: `url(#${id}r)` });
  if (pattern === "grid" || pattern === "dots") art += el("rect", { width, height, fill: `url(#${id}p)` });
  if (pattern === "waves") art += waves(width, height, theme.text);

  let text = "";
  y += titleSize * 0.82;
  text += el(
    "text",
    { x, y, "text-anchor": anchor, "font-size": titleSize, "font-weight": 800, fill: theme.text, "letter-spacing": -0.5 },
    escapeXml(options.title),
  );
  if (options.subtitle) {
    y += titleSize * 0.35 + subtitleSize;
    text += el(
      "text",
      { x, y, "text-anchor": anchor, "font-size": subtitleSize, fill: theme.subtext },
      escapeXml(options.subtitle),
    );
  }
  if (tags.length > 0) {
    y += titleSize * 0.45;
    const gap = tagSize * 0.7;
    const widths = tags.map((t) => estimateSansWidth(t, tagSize, true) + tagSize * 1.8);
    const rowW = widths.reduce((a, b) => a + b, 0) + gap * (tags.length - 1);
    let tx = align === "center" ? (width - rowW) / 2 : padX;
    tags.forEach((tag, i) => {
      const w = widths[i]!;
      text += el("rect", {
        x: tx,
        y,
        width: w,
        height: tagH,
        rx: tagH / 2,
        fill: theme.text,
        "fill-opacity": 0.12,
        stroke: theme.text,
        "stroke-opacity": 0.28,
      });
      text += el(
        "text",
        { x: tx + w / 2, y: y + tagH / 2 + tagSize * 0.36, "text-anchor": "middle", "font-size": tagSize, "font-weight": 600, fill: theme.text },
        escapeXml(tag),
      );
      tx += w + gap;
    });
  }

  return svgDocument({
    width,
    height,
    title: options.alt ?? [options.title, options.subtitle].filter(Boolean).join(": "),
    style: `text{font-family:${SANS_FONT}}`,
    defs: gradient + glow + clip + patternDefs(id, pattern, theme.text),
    body: `<g clip-path="url(#${id}c)">${art}</g>${text}`,
  });
}
