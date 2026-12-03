# Tech

## Stack

| Layer | What |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind v3, TanStack Router, shadcn/ui primitives |
| Backend | Motoko canister on the Internet Computer (`src/backend/main.mo` plus mixins) |
| Copy generation | `generatePosterCopy` in `src/backend/mixins/inference-api.mo`, through `caffeineai-inference-client` |
| Image generation | Pollinations Classic API, called from the browser |
| Starting point | A generated project skeleton; everything under `.kiro/` and every change it records was done with Kiro |

## Commands

```
pnpm typecheck      # tsc --noEmit across the workspace
pnpm check          # biome check
pnpm fix            # biome check --write
pnpm build          # vite build, then copy env.json into dist
```

All four must pass before a change is considered done. `pnpm build` writing a
`dist/` is not by itself evidence that anything works.

## Constraints that come from outside the code

- **The copy budget is shared.** `generatePosterCopy` keeps one hourly window of
  60 accepted generations for *all* callers. Anonymous visitors share a single
  principal, so the per-caller cooldown in that file does not apply to them and
  one visitor can spend the whole hour.
- **The free image tier serves one new picture every 45 seconds per IP** and
  answers `402` with a `Retry-After` header beyond that. The browser can read
  `Retry-After` because the service lists it in
  `access-control-expose-headers`.
- **A URL the image service has already served comes back from cache** and does
  not spend a slot. Prompt, seed, width and height are the cache key, so
  reprinting the same idea with the same seed is free and instant. Keep
  `buildImageUrl` free of parameters the service ignores, or the key drifts.
- **The image service answers `403 Missing Turnstile token` when the request
  Origin is localhost.** A local build therefore cannot print a picture, no
  matter what the network allows. Verify image behaviour on the deployed origin.
- **Every free-tier picture carries a small Pollinations logo in the corner.**
  `nologo` is no longer honoured. Removing it needs an API key.
- **Canvas colours are literal.** `posterRender.ts` cannot read CSS variables,
  so the palette lives there as hex constants and has to be kept in step with
  `index.css` by hand.
- **Image generation cannot move into the canister.** ICP HTTP outcalls need
  every replica to agree on the response, and a fresh generation differs per
  call, so the picture has to be fetched by the browser.

## Config

`src/frontend/env.json` carries `backend_host` and `backend_canister_id`. Both
are public values, not secrets. An exported build ships them as the literal
string `"undefined"`; a checkout has to be filled in before it can talk to a
canister. `pnpm build` copies this file into `dist/` unchanged.
