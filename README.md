# Roaring 80s — Midnight Poster Press

A beige dot-matrix printer, the MP-84, that turns one line of text into a rough
1980s film-title poster and feeds it out of the slot. Type a tag, a sentence or a
short description, press Print once, save the PNG. No sign-in.

Built for **Kiroween 2026**, category **Resurrection**: the dead technology being
brought back is the tractor-feed printer and the VHS-era studio opening title it
prints.

- **Live app:** `TODO — paste the published URL here`
- **Demo video:** `TODO — paste the YouTube URL here`
- **Kiro specs:** [`.kiro/specs`](.kiro/specs)

## What it does

1. You type an idea in any language.
2. A Motoko canister on the Internet Computer asks a language model for poster
   copy and gets back JSON: a headline, a subtitle, a tagline, a 3–5 colour
   palette and an English scene description. Headline, subtitle and tagline come
   back in the language you typed.
3. The browser turns that scene into an image prompt and fetches a picture from
   the Pollinations Classic API.
4. A 720 × 1080 canvas composites the picture, overlays a hard-banded chrome
   title, and applies the analog finish: RGB misregistration, posterised inks,
   seeded grain and scanlines.
5. Download saves that exact canvas as a PNG.

## How Kiro was used

The work in this repository is spec-driven, and the specs are in the repository
rather than described after the fact:

| | |
|---|---|
| [`.kiro/steering/product.md`](.kiro/steering/product.md) | The rules a change must not break: one Print button, the poster speaks the visitor's language, rough not polished, and what a failure is allowed to look like. |
| [`.kiro/steering/tech.md`](.kiro/steering/tech.md) | The stack, the four verification commands, and the constraints that come from outside the code — the shared hourly copy budget, the image tier's 45-second spacing, its cache behaviour, and why image generation cannot move into the canister. |
| [`.kiro/steering/structure.md`](.kiro/steering/structure.md) | Where a change belongs, so wording, service behaviour and drawing stay in their own files. |
| [`.kiro/specs/reliable-print/`](.kiro/specs/reliable-print) | The free image tier serves one new picture every 45 seconds per IP. `New variant` always built a new URL, so pressing it right after a print returned 402 and the app showed a red paper jam — every time, not occasionally. The spec starts from probes against the live service, then separates a cooldown from a failure, reads the service's own `Retry-After`, retries a transient 5xx, and gates Download on a painted canvas. |
| [`.kiro/specs/first-screen-print/`](.kiro/specs/first-screen-print) | The Print button sat 1324 px down a 1953 px page, because an empty 2:3 sheet filled the first screen. The spec measured that in headless Chrome first, rolled the idle paper back to a short strip, and measured again: Print bottom at 522 px with nothing to scroll. |

Each spec is `requirements.md` in EARS form, a `design.md` that records what was
rejected and why, and a `tasks.md` whose unchecked items are the work that is
genuinely still open.

## Running it

Requires Node ≥ 20.19 and pnpm ≥ 10. The backend additionally needs
[mops](https://mops.one) and the Motoko compiler.

```sh
pnpm install
```

Fill in `src/frontend/env.json` with the canister the frontend should talk to.
Both values are public, not secrets:

```json
{
  "backend_host": "https://icp-api.io",
  "backend_canister_id": "<your backend canister id>",
  "project_id": "",
  "ii_derivation_origin": "",
  "storage_gateway_url": ""
}
```

An export straight out of the generator ships this file with the literal string
`"undefined"` in every field, because the hosting platform injects the real
values at publish time. A checkout has to fill it in by hand.

```sh
pnpm typecheck     # tsc --noEmit
pnpm check         # biome
pnpm build         # vite build, then copies env.json into dist/
pnpm -C src/frontend dev
```

### Pictures do not work on localhost

The image service answers `403 {"error":"Missing Turnstile token"}` to any
request whose `Origin` is `localhost` or `127.0.0.1`. The same request from an
`https://` origin returns `200`. So a local dev server reaches the copy step and
then shows a jam that names this reason; to see a finished poster, open the
deployed URL. This is a property of the upstream service, not of the code.

## Services it depends on, and their limits

**Poster copy** runs through `caffeineai-inference-client` inside
`src/backend/mixins/inference-api.mo`, open to anonymous callers. It keeps one
hourly window of 60 accepted generations shared by *every* caller. Anonymous
visitors share a single principal, so the per-caller cooldown in that file does
not apply to them.

**Pictures** come from the free [Pollinations](https://pollinations.ai) Classic
API, called from the browser:

- one new picture every 45 seconds per IP, then `402` with `Retry-After`;
- a URL it has already served comes back from cache, costs no slot and returns
  immediately, so reprinting the same idea with the same seed is free;
- every free-tier picture carries a small Pollinations logo in the corner;
  `nologo` is no longer honoured.

The app holds its own 45-second cooldown so a visitor never walks into the 402,
and shows the remaining seconds on Print, New variant and Retry.

## Credits

- Specs, review and the fixes under `.kiro/specs` with [Kiro](https://kiro.dev)
- Pictures by [Pollinations](https://pollinations.ai)
- Fonts: Bricolage Grotesque, Space Grotesk, JetBrains Mono
- UI primitives from [shadcn/ui](https://ui.shadcn.com) on Radix

### Third-party code this project builds on

Required disclosure, not an endorsement. The initial project skeleton came from
a generated starter, and these libraries are load-bearing: the frontend's actor
and Internet Identity plumbing is `@caffeineai/core-infrastructure` and
`@caffeineai/object-storage`; the canister uses `caffeineai-inference-client`
for the language-model call and `caffeineai-authorization`, `caffeineai-oql` and
`caffeineai-user-approval` for access control. `caffeine.toml` is the build
manifest the hosting platform reads. See `package.json` and `mops.toml`.

## License

[MIT](LICENSE)
