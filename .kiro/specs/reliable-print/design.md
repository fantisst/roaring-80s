# Reliable print — Design

## Idea

A dot-matrix printer that pauses between sheets is in character. So the free
tier's 45-second spacing becomes a machine behaviour the app owns and displays,
rather than an upstream error it discovers after the fact. The press tells you it
is cooling, counts down, and only calls something a jam when the sheet is
actually ruined.

## Where the wait travels

`PrintError` gains one field.

```ts
class PrintError extends Error {
  readonly kind: "busy" | "failed";
  readonly retryAfterSeconds: number | null;   // new
}
```

`retryAfterSeconds` is the whole contract between the three layers:

- `posterImage.ts` fills it from the response and never talks to React.
- `posterCopy.ts` turns it into a sentence in the right language.
- `PosterPage.tsx` turns it into a clock.

A `null` on a `busy` error means "the wait came from somewhere other than the
image service" — in practice the backend's shared hourly budget — so the panel
passes that reason through instead of quoting 45 seconds at the visitor.

## Status code ladder in `fetchBitmap`

| Status | Classified as | Why |
|---|---|---|
| `402`, `429` | `PrintError("busy", …, Retry-After ?? 45)` | A wait, with a known length |
| `403` | `PrintError("failed", localhost-specific text)` | Turnstile gate; retrying changes nothing |
| `5xx` | `LoadFailure` | Transient, so the attempt ladder continues |
| other `!ok` | `PrintError("failed", …)` | Nothing here will help |

Classifying `5xx` as `LoadFailure` is what gives R4 its retry: the ladder in
`loadPosterImage` already holds two `fetchBitmap` entries, and the second now
waits 1500 ms first. That pause is bound to the same `AbortSignal` as everything
else, so the 50-second image deadline still ends the whole thing on time.

`buildImageUrl` drops `nologo=true`. The service ignores it, and a parameter that
does nothing is still part of the cache key, so dropping it makes the key the
same one a plain reprint would produce.

## Cooldown clock

`PosterPage` holds the deadline in a ref and the display value in state:

```
cooldownEndsAtRef   absolute ms, the truth
cooldownLeft        whole seconds, what renders
```

A 250 ms interval recomputes `cooldownLeft` from the ref and stops itself when it
reaches zero. The interval's effect depends on the boolean `cooling`, not on the
number, so re-rendering every quarter second does not tear the timer down and
rebuild it.

The clock starts in three places, all inside `run`:

- after a successful print — one slot was definitely spent;
- on a `busy` failure — using the length the service stated;
- on any other failure **that reached the image step** — because a `503` spends
  the slot too. A failure in the copy step touched no image quota and starts no
  clock.

## Seeds and the cache

```
same text as last print  ->  reuse that seed   ->  same URL  ->  cache HIT, free, instant
different text           ->  fresh random seed ->  new angle from the backend
New variant              ->  seed + 1          ->  deliberately a new picture
```

This is also the pre-warm trick for a recorded demo: run the demo input once
beforehand, and the recorded take hits cache.

## Draw-completion gate

`NeonPoster` takes `printId` and `onRendered`, and calls `onRendered(printId)` as
the last statement of its draw, after the font promise settles. The page keeps
`drawnPrintId` and enables Download only when it equals `printId`. A variant
bumps `printId`, which closes Download again until the new sheet is painted.

## Two visual states, not one

`PrinterFrame` takes `alert: "busy" | "failed" | null`.

| | Cooling | Jam |
|---|---|---|
| Lamp | amber, blinking, labelled `Cool` | red, labelled `Jam` |
| Bands | `.cooling-stripe`, faded amber | `.jam-stripe`, jam red |
| Panel | `.cool-panel`, amber border | `.jam-panel`, red border |
| Casing | still | `printer-jam` shake |
| Icon | hourglass | warning triangle |

`.cooling-stripe`, `.cool-panel` and `.led-amber` are added to the utilities
layer of `index.css` next to their jam counterparts.

## Rejected

- **Blocking the 402 by predicting the URL.** The URL depends on `scene`, which
  the language model writes, so it is not known until the copy step has already
  finished. A client-side clock is the only thing available before the request.
- **Telling cache hits apart to skip the cooldown.** `x-cache` is not in the
  service's `access-control-expose-headers`, so the browser cannot read it. A
  conservative 45-second clock after every print is the safe reading.
- **Moving image generation into the canister.** ICP HTTP outcalls require the
  replicas to agree on the response; a fresh generation differs per call.
