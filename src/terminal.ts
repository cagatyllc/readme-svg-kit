/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { measureLines, parseAnsi, type Line, type Span, type Style } from "./ansi.js";
import { MONO_FONT, SANS_FONT, el, escapeXml, num, shortHash, svgDocument } from "./svg.js";
import { getTerminalTheme, resolveColor, type TerminalTheme } from "./themes.js";
import { graphemeWidth, graphemes, stringWidth } from "./width.js";

export type WindowChrome = "mac" | "windows" | "none";

export interface TerminalOptions {
  /** Raw program output, escape codes included. */
  output: string;
  /** Shown on the first line after the prompt. Leave out to show output only. */
  command?: string;
  /** Prompt symbol. Default `$`. */
  prompt?: string;
  /** Text in the title bar. */
  title?: string;
  /** Theme name or a full theme object. Default `github-dark`. */
  theme?: string | TerminalTheme;
  /** Window decoration. Default `mac`. */
  chrome?: WindowChrome;
  /** Wrap width in columns. Default: fit the content, between 40 and 100. */
  cols?: number;
  /** Longer output is cut and ends with a "more lines" note. Default 60. */
  maxLines?: number;
  /** Default 14. */
  fontSize?: number;
  /** Multiple of font size. Default 1.5. */
  lineHeight?: number;
  /** Inner padding in px. Default 20. */
  padding?: number;
  /** Type the command and print the output line by line. Default false. */
  animate?: boolean;
  /** Replay the animation forever. Default true. */
  loop?: boolean;
  /** Milliseconds per typed character. Default 55. */
  typingSpeed?: number;
  /** Milliseconds between output lines. Shrinks for long output. Default 90. */
  lineDelay?: number;
  /** How long the finished frame stays before the loop restarts. Default 3500. */
  hold?: number;
  /** Show a fresh prompt with a blinking cursor after the output. Default: on when animating with a command. */
  finalPrompt?: boolean;
  /** Accessible description. Default: the command, or "Terminal output". */
  alt?: string;
}

const MIN_COLS = 40;
const MAX_AUTO_COLS = 100;

/**
 * Breaks lines wider than `cols` the way a terminal would.
 * A wide character that does not fit at the end moves to the next row.
 */
export function wrapLines(lines: Line[], cols: number): Line[] {
  const out: Line[] = [];
  for (const line of lines) {
    if (measureLines([line]) <= cols) {
      out.push(line);
      continue;
    }
    let row: Line = [];
    let rowCol = 0;
    const flush = () => {
      out.push(row);
      row = [];
      rowCol = 0;
    };
    for (const span of line) {
      for (const g of graphemes(span.text)) {
        const w = graphemeWidth(g);
        if (rowCol + w > cols) flush();
        const last = row[row.length - 1];
        if (last && last.style === span.style && last.col + last.width === rowCol) {
          last.text += g;
          last.width += w;
        } else {
          row.push({ text: g, col: rowCol, width: w, style: span.style });
        }
        rowCol += w;
      }
    }
    if (row.length > 0) flush();
  }
  return out;
}

function truncate(text: string, maxWidth: number): string {
  if (stringWidth(text) <= maxWidth) return text;
  let out = "";
  let w = 0;
  for (const g of graphemes(text)) {
    const gw = graphemeWidth(g);
    if (w + gw > maxWidth - 1) break;
    out += g;
    w += gw;
  }
  return out + "…";
}

interface Metrics {
  fontSize: number;
  cw: number;
  lh: number;
  x0: number;
  y0: number;
}

function spanColors(style: Style, theme: TerminalTheme): { fg: string; bg?: string } {
  let fg = style.fg === undefined ? theme.foreground : resolveColor(style.fg, theme);
  let bg = style.bg === undefined ? undefined : resolveColor(style.bg, theme);
  if (style.inverse) {
    const swapped = bg ?? theme.background;
    bg = fg;
    fg = swapped;
  }
  return { fg, bg };
}

function renderRow(line: Line, rowIndex: number, m: Metrics, theme: TerminalTheme, cls?: string): string {
  const top = m.y0 + rowIndex * m.lh;
  const baseline = top + m.lh / 2 + m.fontSize * 0.35;
  let rects = "";
  let tspans = "";
  for (const span of line) {
    const { fg, bg } = spanColors(span.style, theme);
    const x = m.x0 + span.col * m.cw;
    const w = span.width * m.cw;
    if (bg) rects += el("rect", { x, y: top, width: w, height: m.lh, fill: bg });
    if (span.text.trim() === "") continue;
    const s = span.style;
    const decoration = [s.underline ? "underline" : "", s.strike ? "line-through" : ""].filter(Boolean).join(" ");
    tspans += el(
      "tspan",
      {
        x,
        fill: fg === theme.foreground ? undefined : fg,
        "font-weight": s.bold ? "bold" : undefined,
        "font-style": s.italic ? "italic" : undefined,
        "text-decoration": decoration || undefined,
        "fill-opacity": s.dim ? 0.6 : undefined,
        textLength: span.width > 1 ? w : undefined,
        lengthAdjust: span.width > 1 ? "spacingAndGlyphs" : undefined,
      },
      escapeXml(span.text),
    );
  }
  if (!rects && !tspans) return "";
  const text = tspans ? `<text y="${num(baseline)}">${tspans}</text>` : "";
  return cls ? `<g class="${cls}">${rects}${text}</g>` : rects + text;
}

function chromeMarkup(kind: WindowChrome, width: number, barH: number, title: string | undefined, theme: TerminalTheme): string {
  if (kind === "none") {
    return "";
  }
  const r = 10;
  let out = el("path", {
    d: `M0 ${r} a${r} ${r} 0 0 1 ${r} -${r} h${num(width - 2 * r)} a${r} ${r} 0 0 1 ${r} ${r} v${num(barH - r)} h-${num(width)} z`,
    fill: theme.chrome,
  });
  out += el("line", { x1: 0, y1: barH, x2: width, y2: barH, stroke: theme.muted, "stroke-opacity": 0.25 });
  const mid = barH / 2;
  if (kind === "mac") {
    ["#ff5f57", "#febc2e", "#28c840"].forEach((fill, i) => {
      out += el("circle", { cx: 20 + i * 20, cy: mid, r: 6, fill });
    });
  } else {
    const x = width - 22;
    const stroke = theme.muted;
    out += el("path", { d: `M${num(x - 4.5)} ${num(mid - 4.5)} l9 9 m0 -9 l-9 9`, stroke, "stroke-width": 1.2 });
    out += el("rect", { x: x - 40, y: mid - 4.5, width: 9, height: 9, fill: "none", stroke, "stroke-width": 1.2 });
    out += el("line", { x1: x - 80, y1: mid, x2: x - 71, y2: mid, stroke, "stroke-width": 1.2 });
  }
  if (title) {
    out += el(
      "text",
      {
        x: kind === "windows" ? 16 : width / 2,
        y: mid + 4.5,
        "text-anchor": kind === "windows" ? "start" : "middle",
        "font-family": SANS_FONT,
        "font-size": 13,
        fill: theme.muted,
      },
      escapeXml(title),
    );
  }
  return out;
}

const pct = (t: number, total: number) => `${num((t / total) * 100)}%`;

/**
 * Draws terminal output as an SVG window.
 *
 * @example
 * renderTerminal({ command: "npm test", output: rawOutput, theme: "dracula", animate: true })
 */
export function renderTerminal(options: TerminalOptions): string {
  const theme = getTerminalTheme(options.theme);
  const fontSize = options.fontSize ?? 14;
  const lineHeight = options.lineHeight ?? 1.5;
  const padding = options.padding ?? 20;
  const chrome = options.chrome ?? "mac";
  const prompt = options.prompt ?? "$";
  const animate = options.animate ?? false;
  const loop = options.loop ?? true;
  const hasCommand = options.command !== undefined && options.command !== "";
  const finalPrompt = options.finalPrompt ?? (animate && hasCommand);
  const maxLines = Math.max(1, options.maxLines ?? 60);

  let lines = parseAnsi(options.output);
  const promptWidth = stringWidth(prompt) + 1;
  const contentWidth = Math.max(measureLines(lines), hasCommand ? promptWidth + stringWidth(options.command!) : 0);
  const cols = Math.max(4, Math.round(options.cols ?? Math.min(MAX_AUTO_COLS, Math.max(MIN_COLS, contentWidth))));

  lines = wrapLines(lines, cols);
  if (lines.length > maxLines) {
    const hidden = lines.length - (maxLines - 1);
    lines = lines.slice(0, maxLines - 1);
    const note = `… ${hidden} more line${hidden === 1 ? "" : "s"}`;
    lines.push([{ text: note, col: 0, width: stringWidth(note), style: { dim: true, italic: true } }]);
  }

  const command = hasCommand ? truncate(options.command!, cols - promptWidth) : "";
  const cw = fontSize * 0.6;
  const lh = fontSize * lineHeight;
  const barH = chrome === "none" ? 0 : Math.round(fontSize * 2.6);
  const width = Math.ceil(padding * 2 + cols * cw);
  const rows = (hasCommand ? 1 : 0) + lines.length + (finalPrompt ? 1 : 0);
  const height = Math.ceil(barH + padding * 0.8 + Math.max(1, rows) * lh + padding);
  const m: Metrics = { fontSize, cw, lh, x0: padding, y0: barH + padding * 0.8 };

  const id = `t${shortHash(options.output + command + theme.name)}`;
  const promptColor = theme.palette[2] ?? theme.foreground;
  const promptSpan = (): Span => ({ text: prompt, col: 0, width: promptWidth - 1, style: { fg: promptColor, bold: true } });

  // Timeline, in ms.
  const typingSpeed = options.typingSpeed ?? 55;
  const startAt = hasCommand ? 500 : 300;
  const typedAt = hasCommand ? startAt + stringWidth(command) * typingSpeed : startAt;
  const outputAt = hasCommand ? typedAt + 350 : startAt;
  const lineDelay = Math.min(options.lineDelay ?? 90, lines.length > 1 ? 2400 / (lines.length - 1) : Infinity);
  const doneAt = outputAt + Math.max(0, lines.length - 1) * lineDelay + 250;
  const total = doneAt + (loop ? options.hold ?? 3500 : 0);
  const fadeAt = total - 400;

  const css: string[] = [`text{font-family:${MONO_FONT};font-size:${num(fontSize)}px;font-variant-ligatures:none;fill:${theme.foreground}}`];
  const reveal = (cls: string, at: number) => {
    if (!animate) return;
    const frames = loop
      ? `0%,${pct(at, total)}{opacity:0}${pct(at + 1, total)},${pct(fadeAt, total)}{opacity:1}100%{opacity:0}`
      : `0%,${pct(at, total)}{opacity:0}${pct(at + 1, total)},100%{opacity:1}`;
    css.push(`@keyframes ${cls}{${frames}}.${cls}{animation:${cls} ${num(total / 1000)}s linear ${loop ? "infinite" : "1 both"}}`);
  };

  let body = el("rect", {
    x: 0.5,
    y: 0.5,
    width: width - 1,
    height: height - 1,
    rx: 10,
    fill: theme.background,
    stroke: theme.muted,
    "stroke-opacity": 0.3,
  });
  body += chromeMarkup(chrome, width, barH, options.title, theme);

  let content = "";
  let row = 0;
  if (hasCommand) {
    const commandLine: Line = [
      promptSpan(),
      { text: command, col: promptWidth, width: stringWidth(command), style: {} },
    ];
    content += renderRow(commandLine, row, m, theme);
    if (animate) {
      const cmdX = m.x0 + promptWidth * cw;
      const cmdW = stringWidth(command) * cw;
      const steps = Math.max(1, stringWidth(command));
      const top = m.y0 + 0.5;
      const a = pct(startAt, total);
      const b = pct(typedAt, total);
      const typing = `0%,${a}{transform:translateX(0);animation-timing-function:steps(${steps},end)}${b},100%{transform:translateX(${num(cmdW)}px)}`;
      css.push(`@keyframes ${id}c{${typing}}.${id}c{animation:${id}c ${num(total / 1000)}s linear ${loop ? "infinite" : "1 both"}}`);
      css.push(
        `@keyframes ${id}k{0%,${pct(outputAt, total)}{opacity:1}${pct(outputAt + 1, total)},100%{opacity:0}}` +
          `.${id}k{animation:${id}k ${num(total / 1000)}s linear ${loop ? "infinite" : "1 both"}}`,
      );
      content += `<g class="${id}c ${id}cover">${el("rect", { x: cmdX, y: top, width: cmdW + cw, height: lh - 1, fill: theme.background })}</g>`;
      content += `<g class="${id}k ${id}cover"><g class="${id}c">${el("rect", { x: cmdX, y: top + lh * 0.12, width: cw, height: lh * 0.76, fill: theme.cursor })}</g></g>`;
    }
    row++;
  }

  lines.forEach((line, i) => {
    const cls = animate ? `${id}r${i}` : undefined;
    const markup = renderRow(line, row, m, theme, cls);
    if (markup && cls) reveal(cls, outputAt + i * lineDelay);
    content += markup;
    row++;
  });

  if (finalPrompt) {
    const cls = animate ? `${id}p` : undefined;
    if (cls) reveal(cls, doneAt);
    const cursorX = m.x0 + promptWidth * cw;
    const cursor = el("rect", {
      class: animate ? `${id}b` : undefined,
      x: cursorX,
      y: m.y0 + row * lh + lh * 0.12,
      width: cw,
      height: lh * 0.76,
      fill: theme.cursor,
    });
    if (animate) css.push(`@keyframes ${id}b{50%{opacity:0}}.${id}b{animation:${id}b 1.1s steps(1) infinite}`);
    const markup = renderRow([promptSpan()], row, m, theme) + cursor;
    content += cls ? `<g class="${cls}">${markup}</g>` : markup;
  }

  if (animate) {
    css.push(`@media (prefers-reduced-motion:reduce){*{animation:none!important}.${id}cover{display:none}}`);
  }

  const clip = `${id}clip`;
  body += `<g clip-path="url(#${clip})" xml:space="preserve">${content}</g>`;

  return svgDocument({
    width,
    height,
    title: options.alt ?? (hasCommand ? `Terminal: ${options.command}` : "Terminal output"),
    style: css.join(""),
    defs: `<clipPath id="${clip}">${el("rect", { x: 0, y: barH, width, height: height - barH, rx: 10 })}</clipPath>`,
    body,
  });
}

