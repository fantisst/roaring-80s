# First screen print — Requirements

## Problem

On first load the page shows a wordmark, a chrome page title and a full empty
sheet of 2:3 paper. The input and the Print button sit below all of it.

Measured on the built app in headless Chrome, with the input and the button
located by their `data-ocid` handles:

| Viewport | Input top | Print top | Print bottom | Scroll needed to see Print | Page height |
|---|---|---|---|---|---|
| 1440 × 900 | 1084 px | 1268 px | 1324 px | **424 px** | 1953 px |
| 390 × 844 | 947 px | 1235 px | 1291 px | **447 px** | 1507 px |

So on both a laptop and a phone the only thing a visitor can do is below the
fold, roughly one and a half screens down, and what fills the first screen is a
blank sheet that carries no information. A judge who opens the link and does not
scroll sees nothing to press.

The empty sheet costs most of it. `PrinterFrame` renders the idle paper at
`aspect-[2/3]`, and inside a `max-w-md` column the paper column works out to
376 px wide, so the blank sheet alone is 564 px tall.

## Requirements

### R1 — Something to do, on the first screen
**WHEN** the page is opened at either 1440 × 900 or 390 × 844
**THE SYSTEM SHALL** show the input field and the whole Print button without any
scrolling.

### R2 — The paper only unrolls when there is something on it
**WHILE** no poster has been printed
**THE SYSTEM SHALL** show a short strip of tractor-feed paper rather than a full
sheet, and **WHEN** a poster is finished **SHALL** show it at its full 2:3 ratio.

### R3 — The finished sheet is brought into view
**WHEN** a print finishes
**THE SYSTEM SHALL** scroll the press into view, so the result is visible without
the visitor hunting for it. **WHERE** the visitor has asked for reduced motion,
that scroll **SHALL** be instant.

### R4 — The result's controls sit with the result
**THE SYSTEM SHALL** place Download and New variant directly under the printed
sheet, not back up in the input panel.

### R5 — Nothing about input behaviour changes
**THE SYSTEM SHALL** keep: clicking an example fills the field, Enter prints,
and Enter during IME composition does not print.

### R6 — The machine's label fits a phone
**WHEN** the viewport is narrower than 640 px
**THE SYSTEM SHALL** shorten the casing label so it does not wrap into the
status lamps.

### R7 — One name per place
**THE SYSTEM SHALL** use the same name in the document title that the page
shows, and **SHALL NOT** advertise the scaffolding tool in the share image or
description.

## Out of scope

- Replacing the idle strip with a pre-printed sample poster. It would read well
  but needs a committed image asset and a decision about whether it is labelled
  as a sample.
- Reducing the number of example chips. Four rows of them on a phone are what
  push Print to 578 px; that is still above the fold, so it can wait.
