# Structure

```
.kiro/
  steering/            product, tech and structure rules that apply to every change
  specs/               one directory per feature: requirements.md, design.md, tasks.md
src/backend/
  main.mo              canister entry, composes the mixins
  mixins/
    inference-api.mo   generatePosterCopy: prompt, shared hourly budget, LLM outcall
    api-doc.mo
  migrations/
src/frontend/
  index.html           document title, description and share tags
  env.json             public backend_host and backend_canister_id
  src/
    App.tsx            routes: "/" poster page, "/admin" approvals
    components/
      Layout.tsx       header wordmark, footer credits
      PrinterFrame.tsx the machine: lamps, slot, paper, cooldown and jam bands
      NeonPoster.tsx   loads fonts, draws the canvas, reports when a print is drawn
      ui/              shadcn primitives, untouched
    pages/
      PosterPage.tsx   input, examples, Print, cooldown clock, Download, New variant
      AdminApprovalsPage.tsx
    lib/
      posterTypes.ts   PosterCopy, PrintError and its retryAfterSeconds
      posterCopy.ts    backend call, JSON validation, English and Chinese panel copy
      posterImage.ts   image URL, fetch ladder, 402/403/5xx handling, cooldown length
      posterRender.ts  the 720x1080 canvas: chrome title, bands, rough analog finish
tests/e2e/
  specs/*.json         flow definitions; the .e2e.ts files are generated from these
```

## Where a change belongs

- **Wording a visitor reads on a failure** goes in `posterCopy.ts`. Every English
  string the app produces itself needs a Chinese counterpart in `ZH_DETAILS`, or
  Chinese visitors get a sentence with an English fragment in it.
- **Anything about the image service** (status codes, limits, URL shape) goes in
  `posterImage.ts`. Pages must not call the service directly.
- **Anything drawn into the poster** goes in `posterRender.ts`. It owns its own
  hex palette and cannot read CSS.
- **Machine states** go in `PrinterFrame.tsx`. The page decides *what* state the
  press is in; the frame decides what that looks like.
- **New utility classes** go in the `@layer utilities` block of `index.css`.
  Tailwind only emits a keyframe when a utility references it, so animations
  declared solely in `tailwind.config.js` will not run.

## Conventions

- `data-ocid` attributes are the handles the e2e flows use. Renaming one breaks a
  test; adding a state means adding one.
- Edit `tests/e2e/specs/*.json` and regenerate; do not hand-edit `*.e2e.ts`.
- Comments explain why a line exists, not what it does.
