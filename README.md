<p align="center">
  <img src="assets/banner.svg" alt="readme-svg-kit: animated terminal demos, banners and stat cards for your README" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/cagatyllc/readme-svg-kit/actions/workflows/ci.yml"><img src="https://github.com/cagatyllc/readme-svg-kit/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/TypeScript-ready-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/tests-79%20passing-7ee787" alt="79 tests passing" />
  <img src="https://img.shields.io/badge/dependencies-0-bc8cff" alt="Zero dependencies" />
  <img src="https://img.shields.io/badge/node-%E2%89%A518-339933?logo=node.js&logoColor=white" alt="Node 18 or newer" />
  <img src="https://img.shields.io/badge/license-MIT-91EAE4" alt="License: MIT" />
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> •
  <a href="#themes">Themes</a> •
  <a href="#keep-images-in-sync">Keep in sync</a> •
  <a href="#api">API</a> •
  <a href="#türkçe">Türkçe</a>
</p>

Your README's terminal screenshot is probably out of date. It was a PNG someone took a year ago, or a GIF that weighs 4 MB and looks blurry on a retina screen. **readme-svg-kit** runs the command for you and draws its real output, colors and all, as a small SVG that types itself out. One command, no screen recording, nothing to install but the tool.

> 🇹🇷 Türkçe açıklama aşağıda: [Türkçe](#türkçe)

<p align="center">
  <img src="assets/demo.svg" alt="Animated terminal: npm run demo prints a colored build log with a progress bar" width="90%" />
</p>

<p align="center"><sub>☝️ This is an SVG made by <code>readme-svg term --animate -- node examples/demo.mjs</code>. It is 7 KB.</sub></p>

## Why

- **Real output.** It runs your command and reads what it prints, including 256-color and truecolor codes, bold, dim, underline, progress bars redrawn with `\r`, and spinners that erase their line.
- **Tiny and sharp.** Text stays text, so it is crisp at any zoom, selectable, and usually under 10 KB. A GIF of the same thing often runs to hundreds of KB.
- **Animated without JavaScript.** The command is typed and the output appears line by line using plain CSS, which GitHub renders. Visitors who ask for reduced motion get the finished frame.
- **Banners and stat cards too**, so a whole README header comes from one tool.
- **Stays honest.** List your images in a config file and let CI fail when the README no longer matches what your CLI prints.
- **Zero runtime dependencies.** Node 18 or newer.

## Quick start

```bash
npm install -D github:cagatyllc/readme-svg-kit
```

```bash
# Run a command and draw it
npx readme-svg term --animate -o assets/demo.svg -- npm test

# A header banner
npx readme-svg banner --title "my-project" --subtitle "Does one thing well" \
  --tags "fast,typed,tiny" --theme ocean -o assets/banner.svg

# A row of numbers
npx readme-svg card --title "my-project" --stat "Tests=128" --stat "Size=3 KB" -o assets/card.svg
```

Then put it in your README:

```html
<p align="center"><img src="assets/demo.svg" width="85%" alt="Running the tests" /></p>
```

## Terminal

<p align="center">
  <img src="assets/demo-static.svg" alt="Static terminal rendering of the same demo" width="75%" />
</p>

There are three ways to give it output:

```bash
npx readme-svg term -o out.svg -- git log --oneline -5   # run a command (after --)
some-command | npx readme-svg term -o out.svg            # pipe it in
npx readme-svg term --text "\e[32m✔\e[0m done" -o out.svg # write it yourself
```

When it runs the command itself, it sets `FORCE_COLOR=1` and `CLICOLOR_FORCE=1` so tools keep their colors even though the output is not a real terminal. When you pipe, the program on the left decides; many accept `--color=always`.

| Option | Default | What it does |
| --- | --- | --- |
| `--animate` | off | Type the command, then print lines one by one |
| `--no-loop` | loops | Play the animation once and stop |
| `-t, --theme` | `github-dark` | Any of the six [themes](#themes) |
| `--title` | none | Text in the title bar |
| `--chrome` | `mac` | `mac`, `windows` or `none` |
| `--command` | the one that ran | What to show after the prompt |
| `--prompt` | `$` | Prompt symbol, e.g. `❯` or `PS>` |
| `--cols` | fits content (40 to 100) | Wrap width in columns |
| `--max-lines` | 60 | Cut longer output, with a "… N more lines" note |
| `--font-size` | 14 | In px |
| `--speed` / `--hold` | 55 / 3500 | Typing ms per character / pause before the loop restarts |
| `--cwd`, `--timeout` | `.`, 60000 | Where and how long the command may run |
| `--fail` | off | Exit with the command's code if it fails |

## Themes

Six terminal themes, all with the full 16-color palette, plus the xterm 256-color cube and truecolor.

<table>
  <tr>
    <td><img src="assets/themes/github-dark.svg" alt="github-dark theme" /></td>
    <td><img src="assets/themes/github-light.svg" alt="github-light theme" /></td>
    <td><img src="assets/themes/dracula.svg" alt="dracula theme" /></td>
  </tr>
  <tr>
    <td><img src="assets/themes/nord.svg" alt="nord theme" /></td>
    <td><img src="assets/themes/monokai.svg" alt="monokai theme" /></td>
    <td><img src="assets/themes/solarized-dark.svg" alt="solarized-dark theme" /></td>
  </tr>
</table>

Banners and cards use seven graphic themes: `aurora`, `sunset`, `ocean`, `neon`, `forest`, `midnight` and `paper`. Run `npx readme-svg themes` to list them all.

## Banners

<table>
  <tr>
    <td><img src="assets/banners/sunset.svg" alt="Banner with the sunset theme and waves" /></td>
    <td><img src="assets/banners/ocean.svg" alt="Banner with the ocean theme, dots, aligned left" /></td>
  </tr>
  <tr>
    <td><img src="assets/banners/forest.svg" alt="Banner with the forest theme and tags" /></td>
    <td><img src="assets/banners/paper.svg" alt="Banner with the paper theme" /></td>
  </tr>
</table>

```bash
npx readme-svg banner --title "api-client" --subtitle "Typed, tiny, tested" \
  --theme ocean --pattern dots --align left --width 1200 --height 280 -o assets/banner.svg
```

Long titles shrink to fit. `--colors "#ff512f,#dd2476"` replaces the theme's gradient. Patterns: `grid`, `dots`, `waves`, `none`.

## Cards

<p align="center">
  <img src="assets/card.svg" alt="Stat card: 0 runtime deps, 13 themes, 79 tests, Node 18 or newer" width="75%" />
</p>

```bash
npx readme-svg card --title "readme-svg-kit" --subtitle "What you get in one install" \
  --stat "Runtime deps=0" --stat "Themes=13" --stat "Tests=79" --stat "Node=≥ 18" -o assets/card.svg
```

`--columns 2` puts the tiles on more than one row.

## Keep images in sync

Put a `readme-svg.json` next to your README and every image is one command away:

```json
{
  "outDir": "assets",
  "defaults": { "terminal": { "theme": "dracula" } },
  "images": [
    { "type": "banner", "out": "banner.svg", "title": "my-project", "theme": "ocean" },
    { "type": "terminal", "out": "demo.svg", "run": "node examples/demo.js", "command": "npx my-project", "animate": true },
    { "type": "card", "out": "card.svg", "title": "my-project", "stats": [{ "label": "Tests", "value": 128 }] }
  ]
}
```

```bash
npx readme-svg build          # write every image
npx readme-svg build --check  # write nothing; exit 1 if any image is out of date
```

For a terminal image, `run` is what gets executed and `command` is what the prompt shows. You can also give `output` (literal text) or `file` (a saved log) instead of running anything. Paths are relative to the config file.

Add the check to CI and the README can no longer drift from the code. This repository does exactly that: every image on this page comes from [`readme-svg.json`](readme-svg.json), and [CI](.github/workflows/ci.yml) fails if one is stale.

```yaml
- run: npx readme-svg build --check
```

Commands with output that changes on every run (timings, dates) will always look stale, so keep `--check` for deterministic ones or give those images a saved `file`.

## API

Everything the CLI does is available from code.

```ts
import { renderTerminal, renderBanner, renderCard, runCommand, parseAnsi } from "readme-svg-kit";
import { writeFileSync } from "node:fs";

const { output } = await runCommand("npm test");
writeFileSync("assets/test.svg", renderTerminal({ command: "npm test", output, theme: "nord", animate: true }));

writeFileSync("assets/banner.svg", renderBanner({ title: "my-project", tags: ["fast", "tiny"] }));
writeFileSync("assets/card.svg", renderCard({ title: "Stats", stats: [{ label: "Stars", value: 1200 }] }));
```

| Function | Returns |
| --- | --- |
| `renderTerminal(options)` | SVG string of a terminal window |
| `renderBanner(options)` | SVG string of a banner |
| `renderCard(options)` | SVG string of a stat card |
| `runCommand(cmd, options?)` | `{ output, exitCode, timedOut, durationMs }` |
| `buildFromConfig(path, { check? })` | One result per image: `written`, `unchanged` or `outdated` |
| `parseAnsi(text)` | Lines of styled spans, with columns and widths |
| `stripAnsi(text)`, `stringWidth(text)` | Plain text, terminal width (CJK and emoji count as two) |
| `TERMINAL_THEMES`, `GRAPHIC_THEMES` | The built-in themes; pass your own object as `theme` to customise |

## What it understands

The parser is a small virtual screen rather than a regex, so output looks the way it did in your terminal:

- SGR: bold, dim, italic, underline, strikethrough, inverse, 16 colors, 256 colors, truecolor (`;` and `:` forms)
- `\r` and `\b` overwrites, so progress bars show their last frame
- Erase in line and display (`ESC[K`, `ESC[2K`, `ESC[2J`), cursor movement (`A B C D E F G H`)
- Tabs, wide CJK characters, emoji and joined emoji such as 👩‍💻 and 🇹🇷
- OSC sequences (window titles, hyperlinks) and private modes are dropped quietly

**Fonts.** GitHub shows README images through an image proxy, so an SVG cannot load web fonts. The text uses each visitor's own monospace font (SF Mono, Menlo, Consolas, Cascadia, DejaVu…), and every span is pinned to its column, so alignment holds whichever font they have.

## Related

- [termtosvg](https://github.com/nbedos/termtosvg) records a terminal session into SVG frames (Python, archived).
- [svg-term-cli](https://github.com/marionebl/svg-term-cli) converts asciinema recordings to SVG.

readme-svg-kit takes a different route: no recording step. It runs the command, or takes text you already have, so the image can be rebuilt by CI whenever the output changes.

## Development

```bash
npm install
npm test           # vitest
npm run typecheck
npm run assets     # rebuild every image in assets/
```

## License

[MIT](LICENSE) © 2026 Çağatay Lüleci ([cagatyllc](https://github.com/cagatyllc))

---

## Türkçe

README'lerdeki terminal ekran görüntüleri çoğu zaman eskimiştir: bir yıl önce alınmış bir PNG ya da retina ekranda bulanık görünen 4 MB'lık bir GIF. **readme-svg-kit** komutu sizin yerinize çalıştırır, gerçek çıktısını renkleriyle birlikte okur ve kendini yazarak açılan küçük bir SVG'ye çevirir. Tek komut, ekran kaydı yok.

### Neden

- **Gerçek çıktı.** Komutun yazdığını okur: 256 renk ve truecolor, kalın, soluk, altı çizili yazı, `\r` ile yeniden çizilen ilerleme çubukları, satırını silen yükleme göstergeleri.
- **Küçük ve net.** Yazı yazı olarak kalır; her yakınlaştırmada keskin, seçilebilir ve genelde 10 KB'ın altında.
- **JavaScript'siz animasyon.** Komut yazılır, çıktı satır satır gelir. Sadece CSS kullanır, GitHub gösterir. Hareketi azaltmak isteyen ziyaretçi bitmiş kareyi görür.
- **Afiş ve istatistik kartı da çizer**, README'nin bütün üst kısmı tek araçtan çıkar.
- **Güncel kalır.** Görselleri bir ayar dosyasında toplayın, README CLI çıktısıyla uyuşmadığında CI hata versin.
- **Çalışma zamanında sıfır bağımlılık.** Node 18 ve üstü.

### Kurulum

```bash
npm install -D github:cagatyllc/readme-svg-kit
```

### Kullanım

```bash
# Bir komutu çalıştır ve çiz
npx readme-svg term --animate -o assets/demo.svg -- npm test

# Üst afiş
npx readme-svg banner --title "projem" --subtitle "Tek işi iyi yapar" --tags "hızlı,tipli" -o assets/banner.svg

# İstatistik kartı
npx readme-svg card --title "projem" --stat "Test=128" --stat "Boyut=3 KB" -o assets/card.svg
```

Çıktıyı borudan da verebilirsiniz (`komut | npx readme-svg term -o out.svg`) ya da `--text` ile elle yazabilirsiniz. Komutu kendisi çalıştırdığında `FORCE_COLOR=1` ve `CLICOLOR_FORCE=1` ayarlar, böylece araçlar renklerini korur.

### Görselleri güncel tutmak

README'nin yanına bir `readme-svg.json` koyun (örneği yukarıda, [Keep images in sync](#keep-images-in-sync) bölümünde). Sonra:

```bash
npx readme-svg build          # bütün görselleri yazar
npx readme-svg build --check  # hiçbir şey yazmaz; eskimiş görsel varsa 1 ile çıkar
```

`--check` adımını CI'a eklerseniz README koddan kopamaz. Bu depodaki bütün görseller böyle üretiliyor.

### Neler var

- Altı terminal teması: `github-dark`, `github-light`, `dracula`, `nord`, `monokai`, `solarized-dark`
- Afiş ve kart için yedi tema: `aurora`, `sunset`, `ocean`, `neon`, `forest`, `midnight`, `paper`
- `mac`, `windows` ya da çerçevesiz pencere, istenen istem işareti (`❯`, `PS>`), satır kaydırma, uzun çıktıyı kesme
- Kod içinden kullanım: `renderTerminal`, `renderBanner`, `renderCard`, `runCommand`, `parseAnsi`
- Çince, Japonca, Korece karakterler ve emoji iki sütun sayılır; Türkçe harfler sorunsuz

**Yazı tipi.** GitHub README görsellerini bir görsel vekili üzerinden gösterdiği için SVG web fontu yükleyemez. Yazılar ziyaretçinin kendi eş aralıklı fontuyla çizilir ve her parça kendi sütununa sabitlenir, hizalama bozulmaz.

### Lisans

[MIT](LICENSE) © 2026 Çağatay Lüleci ([cagatyllc](https://github.com/cagatyllc))
