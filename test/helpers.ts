/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 */

import { XMLValidator } from "fast-xml-parser";
import { expect } from "vitest";

/** Fails the test if the string is not well-formed XML. */
export function expectValidSvg(svg: string): void {
  const result = XMLValidator.validate(svg);
  if (result !== true) throw new Error(`Invalid SVG: ${JSON.stringify(result.err)}`);
  expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
}

export const ESC = "\u001b";
