# First screen print — Tasks

- [x] 1. Measure the starting point
  - Build the app as shipped, serve `dist/`, drive headless Chrome over the
    DevTools protocol and read the bounding boxes of `poster.input` and
    `poster.primary_button` at 1440 × 900 and 390 × 844.
  - Result: Print bottom at 1324 px / 1291 px, needing 424 px / 447 px of scroll.
  - _Requirements: R1_

- [x] 2. Put the controls before the press
  - Move the controls panel above `PrinterFrame` in `PosterPage`; give the
    printer a wrapper that holds `stageRef` and the `retro-grid` horizon.
  - _Requirements: R1_
  - _Files: `src/frontend/src/pages/PosterPage.tsx`_

- [x] 3. Roll the idle paper back up
  - Idle and printing render at `h-28 sm:h-32` in a row layout instead of
    `aspect-[2/3]`; the cooldown and jam panel sizes to its own content; the
    ready branch keeps the full 2:3 sheet and `print-reveal`.
  - _Requirements: R2_
  - _Files: `src/frontend/src/components/PrinterFrame.tsx`_

- [x] 4. Trim the header
  - Title to `text-4xl sm:text-5xl`; tighten `mb`/`mt` and the section `pt`.
  - _Requirements: R1_
  - _Files: `src/frontend/src/pages/PosterPage.tsx`_

- [x] 5. Scroll to the finished sheet
  - Effect on `status` and `printId` calls `scrollIntoView` on `stageRef`, with
    behaviour from `scrollBehaviour()` so reduced motion jumps instead.
  - _Requirements: R3_
  - _Files: `src/frontend/src/pages/PosterPage.tsx`_

- [x] 6. Move Download and New variant under the sheet
  - Relocate both into the printer wrapper at `max-w-md` with matching padding.
  - _Requirements: R4_
  - _Files: `src/frontend/src/pages/PosterPage.tsx`_

- [x] 7. Keep input behaviour
  - Example click still fills the field; Enter still prints; the
    `isComposing || keyCode === 229` guard is unchanged, with `cooling` added to
    the same early return as `printing`.
  - Placeholder changed to `Give your midnight movie a title or a one-line idea.`
  - _Requirements: R5_
  - _Files: `src/frontend/src/pages/PosterPage.tsx`_

- [x] 8. Shorten the casing label on phones
  - `MP-84` always, `· Midnight Press` only from `sm` up, label `shrink-0`.
  - _Requirements: R6_
  - _Files: `src/frontend/src/components/PrinterFrame.tsx`_

- [x] 9. One name, honest credits
  - Document title, description and share tags rewritten; share image pointed at
    a poster of our own; footer credits Pollinations and Kiro, with the
    load-bearing third-party libraries disclosed in the README instead.
  - Deleted the generated starter's leftovers: its platform metadata
    (`project.json`, `skills-lock.json`), its own build record (`AGENTS.md`,
    superseded by `.kiro/steering`), the unreferenced
    `components/InternetIdentity.tsx`, and the `.old/` and `deployed/` export
    residue. Package names changed to `roaring-80s`.
  - _Requirements: R7_
  - _Files: `src/frontend/index.html`, `src/frontend/src/components/Layout.tsx`, `package.json`, `src/frontend/package.json`_

- [x] 10. Measure again, same method, same viewports

  | Viewport | Print bottom before | after | Scroll before | after |
  |---|---|---|---|---|
  | 1440 × 900 | 1324 px | **522 px** | 424 px | **0** |
  | 390 × 844 | 1291 px | **634 px** | 447 px | **0** |

  Page height also fell from 1953 to 984 px on desktop and 1507 to 1140 px on a
  phone. Screenshots of both builds at both viewports were captured side by side.
  - _Requirements: R1_

## Still open

- [ ] 11. Add `src/frontend/public/assets/images/og-poster.png`
  - Print a poster, save the PNG, commit it. Until then `og:image` and
    `twitter:image` point at a file that does not exist and the link preview has
    no picture.
  - _Requirements: R7_

- [ ] 12. Record the before and after screenshots into the submission
  - The pairs under `/tmp` are throwaway. Regenerate them from the committed
    build if they are going into the write-up or the video.
