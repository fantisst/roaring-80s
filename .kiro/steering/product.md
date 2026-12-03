# Product

Roaring 80s is a single-page web app shaped like a beige dot-matrix printer, the
MP-84 Midnight Poster Press. A visitor types a tag, a sentence or a short
description, presses one Print button, and the machine feeds out a rough 1980s
film-title poster that can be saved as a PNG.

## Who it is for

Anyone who needs one disposable piece of retro poster art in under a minute:
a midnight-movie screening host, a zine maker, someone naming a playlist. There
is no account, no gallery, no history. Print, save, leave.

## Rules the product does not break

- **No sign-in to print.** The poster page has exactly one primary button.
  Internet Identity exists only behind `/admin` and no visitor is pushed toward it.
- **The poster speaks the visitor's language.** Chinese input gets a Chinese
  title, subtitle and tagline; English input gets English. Error and cooldown
  text follows the same language. No mixed-language fragments.
- **Real text-to-image.** The picture is generated from the idea, not picked from
  a library of reference images. The app only overlays the title on top.
- **Rough, not polished.** Faded saturated inks, film grain, scanlines,
  misregistration, hard-stop colour bands. No soft glows, no glossy highlights,
  no smooth gradients.
- **The machine is the interface.** Status is told through lamps, paper and
  stripes, not through toast popups.

## What a failure must look like

Printing depends on two services the app does not own, so failure is a normal
state, not an exception:

- A wait the machine recovers from on its own reads as **cooling down**, in
  amber, with the remaining seconds on the button. It is never called a jam,
  because the visitor did nothing wrong.
- A real failure reads as **paper jam**, in red, with a plain sentence naming
  what broke and a Retry that keeps the typed idea.
- The last good poster stays on screen and stays saveable through both.
