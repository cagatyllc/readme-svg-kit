/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { graphemeWidth, graphemes } from "./width.js";

/** A palette index (0-255) or a literal `#rrggbb` color. */
export type Color = number | string;

export interface Style {
  fg?: Color;
  bg?: Color;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  inverse?: boolean;
}

export interface Span {
  text: string;
  /** Column where the span starts. */
  col: number;
  /** Width in columns. */
  width: number;
  style: Style;
}

export type Line = Span[];

export interface ParseOptions {
  tabSize?: number;
}

interface Cell {
  ch: string;
  /** 0 marks the right half of a wide character. */
  width: 0 | 1 | 2;
  style: Style;
}

const EMPTY: Style = Object.freeze({});

/**
 * Small virtual screen. Enough of a terminal to replay what CLIs print:
 * colors, carriage returns used by progress bars, line erases and simple
 * cursor moves. Anything it does not understand is dropped quietly.
 */
class Screen {
  rows: Cell[][] = [[]];
  row = 0;
  col = 0;
  style: Style = EMPTY;

  constructor(private readonly tabSize: number) {}

  private line(): Cell[] {
    while (this.rows.length <= this.row) this.rows.push([]);
    return this.rows[this.row]!;
  }

  put(grapheme: string): void {
    const w = graphemeWidth(grapheme);
    const line = this.line();
    if (w === 0) {
      // Combining mark: glue it to whatever is to the left.
      const prev = line[this.col - 1];
      if (prev && grapheme.length > 0) prev.ch += grapheme;
      return;
    }
    while (line.length < this.col) line.push({ ch: " ", width: 1, style: EMPTY });
    // Overwriting half of a wide character leaves a blank in the other half.
    const here = line[this.col];
    if (here?.width === 0 && this.col > 0) line[this.col - 1] = { ch: " ", width: 1, style: EMPTY };
    if (here?.width === 2 && line[this.col + 1]) line[this.col + 1] = { ch: " ", width: 1, style: EMPTY };
    line[this.col] = { ch: grapheme, width: w, style: this.style };
    if (w === 2) line[this.col + 1] = { ch: "", width: 0, style: this.style };
    this.col += w;
  }

  text(chunk: string): void {
    for (const g of graphemes(chunk)) {
      switch (g) {
        case "\n":
        case "\r\n":
          this.row++;
          this.col = 0;
          this.line();
          break;
        case "\r":
          this.col = 0;
          break;
        case "\b":
          this.col = Math.max(0, this.col - 1);
          break;
        case "\t": {
          const next = (Math.floor(this.col / this.tabSize) + 1) * this.tabSize;
          while (this.col < next) this.put(" ");
          break;
        }
        case "\u0007":
          break;
        default:
          this.put(g);
      }
    }
  }

  csi(params: string, final: string): void {
    const nums = params.split(/[;:]/).map((p) => (p === "" ? NaN : Number(p)));
    const n = (i: number, fallback: number) => {
      const v = nums[i];
      return v === undefined || Number.isNaN(v) ? fallback : v;
    };
    switch (final) {
      case "m":
        this.style = applySgr(this.style, params);
        break;
      case "A":
        this.row = Math.max(0, this.row - n(0, 1));
        break;
      case "B":
      case "E":
        this.row += n(0, 1);
        if (final === "E") this.col = 0;
        break;
      case "F":
        this.row = Math.max(0, this.row - n(0, 1));
        this.col = 0;
        break;
      case "C":
        this.col += n(0, 1);
        break;
      case "D":
        this.col = Math.max(0, this.col - n(0, 1));
        break;
      case "G":
        this.col = Math.max(0, n(0, 1) - 1);
        break;
      case "H":
      case "f":
        this.row = Math.max(0, n(0, 1) - 1);
        this.col = Math.max(0, n(1, 1) - 1);
        break;
      case "K": {
        const line = this.line();
        const mode = n(0, 0);
        if (mode === 0) line.length = Math.min(line.length, this.col);
        else if (mode === 1) for (let i = 0; i < Math.min(this.col + 1, line.length); i++) line[i] = { ch: " ", width: 1, style: EMPTY };
        else line.length = 0;
        break;
      }
      case "J": {
        const mode = n(0, 0);
        if (mode === 2 || mode === 3) {
          this.rows = [[]];
          this.row = 0;
          this.col = 0;
        } else if (mode === 0) {
          this.line().length = this.col;
          this.rows.length = this.row + 1;
        }
        break;
      }
      default:
      // Scroll regions, private modes (?25l and friends) and so on.
    }
  }

  toLines(): Line[] {
    const lines = this.rows.map(cellsToSpans);
    while (lines.length > 0 && lines[lines.length - 1]!.length === 0) lines.pop();
    return lines;
  }
}

function sameStyle(a: Style, b: Style): boolean {
  if (a === b) return true;
  return (
    a.fg === b.fg &&
    a.bg === b.bg &&
    !!a.bold === !!b.bold &&
    !!a.dim === !!b.dim &&
    !!a.italic === !!b.italic &&
    !!a.underline === !!b.underline &&
    !!a.strike === !!b.strike &&
    !!a.inverse === !!b.inverse
  );
}

function isPlainBlank(cell: Cell): boolean {
  return cell.ch === " " && cell.style.bg === undefined && !cell.style.inverse && !cell.style.underline;
}

function cellsToSpans(cells: Cell[]): Line {
  let end = cells.length;
  while (end > 0 && isPlainBlank(cells[end - 1]!)) end--;

  const spans: Line = [];
  for (let col = 0; col < end; col++) {
    const cell = cells[col]!;
    if (cell.width === 0) continue;
    const last = spans[spans.length - 1];
    if (last && last.col + last.width === col && sameStyle(last.style, cell.style)) {
      last.text += cell.ch;
      last.width += cell.width;
    } else {
      spans.push({ text: cell.ch, col, width: cell.width, style: cell.style });
    }
  }
  return spans;
}

function readExtendedColor(codes: number[], i: number): [Color | undefined, number] {
  const mode = codes[i + 1];
  if (mode === 5) {
    const idx = codes[i + 2];
    return [idx !== undefined && idx >= 0 && idx <= 255 ? idx : undefined, i + 2];
  }
  if (mode === 2) {
    const [r, g, b] = [codes[i + 2], codes[i + 3], codes[i + 4]];
    if (r === undefined || g === undefined || b === undefined) return [undefined, i + 4];
    const hex = [r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
    return [`#${hex}`, i + 4];
  }
  return [undefined, i + 1];
}

/**
 * Applies one SGR sequence (the part between `ESC[` and `m`) to a style.
 * Returns a new object; styles are shared between cells and never mutated.
 */
export function applySgr(current: Style, params: string): Style {
  const codes = params === "" ? [0] : params.split(/[;:]/).map((p) => (p === "" ? 0 : Number(p)));
  let s: Style = { ...current };
  for (let i = 0; i < codes.length; i++) {
    const c = codes[i]!;
    if (c === 0) s = {};
    else if (c === 1) s.bold = true;
    else if (c === 2) s.dim = true;
    else if (c === 3) s.italic = true;
    else if (c === 4) s.underline = true;
    else if (c === 7) s.inverse = true;
    else if (c === 9) s.strike = true;
    else if (c === 21 || c === 22) {
      delete s.bold;
      delete s.dim;
    } else if (c === 23) delete s.italic;
    else if (c === 24) delete s.underline;
    else if (c === 27) delete s.inverse;
    else if (c === 29) delete s.strike;
    else if (c >= 30 && c <= 37) s.fg = c - 30;
    else if (c >= 90 && c <= 97) s.fg = c - 90 + 8;
    else if (c >= 40 && c <= 47) s.bg = c - 40;
    else if (c >= 100 && c <= 107) s.bg = c - 100 + 8;
    else if (c === 39) delete s.fg;
    else if (c === 49) delete s.bg;
    else if (c === 38 || c === 48) {
      const [color, next] = readExtendedColor(codes, i);
      if (color !== undefined) {
        if (c === 38) s.fg = color;
        else s.bg = color;
      }
      i = next;
    }
  }
  return Object.keys(s).length === 0 ? EMPTY : s;
}

// CSI: ESC [ params final. OSC: ESC ] ... (BEL | ESC \). Other two-byte
// escapes (ESC 7, ESC =, charset selection) are matched and dropped.
const ESCAPE = /\u001b(?:\[([0-?]*)[ -/]*([@-~])|\][^\u0007\u001b]*(?:\u0007|\u001b\\)?|[()][0-9A-Za-z]|[@-Z\\-_])|\u009b([0-?]*)[ -/]*([@-~])/g;

/**
 * Turns raw terminal output into lines of styled spans.
 *
 * @example
 * parseAnsi("\u001b[32m✔\u001b[0m done")
 * // [[{ text: "✔", col: 0, width: 1, style: { fg: 2 } },
 * //   { text: " done", col: 1, width: 5, style: {} }]]
 */
export function parseAnsi(input: string, options: ParseOptions = {}): Line[] {
  const screen = new Screen(options.tabSize ?? 8);
  let last = 0;
  for (const m of input.matchAll(ESCAPE)) {
    if (m.index! > last) screen.text(input.slice(last, m.index));
    const params = m[1] ?? m[3];
    const final = m[2] ?? m[4];
    if (final !== undefined) screen.csi(params ?? "", final);
    last = m.index! + m[0].length;
  }
  if (last < input.length) screen.text(input.slice(last));
  return screen.toLines();
}

/** Removes every escape sequence and returns plain text. */
export function stripAnsi(input: string): string {
  return input.replace(ESCAPE, "");
}

/** Width of the widest line, in columns. */
export function measureLines(lines: Line[]): number {
  let max = 0;
  for (const line of lines) {
    const tail = line[line.length - 1];
    if (tail) max = Math.max(max, tail.col + tail.width);
  }
  return max;
}
