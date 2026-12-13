/**
 * readme-svg-kit
 * Copyright (c) 2026 Çağatay Lüleci (cagatyllc)
 * Licensed under the MIT License. See LICENSE in the project root.
 *
 * Prints a short, colorful log. The README's hero image is this script's
 * output, drawn by `readme-svg build`. It is deterministic on purpose, so
 * CI can check that the image is up to date.
 */

const esc = (code) => (text) => `\x1b[${code}m${text}\x1b[0m`;
const green = esc("32");
const cyan = esc("36");
const dim = esc("2");
const bold = esc("1");
const magenta = esc("35");
const yellow = esc("33");

const out = process.stdout;
const line = (s = "") => out.write(s + "\n");

line(`${bold(magenta("▲"))} ${bold("readme-svg-kit")} ${dim("v1.0.0")}`);
line();
line(`${green("✔")} Ran ${cyan('"npm test"')}        ${dim("62 passed in 1.4s")}`);
line(`${green("✔")} Parsed 418 lines      ${dim("16 colors, 2 progress bars")}`);

// A progress bar that redraws itself with \r, like real CLIs do.
const width = 24;
for (const pct of [0, 25, 50, 75, 100]) {
  const filled = Math.round((pct / 100) * width);
  let bar = "";
  const ramp = [33, 39, 45, 51, 87, 123];
  for (let i = 0; i < filled; i++) bar += `\x1b[38;5;${ramp[Math.floor((i / width) * ramp.length)]}m█`;
  bar += `\x1b[0m${dim("░".repeat(width - filled))}`;
  out.write(`\r${yellow("◆")} Rendering ${bar} ${String(pct).padStart(3)}%`);
}
line();
line();
line(`  ${cyan("assets/demo.svg")}     ${dim("animated")}   ${bold(" 6.9 KB")}`);
line(`  ${cyan("assets/banner.svg")}   ${dim("gradient")}   ${bold(" 2.3 KB")}`);
line(`  ${cyan("assets/card.svg")}     ${dim("stats   ")}   ${bold(" 2.1 KB")}`);
line();
line(`${green("✔")} 3 images ready. Add one to your README:`);
line(`  ${dim("<img")} ${yellow('src="assets/demo.svg"')} ${dim("/>")}`);
