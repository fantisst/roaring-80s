# Design Brief

## Direction

Midnight Feature — a 1980s film-studio opening title world (chrome letters, laser lines, starfield, grid horizon) where a beige dot-matrix printer prints rough AI-generated posters.

## Tone

Gritty analog retro: faded saturated inks, film grain, scanlines, misregistration and colour bleed; dark only; no soft glows or glossy highlights.

## Differentiation

The printer is the UI and the poster feeds out like a worn VHS title card — hard-banded chrome title over a grainy, misregistered AI image.

## Color Palette

| Token       | OKLCH         | Role                                         |
| ----------- | ------------- | -------------------------------------------- |
| background  | 0.14 0.03 270 | Ink-navy night sky (starfield + grain)       |
| foreground  | 0.92 0.03 85  | Aged paper cream text                        |
| card        | 0.19 0.035 272| Control panel, admin cards                   |
| primary     | 0.64 0.17 2   | Faded magenta — Print CTA, grid, laser line  |
| accent      | 0.78 0.1 205  | Washed cyan — chips, focus, misregister ghost|
| muted       | 0.23 0.035 272| Inputs, quiet surfaces (text 0.72 0.03 260)  |
| warning     | 0.83 0.13 80  | Faded amber — jam message text, sunset band  |
| destructive | 0.62 0.19 28  | Jam red — error stripe, red LED              |

Extras: chrome-hi/mid/low/horizon/earth (banded metal), printer-body 0.86 0.03 85, printer-ink 0.28 0.03 70, paper 0.94 0.025 88, jam-red. Legacy `--neon-*` names now hold the faded inks.

## Typography

- Display: Bricolage Grotesque 800 — wordmark, page title, headings; use `.chrome-text` for the hero title.
- Body: Space Grotesk — inputs, paragraphs, UI text.
- Mono: JetBrains Mono — `label-mono`, chips, buttons, printer status/jam text.
- CJK: every stack falls back to PingFang SC / Noto Sans SC / Microsoft YaHei (`--font-cjk`) so Chinese titles stay heavy and legible.
- Scale: hero `text-5xl md:text-7xl font-display font-extrabold leading-none tracking-tight`, h2 `text-2xl md:text-3xl font-display font-extrabold`, label `label-mono`, body `text-base`.

## Elevation & Depth

Flat surfaces with hard offset shadows only (`shadow-pixel-offset`, `shadow-poster`, `shadow-jam`); printer casing uses hard inset bevels + noise texture; zero blur shadows.

## Structural Zones

| Zone    | Background                                 | Border                          | Notes                                               |
| ------- | ------------------------------------------ | ------------------------------- | --------------------------------------------------- |
| Header  | `bg-card` with `.noise-bg` optional        | `.laser-line` under (1px hard)  | Chrome wordmark left, Approvals link (admin) right  |
| Content | `bg-background` starfield + global grain   | —                               | `.retro-grid` horizon behind printer; control panel `bg-card border-2` below |
| Footer  | `bg-muted/40`, mono micro credits          | `border-t` + `.rainbow-stripe` h-1 (faded 3-ink) | Tiny "© 1984 printed in the dark" + Admin sign-in |

## Spacing & Rhythm

Single centered column max-w-xl (poster max-w-sm, 3:4); 24–32px stage→controls, 8px chip gaps, 16px panel padding.

## Component Patterns

- Buttons: Print = `.btn-arcade bg-primary text-primary-foreground`, 2px radius, hard drop, presses 4px; secondary (Download/New variant/Retry) = transparent, `border-2 border-accent`, mono uppercase, `hover:shadow-neon-cyan`.
- Cards: radius 2px, `bg-card border-2 border-border`, `shadow-pixel-offset`; admin cards `.pixel-border`.
- Chips: square, mono uppercase, `border-accent` outline, `bg-accent/10` selected; film-title phrasing (e.g. "Laser Dreams", "太空午夜").
- Inputs: `bg-muted border-2 border-input`, cyan ring on focus, mono placeholder.
- Poster: wrap image in `relative grain scanlines` + `.color-bleed`; title overlay uses `.chrome-text` (or canvas equivalent).
- Jam state: printer gets `.printer-jam` + `shadow-jam`, `.jam-stripe` band at slot, `.jam-panel` message with Retry button beside it, `.led-red` LED; ready uses `.led-green`.

## Motion

- Entrance: poster `print-reveal` (24 steps, 3.2s) with `animate-paper-jitter` while printing.
- Hover: stepped 0.12s brightness/transform on buttons; chips fill cyan.
- Decorative: `.laser-sweep` / `animate-laser-sweep` on header laser line; `animate-vhs-jitter` on title only; LED `animate-pixel-blink` while printing; all disabled under reduced motion.

## Constraints

- Canvas poster colours are literal (cannot read CSS vars) — use the palette values above, banded chrome, grain, scanlines, 1–2px RGB offset.
- No blur glows, radial light, glossy highlights or smooth gradients; only hard-stop bands.
- Max 4 ink hues (magenta, cyan, amber, jam red) + neutrals; text always AA on ink navy.

## Signature Detail

Hard-banded chrome title with magenta/cyan misregistration over a grainy starfield poster fed from a beige printer — analog film-title hardware metaphor.
