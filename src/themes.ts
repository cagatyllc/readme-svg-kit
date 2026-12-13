/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import type { Color } from "./ansi.js";

export interface TerminalTheme {
  name: string;
  background: string;
  foreground: string;
  /** Title bar and window border. */
  chrome: string;
  /** Title text, prompt dimming. */
  muted: string;
  cursor: string;
  /** The 16 ANSI colors: black, red, green, yellow, blue, magenta, cyan, white, then bright versions. */
  palette: readonly string[];
}

export interface GraphicTheme {
  name: string;
  /** Gradient stops for backgrounds, two or three colors. */
  gradient: readonly string[];
  text: string;
  subtext: string;
  /** Used for card values and highlights. */
  accent: string;
  /** Card background. */
  surface: string;
  border: string;
}

const terminal = (t: TerminalTheme) => t;

export const TERMINAL_THEMES = {
  "github-dark": terminal({
    name: "github-dark",
    background: "#0d1117",
    foreground: "#e6edf3",
    chrome: "#161b22",
    muted: "#7d8590",
    cursor: "#58a6ff",
    palette: [
      "#484f58", "#ff7b72", "#3fb950", "#d29922", "#58a6ff", "#bc8cff", "#39c5cf", "#b1bac4",
      "#6e7681", "#ffa198", "#56d364", "#e3b341", "#79c0ff", "#d2a8ff", "#56d4dd", "#ffffff",
    ],
  }),
  "github-light": terminal({
    name: "github-light",
    background: "#ffffff",
    foreground: "#1f2328",
    chrome: "#f6f8fa",
    muted: "#656d76",
    cursor: "#0969da",
    palette: [
      "#24292f", "#cf222e", "#116329", "#4d2d00", "#0969da", "#8250df", "#1b7c83", "#6e7781",
      "#57606a", "#a40e26", "#1a7f37", "#633c01", "#218bff", "#a475f9", "#3192aa", "#8c959f",
    ],
  }),
  dracula: terminal({
    name: "dracula",
    background: "#282a36",
    foreground: "#f8f8f2",
    chrome: "#21222c",
    muted: "#6272a4",
    cursor: "#f8f8f2",
    palette: [
      "#21222c", "#ff5555", "#50fa7b", "#f1fa8c", "#bd93f9", "#ff79c6", "#8be9fd", "#f8f8f2",
      "#6272a4", "#ff6e6e", "#69ff94", "#ffffa5", "#d6acff", "#ff92df", "#a4ffff", "#ffffff",
    ],
  }),
  nord: terminal({
    name: "nord",
    background: "#2e3440",
    foreground: "#d8dee9",
    chrome: "#3b4252",
    muted: "#7b88a1",
    cursor: "#88c0d0",
    palette: [
      "#3b4252", "#bf616a", "#a3be8c", "#ebcb8b", "#81a1c1", "#b48ead", "#88c0d0", "#e5e9f0",
      "#4c566a", "#bf616a", "#a3be8c", "#ebcb8b", "#81a1c1", "#b48ead", "#8fbcbb", "#eceff4",
    ],
  }),
  monokai: terminal({
    name: "monokai",
    background: "#272822",
    foreground: "#f8f8f2",
    chrome: "#1e1f1c",
    muted: "#75715e",
    cursor: "#f8f8f0",
    palette: [
      "#272822", "#f92672", "#a6e22e", "#f4bf75", "#66d9ef", "#ae81ff", "#a1efe4", "#f8f8f2",
      "#75715e", "#f92672", "#a6e22e", "#f4bf75", "#66d9ef", "#ae81ff", "#a1efe4", "#f9f8f5",
    ],
  }),
  "solarized-dark": terminal({
    name: "solarized-dark",
    background: "#002b36",
    foreground: "#93a1a1",
    chrome: "#073642",
    muted: "#657b83",
    cursor: "#93a1a1",
    palette: [
      "#073642", "#dc322f", "#859900", "#b58900", "#268bd2", "#d33682", "#2aa198", "#eee8d5",
      "#002b36", "#cb4b16", "#586e75", "#657b83", "#839496", "#6c71c4", "#93a1a1", "#fdf6e3",
    ],
  }),
} satisfies Record<string, TerminalTheme>;

const graphic = (t: GraphicTheme) => t;

export const GRAPHIC_THEMES = {
  aurora: graphic({
    name: "aurora",
    gradient: ["#0f2027", "#203a43", "#2c5364"],
    text: "#ffffff",
    subtext: "#b8d8e0",
    accent: "#6ee7b7",
    surface: "#0f1c24",
    border: "#25404c",
  }),
  sunset: graphic({
    name: "sunset",
    gradient: ["#ff512f", "#dd2476"],
    text: "#ffffff",
    subtext: "#ffe1ea",
    accent: "#ffb199",
    surface: "#2a0f1d",
    border: "#5c2340",
  }),
  ocean: graphic({
    name: "ocean",
    gradient: ["#1e3c72", "#2a5298", "#4a90d9"],
    text: "#ffffff",
    subtext: "#d6e6ff",
    accent: "#7cc4ff",
    surface: "#0e1a33",
    border: "#284a80",
  }),
  neon: graphic({
    name: "neon",
    gradient: ["#0b0b1a", "#1a0b2e", "#2d0b45"],
    text: "#ffffff",
    subtext: "#c9b8ff",
    accent: "#ff4fd8",
    surface: "#120a22",
    border: "#3b1f66",
  }),
  forest: graphic({
    name: "forest",
    gradient: ["#134e5e", "#71b280"],
    text: "#ffffff",
    subtext: "#e0f5e6",
    accent: "#b9f6ca",
    surface: "#0c2a26",
    border: "#2a5a4a",
  }),
  midnight: graphic({
    name: "midnight",
    gradient: ["#0d1117", "#161b22"],
    text: "#e6edf3",
    subtext: "#9198a1",
    accent: "#58a6ff",
    surface: "#0d1117",
    border: "#30363d",
  }),
  paper: graphic({
    name: "paper",
    gradient: ["#ffffff", "#f3f4f6"],
    text: "#1f2328",
    subtext: "#59636e",
    accent: "#0969da",
    surface: "#ffffff",
    border: "#d1d9e0",
  }),
} satisfies Record<string, GraphicTheme>;

export type TerminalThemeName = keyof typeof TERMINAL_THEMES;
export type GraphicThemeName = keyof typeof GRAPHIC_THEMES;

function lookup<T>(table: Record<string, T>, kind: string, value: string | T): T {
  if (typeof value !== "string") return value;
  const found = table[value];
  if (!found) {
    throw new Error(`Unknown ${kind} theme "${value}". Available: ${Object.keys(table).join(", ")}`);
  }
  return found;
}

export function getTerminalTheme(value: string | TerminalTheme = "github-dark"): TerminalTheme {
  return lookup(TERMINAL_THEMES, "terminal", value);
}

export function getGraphicTheme(value: string | GraphicTheme = "aurora"): GraphicTheme {
  return lookup(GRAPHIC_THEMES, "graphic", value);
}

const CUBE = [0, 95, 135, 175, 215, 255];

const hex2 = (n: number) => n.toString(16).padStart(2, "0");

/**
 * Resolves an ANSI color to a hex string using the xterm 256-color layout:
 * 0-15 from the theme, 16-231 a 6x6x6 cube, 232-255 a gray ramp.
 */
export function resolveColor(color: Color, theme: TerminalTheme): string {
  if (typeof color === "string") return color;
  if (color < 16) return theme.palette[color] ?? theme.foreground;
  if (color < 232) {
    const i = color - 16;
    const r = CUBE[Math.floor(i / 36)]!;
    const g = CUBE[Math.floor(i / 6) % 6]!;
    const b = CUBE[i % 6]!;
    return `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  }
  const level = 8 + (color - 232) * 10;
  return `#${hex2(level).repeat(3)}`;
}
