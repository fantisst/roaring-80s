# Reliable print — Tasks

- [x] 1. Carry the wait on the error
  - Add `retryAfterSeconds` to `PrintError`, defaulting to `null`.
  - _Requirements: R2_
  - _Files: `src/frontend/src/lib/posterTypes.ts`_

- [x] 2. Read the service's own answer
  - Add `readRetryAfter(response)`, parsing the header and clamping to 300s.
  - Map `402`/`429` to `PrintError("busy", …, readRetryAfter ?? 45)`.
  - Export `IMAGE_COOLDOWN_SECONDS = 45` as the documented fallback.
  - _Requirements: R1, R2_
  - _Files: `src/frontend/src/lib/posterImage.ts`_

- [x] 3. Let a transient 5xx be retried
  - Classify `5xx` as `LoadFailure` so the attempt ladder continues.
  - Add an abort-aware `wait()` and put 1500 ms in front of the second fetch.
  - _Requirements: R4_
  - _Files: `src/frontend/src/lib/posterImage.ts`_

- [x] 4. Name the localhost gate
  - Add `isLocalOrigin()`; map `403` to a message that tells a local visitor to
    open the deployed site.
  - _Requirements: R5_
  - _Files: `src/frontend/src/lib/posterImage.ts`_

- [x] 5. Keep the cache key clean
  - Drop `nologo=true` from `buildImageUrl`; the service ignores it and it is
    still part of the cache key.
  - _Requirements: R6_
  - _Files: `src/frontend/src/lib/posterImage.ts`_

- [x] 6. Split cooldown wording from jam wording
  - Give `JamCopy` a `kind` and a `retryAfterSeconds`.
  - Cooldown heading becomes `Cooling down` / `冷却中`; the sentence states the
    seconds and explains the 45-second free tier.
  - A `busy` error with no stated wait passes its own reason through, so the
    backend's hourly message is not replaced by image-service wording.
  - Add Chinese for the new details and for the backend's own sentences
    (`hourly print limit reached`, `print speed limit`, `that text is too long`).
  - _Requirements: R1, R2, R9_
  - _Files: `src/frontend/src/lib/posterCopy.ts`_

- [x] 7. Put a clock on the press
  - Hold the deadline in `cooldownEndsAtRef`, the display seconds in
    `cooldownLeft`, driven by a 250 ms interval keyed on the `cooling` boolean.
  - Start it after a success, after a `busy` failure, and after any failure that
    reached the image step.
  - _Requirements: R1, R3, R4_
  - _Files: `src/frontend/src/pages/PosterPage.tsx`_

- [x] 8. Disable every control that would hit the limit
  - Print, New variant, Retry and the Enter key all respect `cooling` and show
    the remaining seconds.
  - _Requirements: R3_
  - _Files: `src/frontend/src/pages/PosterPage.tsx`_

- [x] 9. Make the press look like it is cooling, not broken
  - `PrinterFrame` takes `alert`; add `.cooling-stripe`, `.cool-panel` and
    `.led-amber`; keep the shake for real jams only.
  - _Requirements: R1_
  - _Files: `src/frontend/src/components/PrinterFrame.tsx`, `src/frontend/src/index.css`_

- [x] 10. Seed by intent
  - Same text reuses the seed; different text draws a fresh one.
  - _Requirements: R6_
  - _Files: `src/frontend/src/pages/PosterPage.tsx`_

- [x] 11. Gate Download on a painted canvas
  - `NeonPoster` reports `onRendered(printId)`; the page tracks `drawnPrintId`
    and disables Download until it matches.
  - _Requirements: R7_
  - _Files: `src/frontend/src/components/NeonPoster.tsx`, `src/frontend/src/pages/PosterPage.tsx`_

- [x] 12. Verify
  - `tsc --noEmit` clean, `biome check src` clean, `vite build` produces a dist
    containing `.cooling-stripe`, `.cool-panel` and `.led-amber`.
  - Confirmed against the live service from a browser: an `https` origin returns
    `200`, a `localhost` origin returns `403 Missing Turnstile token`.
  - _Requirements: R1–R9_

## Still open

- [ ] 13. Cover the cooldown and the jam in `tests/e2e/specs/`
  - The existing `anonymous-print-poster.json` only asserts that the Print button
    and the page title are visible, which also passes while the press is jammed.
    A local run cannot print a picture at all (task 4), so the local flows have
    to assert the cooldown and jam states, and a successful print has to be
    checked on the deployed origin by hand.
  - _Requirements: R1, R3, R8_

- [ ] 14. Decide what to do about the Pollinations logo
  - Every free-tier picture carries it, bottom-right, which lands at y 1033–1061
    of the 1080-tall canvas. The tagline band covers y 948–1044 at 82% opacity,
    so the lower third of the logo is always exposed and all of it is exposed
    when there is no tagline.
  - Options: live with it and credit Pollinations in the footer (what the app
    does today), or buy an API key, which removes the logo and the per-IP limit
    but would ship a key in a public bundle.
