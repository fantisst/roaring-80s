# Reliable print — Requirements

## Problem

The poster picture comes from the free Pollinations Classic API. Measured against
the live service on 2026-12-03:

| Probe | Result |
|---|---|
| First request for a new URL | `200`, `x-cache: MISS` |
| A second new URL within 45s | `402`, `retry-after: 30`, body `{"code":"FREE_LIMIT","message":"Free limit reached: 1 image every 45 seconds per IP"}` |
| The same URL again, immediately | `200`, `x-cache: HIT` — no slot spent, no wait |
| Request whose `Origin` is `http://localhost:8731` | `403 {"error":"Missing Turnstile token"}` |
| Same request with an `https://` origin | `200` |
| Occasional transient | `503`, and that `503` still spent the 45s slot |

The shipped code turns three of these into a red **Paper jam**:

1. `New variant` always builds a new URL (`seed + 1`), so pressing it right after
   a print returns `402`. The code maps `402` to a busy `PrintError` and the panel
   says the printer jammed. This is reproducible every time, not occasional.
2. A `5xx` is thrown as a `PrintError`, which skips the remaining attempts in
   `loadPosterImage`. The visitor presses Retry, the 45 seconds are not up, and
   gets a second jam.
3. `Retry-After` is on the response and exposed to scripts, but nothing reads it,
   so the panel can only say "wait a little while".

Two more defects in the same path:

4. `handlePrint` reuses the seed held in state. Typing a different idea and
   pressing Print keeps the old seed, so `posterUserPrompt`'s
   `angles[variantSeed % 6]` picks the same creative angle as the previous poster.
5. `setStatus("ready")` runs in the same tick as `setPoster`, while `NeonPoster`
   waits on `document.fonts.load` before it draws. Download is offered before the
   canvas has been painted.

## Requirements

### R1 — A wait is a wait, not a failure
**WHEN** the image service answers `402` or `429`
**THE SYSTEM SHALL** present the state as a cooldown in amber, naming the
remaining seconds, and **SHALL NOT** describe it as a paper jam or shake the
machine.

### R2 — The stated wait is used
**WHEN** the image service supplies a `Retry-After` header
**THE SYSTEM SHALL** take the countdown from that header, clamped to 300 seconds.
**WHERE** no such header is present, the countdown **SHALL** fall back to the
documented 45 seconds.

### R3 — No control can walk into the limit
**WHILE** a cooldown is running
**THE SYSTEM SHALL** disable Print, New variant and Retry, and **SHALL** show the
remaining seconds on each of them.

### R4 — A transient upstream error gets a second chance
**WHEN** the image service answers `5xx`
**THE SYSTEM SHALL** pause briefly and request the same URL once more before it
gives up, and **SHALL** then start a cooldown, because the failed call may still
have spent the free slot.

### R5 — Localhost says why
**WHEN** the image service answers `403` and the page is served from localhost
**THE SYSTEM SHALL** state that the image service does not serve localhost and
that the deployed site should be used, in the visitor's language.

### R6 — Reprinting the same idea is free
**WHEN** Print is pressed with the same text as the previous print
**THE SYSTEM SHALL** reuse that print's seed, so the request matches a cached URL.
**WHEN** the text differs
**THE SYSTEM SHALL** draw a new random seed, so the backend picks a different
creative angle.

### R7 — Download cannot save a blank sheet
**THE SYSTEM SHALL** keep Download disabled until the canvas for the current
print has finished drawing, fonts included.

### R8 — A failure keeps what the visitor had
**WHEN** any print fails
**THE SYSTEM SHALL** keep the typed text and the previously finished poster
available.

### R9 — One language per panel
**THE SYSTEM SHALL** render every cooldown and jam sentence entirely in the
language of the typed input, including wording that originates in the backend.

## Out of scope

- Removing the Pollinations logo from the picture. That needs a paid API key,
  which would sit in a public bundle, so it stays a deployment decision.
- Raising the backend's shared hourly budget. That is a Motoko change and a
  spend decision, recorded in `.kiro/steering/tech.md` instead.
