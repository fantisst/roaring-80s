/** Copy for one poster, written by the backend in the visitor's language. */
export interface PosterCopy {
  headline: string;
  subtitle: string;
  tagline: string;
  /** Literal hex inks (3 to 5) used to tint the overlay text. */
  palette: string[];
  /** Short English visual description for the text-to-image model. */
  scene: string;
}

/** A finished print: copy plus the decoded AI image for the canvas. */
export interface PrintedPoster {
  copy: PosterCopy;
  image: ImageBitmap;
  seed: number;
}

export type PrintStage = "copy" | "image" | "finish";

export type PrintErrorKind = "busy" | "failed";

/** Error that reaches the jam state; `detail` is readable text for the visitor. */
export class PrintError extends Error {
  readonly kind: PrintErrorKind;
  /**
   * Seconds the upstream press asked us to wait, when it said so in a
   * `Retry-After` header. Null when the wait is unknown.
   */
  readonly retryAfterSeconds: number | null;
  constructor(
    kind: PrintErrorKind,
    detail: string,
    retryAfterSeconds: number | null = null,
  ) {
    super(detail);
    this.name = "PrintError";
    this.kind = kind;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export const MIN_PALETTE_COLORS = 3;
export const MAX_PALETTE_COLORS = 5;

/** Faded film-title inks used to pad a short palette; canvas cannot read CSS variables. */
export const DEFAULT_FADED_PALETTE: readonly string[] = [
  "#d9578f",
  "#6fc4d4",
  "#e3b45a",
  "#d97a45",
  "#7f5cb8",
];

const CJK = /[\u3400-\u9FFF\uF900-\uFAFF]/;

export function hasChinese(text: string): boolean {
  return CJK.test(text);
}
