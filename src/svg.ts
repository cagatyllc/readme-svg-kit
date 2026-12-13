/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

export const MONO_FONT = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Cascadia Mono', 'DejaVu Sans Mono', 'Liberation Mono', monospace";
export const SANS_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";

/** Escapes text for use inside XML elements and attribute values. */
export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

/** Rounds to at most two decimals so the files stay small and diff well. */
export function num(n: number): string {
  return String(Math.round(n * 100) / 100);
}

type AttrValue = string | number | undefined | false;

export function attrs(values: Record<string, AttrValue>): string {
  let out = "";
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === false) continue;
    out += ` ${key}="${typeof value === "number" ? num(value) : escapeXml(value)}"`;
  }
  return out;
}

export function el(name: string, values: Record<string, AttrValue>, children?: string): string {
  return children === undefined ? `<${name}${attrs(values)}/>` : `<${name}${attrs(values)}>${children}</${name}>`;
}

export interface SvgDocument {
  width: number;
  height: number;
  title?: string;
  style?: string;
  defs?: string;
  body: string;
}

/**
 * Wraps a body in a root `<svg>`. `role="img"` and `<title>` give screen
 * readers something to say when the image sits in a README.
 */
export function svgDocument(doc: SvgDocument): string {
  const head = [
    doc.title ? `<title>${escapeXml(doc.title)}</title>` : "",
    doc.style ? `<style>${doc.style}</style>` : "",
    doc.defs ? `<defs>${doc.defs}</defs>` : "",
  ].join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg"${attrs({
      width: doc.width,
      height: doc.height,
      viewBox: `0 0 ${num(doc.width)} ${num(doc.height)}`,
      role: "img",
      "aria-label": doc.title,
    })}>` +
    head +
    doc.body +
    "</svg>\n"
  );
}

/** Rough width of proportional sans text; good enough to fit titles. */
export function estimateSansWidth(text: string, fontSize: number, bold = false): number {
  let units = 0;
  for (const ch of text) {
    if (/[ilI.,:;'|!]/.test(ch)) units += 0.3;
    else if (/[mwMW@]/.test(ch)) units += 0.86;
    else if (/[A-Z0-9]/.test(ch)) units += 0.66;
    else if (ch === " ") units += 0.28;
    else if (/[⺀-￿]/.test(ch)) units += 1;
    else units += 0.55;
  }
  return units * fontSize * (bold ? 1.06 : 1);
}

/** Stable short id derived from content, so two SVGs inlined in one page don't clash. */
export function shortHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
