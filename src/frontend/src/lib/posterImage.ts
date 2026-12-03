import { type PosterCopy, PrintError } from "./posterTypes";

export const IMAGE_WIDTH = 512;
export const IMAGE_HEIGHT = 768;
/** Image step deadline; every fetch and fallback attempt shares it. */
export const IMAGE_TIMEOUT_MS = 50 * 1000;
/**
 * The free Pollinations tier serves one *new* picture every 45 seconds per IP
 * and answers 402 beyond that. A URL it has already served comes back from
 * cache without spending a slot, so reprinting the same idea with the same
 * seed stays free. The page keeps its own cooldown so a visitor never walks
 * into the 402.
 */
export const IMAGE_COOLDOWN_SECONDS = 45;

const STYLE_PROMPT =
  "1980s film studio opening title, chrome metal letters, laser sweeps, starfield, grid horizon, 80s ad illustration, flat color, low fidelity, few faded saturated colors, print color bleed";
const AVOID_PROMPT =
  "avoid photorealistic, cinematic lighting, high detail, soft gradient glow, realistic highlights, text or lettering";

/** The loaded AI picture. `source` is null when only a non-CORS <img> could show it (canvas would taint). */
export interface PosterImage {
  source: ImageBitmap | HTMLImageElement | null;
  url: string;
}

/** A finished print: copy, the loaded picture and the variant seed. */
export interface PosterPrint {
  copy: PosterCopy;
  image: PosterImage;
  seed: number;
}

/** Network, CORS or decode trouble that a fallback loader may still get past. */
class LoadFailure extends Error {}

/** Scene from the copy plus the fixed retro style and avoid clause. */
export function buildImagePrompt(scene: string): string {
  const clean = scene.replace(/\s+/g, " ").trim().slice(0, 320);
  return `${clean}. Style: ${STYLE_PROMPT}. ${AVOID_PROMPT}, no words`;
}

export function buildImageUrl(scene: string, seed: number): string {
  const prompt = encodeURIComponent(buildImagePrompt(scene));
  const s = Math.abs(Math.trunc(seed));
  // Only the parameters the free tier honours, so the URL stays cache-stable.
  return `https://image.pollinations.ai/prompt/${prompt}?width=${IMAGE_WIDTH}&height=${IMAGE_HEIGHT}&seed=${s}`;
}

/** Whether the page itself is served from a development host. */
export function isLocalOrigin(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

/** Seconds from a `Retry-After` header, clamped to something a visitor can wait out. */
function readRetryAfter(response: Response): number | null {
  const raw = response.headers.get("Retry-After");
  if (!raw) return null;
  const seconds = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  return Math.min(seconds, 300);
}

/** Pause that gives up as soon as the shared deadline aborts. */
function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      resolve();
    }
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function fetchBitmap(
  url: string,
  signal: AbortSignal,
): Promise<ImageBitmap> {
  let response: Response;
  try {
    response = await fetch(url, { mode: "cors", signal });
  } catch {
    throw new LoadFailure("could not reach the image press");
  }
  if (response.status === 402 || response.status === 429) {
    throw new PrintError(
      "busy",
      "the image press is cooling down",
      readRetryAfter(response) ?? IMAGE_COOLDOWN_SECONDS,
    );
  }
  // The free image service answers 403 "Missing Turnstile token" to requests
  // whose Origin is localhost, so a local build can never print a picture. Say
  // so plainly instead of blaming the paper.
  if (response.status === 403) {
    throw new PrintError(
      "failed",
      isLocalOrigin()
        ? "the image press does not serve localhost, so open the deployed site"
        : "the image press refused this request",
    );
  }
  // A 5xx is the upstream having a bad moment, so let the next attempt try again.
  if (response.status >= 500) {
    throw new LoadFailure(
      `the image press answered with error ${response.status}`,
    );
  }
  if (!response.ok) {
    throw new PrintError(
      "failed",
      `the image press answered with error ${response.status}`,
    );
  }
  let blob: Blob;
  try {
    blob = await response.blob();
  } catch {
    throw new LoadFailure("the image download broke off");
  }
  if (blob.size === 0 || !(blob.type || "image/").startsWith("image/")) {
    throw new LoadFailure("the image press did not return a picture");
  }
  try {
    return await createImageBitmap(blob);
  } catch {
    throw new LoadFailure("the picture could not be decoded");
  }
}

function loadElement(
  url: string,
  anonymous: boolean,
  signal: AbortSignal,
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const done = () => {
      img.onload = null;
      img.onerror = null;
      signal.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      done();
      img.src = "";
      reject(new LoadFailure("the image took too long to develop"));
    };
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener("abort", onAbort);
    img.onload = () => {
      done();
      if (img.naturalWidth > 0) resolve(img);
      else reject(new LoadFailure("the image press returned an empty picture"));
    };
    img.onerror = () => {
      done();
      reject(new LoadFailure("could not reach the image press"));
    };
    if (anonymous) img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.src = url;
  });
}

/**
 * Load the AI image: CORS fetch, the same fetch again after a short pause when the
 * first one hit a network, CORS or 5xx problem, then a CORS <img>, then a plain
 * <img> whose picture is layered under the canvas. 402 and 429 are the cooldown
 * case and carry the wait in seconds. Every attempt shares one deadline so
 * printing never hangs.
 */
export async function loadPosterImage(
  scene: string,
  seed: number,
  timeoutMs: number = IMAGE_TIMEOUT_MS,
): Promise<PosterImage> {
  const url = buildImageUrl(scene, seed);
  const controller = new AbortController();
  const { signal } = controller;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const tooLong = () =>
    new PrintError("failed", "the image took too long to develop");
  const attempts: Array<() => Promise<PosterImage>> = [
    async () => ({ source: await fetchBitmap(url, signal), url }),
    async () => {
      await wait(1500, signal);
      return { source: await fetchBitmap(url, signal), url };
    },
    async () => ({ source: await loadElement(url, true, signal), url }),
    async () => {
      await loadElement(url, false, signal);
      return { source: null, url };
    },
  ];
  let detail = "could not reach the image press";
  try {
    for (const attempt of attempts) {
      try {
        return await attempt();
      } catch (error) {
        if (error instanceof PrintError) throw error;
        if (timedOut) throw tooLong();
        if (error instanceof LoadFailure) detail = error.message;
      }
    }
    throw new PrintError("failed", detail);
  } finally {
    clearTimeout(timer);
  }
}
