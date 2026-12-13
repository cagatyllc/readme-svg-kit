/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 *
 * Short sample used for the theme gallery in the README.
 */

const c = (code, text) => `\x1b[${code}m${text}\x1b[0m`;
const rows = [
  ["ansi", 21],
  ["terminal", 14],
  ["banner", 6],
];
for (const [name, n] of rows) {
  console.log(` ${c("32", "✓")} test/${name}.test.ts ${c("2", `(${n})`)}`);
}
console.log(` ${c("31", "✗")} test/${c("1", "flaky")}.test.ts ${c("2", "(1)")}`);
console.log();
console.log(` ${c("2", "Tests")}  ${c("1;32", "41 passed")} ${c("2", "|")} ${c("1;31", "1 failed")}`);
console.log(` ${c("2", "Time ")}  ${c("33", "812ms")} ${c("36", "→ rerun with --watch")}`);
