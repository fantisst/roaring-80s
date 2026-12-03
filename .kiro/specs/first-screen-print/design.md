# First screen print — Design

## Idea

Keep the printer metaphor, change what the machine is doing when idle. A real
tractor-feed printer at rest shows a few inches of perforated paper poking out
of the slot, not a sheet hanging out full length. That is both more accurate and
600 px shorter.

## Order on the page

```
before                       after
─────────────────────        ─────────────────────
header (title, laser)        header (title, laser)
printer + empty 2:3 sheet    controls: input, examples, Print, feed note
controls: input, …, Print    printer: lamps, short paper strip
                             (after a print) the sheet, then Download / New variant
```

The printer moves below the controls and keeps its `retro-grid` horizon, which
now sits behind the machine at the bottom of the page where a horizon belongs.

## Idle height

`PrinterFrame`'s idle and printing branch drops `aspect-[2/3]` for a fixed
`h-28 sm:h-32`, and its contents go from a centred column to a row: a small
pixel-dot block on the left, the status line and one sentence on the right. Idle
and printing share that height, so the page does not jump when Print is pressed;
the only growth is the sheet appearing at the end, which R3 scrolls to.

The jam and cooldown branch also drops `aspect-[2/3]` and sizes to its own
content, so a two-line cooldown sentence no longer floats in the middle of a
564 px sheet.

The ready branch is untouched: `print-reveal` still steps the full 2:3 poster out
of the slot over 3.2 s.

## Header trim

The page title goes from `text-5xl sm:text-6xl` to `text-4xl sm:text-5xl`, its
margins from `mb-8`/`mt-4`/`mt-5` to `mb-6`/`mt-3`/`mt-4`, and the section's top
padding from `pt-8 sm:pt-12` to `pt-6 sm:pt-8`. That is about 60 px, which is
what gets the phone's Print button comfortably clear of the fold rather than
level with it.

## Scrolling to the result

The printer sits in a wrapper that holds `stageRef` and a `scroll-mt-4`. An
effect watching `status` and `printId` calls `scrollIntoView({ block: "start" })`
when a print finishes. Behaviour comes from `scrollBehaviour()`, which reads
`prefers-reduced-motion` and returns `"auto"` instead of `"smooth"`. Keying on
`printId` as well as `status` means a New variant scrolls again even though the
status was already `ready`.

## Download and New variant

They move out of the controls panel into the printer wrapper, below the sheet,
inside `max-w-md` with the same `px-3 sm:px-5` as the paper so their edges line
up with it. Download now also carries the `disabled` from the draw-completion
gate in the `reliable-print` spec.

## Naming

- `index.html` title becomes `Roaring 80s — Midnight Poster Press`, which covers
  both the header wordmark and the page heading.
- `description`, `og:title` and `og:description` describe the app instead of
  advertising the tool that generated the skeleton.
- `og:image` and `twitter:image` point at `/assets/images/og-poster.png`, a
  poster the app printed itself. **That file still has to be added**; until then
  the share preview has no image.
- The footer credits only what a visitor is looking at: pictures by Pollinations,
  built with Kiro. Load-bearing third-party libraries are disclosed in the
  README's own section instead of in the chrome of the app.

## Rejected

- **Collapsing the printer into an accordion until first print.** Hides the one
  thing that makes the app memorable.
- **Moving the input into a sticky bar.** Fixes the fold but puts a modern app
  chrome on top of a 1984 machine.
