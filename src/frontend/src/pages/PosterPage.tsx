import NeonPoster from "@/components/NeonPoster";
import PrinterFrame, { type PrinterStatus } from "@/components/PrinterFrame";
import {
  type JamCopy,
  jamCopy,
  usePosterCopyGenerator,
} from "@/lib/posterCopy";
import {
  IMAGE_COOLDOWN_SECONDS,
  IMAGE_TIMEOUT_MS,
  type PosterPrint,
  loadPosterImage,
} from "@/lib/posterImage";
import { type PrintStage, hasChinese } from "@/lib/posterTypes";
import {
  Download,
  Hourglass,
  Printer,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const EXAMPLES = [
  "Neon City Chase",
  "太空午夜",
  "Laser Dreams",
  "Starfighter 1984",
  "Chrome highway at midnight",
];

const TOTAL_TIMEOUT_MS = 80 * 1000;
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const SECONDARY = `label-mono flex min-h-12 items-center justify-center gap-2 rounded-sm border-2 border-accent bg-transparent px-3 text-sm text-accent transition-smooth hover:bg-accent hover:text-accent-foreground hover:shadow-neon-cyan active:translate-x-px active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-accent ${FOCUS}`;

interface Attempt {
  text: string;
  seed: number;
}

interface JamError extends JamCopy {
  id: number;
}

function progressLabel(stage: PrintStage, zh: boolean): string {
  if (stage === "copy") return zh ? "正在撰写文案…" : "Writing copy…";
  if (stage === "image") return zh ? "正在显影图像…" : "Developing image…";
  return zh ? "正在完成印刷…" : "Finishing print…";
}

function cooldownLabel(seconds: number, zh: boolean): string {
  return zh ? `冷却 ${seconds} 秒` : `Cooling ${seconds}s`;
}

function scrollBehaviour(): ScrollBehavior {
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return reduced ? "auto" : "smooth";
}

function freshSeed(): number {
  return Math.floor(Math.random() * 100000);
}

/** Save or open a URL through a temporary link; same-origin blob URLs download directly. */
function saveLink(href: string, filename: string, newTab: boolean) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  if (newTab) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export default function PosterPage() {
  const generate = usePosterCopyGenerator();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const jamRef = useRef<HTMLDivElement | null>(null);
  const retryRef = useRef<HTMLButtonElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const busyRef = useRef(false);
  const cooldownEndsAtRef = useRef(0);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [poster, setPoster] = useState<PosterPrint | null>(null);
  const [lastAttempt, setLastAttempt] = useState<Attempt | null>(null);
  const [seed, setSeed] = useState(freshSeed);
  const [printId, setPrintId] = useState(0);
  const [drawnPrintId, setDrawnPrintId] = useState(0);
  const [status, setStatus] = useState<PrinterStatus>("idle");
  const [stage, setStage] = useState<PrintStage>("copy");
  const [error, setError] = useState<JamError | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const cooling = cooldownLeft > 0;

  /** Hold the press for `seconds` so the next print cannot walk into a 402. */
  function startCooldown(seconds: number) {
    const whole = Math.max(1, Math.ceil(seconds));
    cooldownEndsAtRef.current = Date.now() + whole * 1000;
    setCooldownLeft(whole);
  }

  useEffect(() => {
    if (!cooling) return;
    const id = window.setInterval(() => {
      const left = Math.ceil((cooldownEndsAtRef.current - Date.now()) / 1000);
      setCooldownLeft(left > 0 ? left : 0);
    }, 250);
    return () => window.clearInterval(id);
  }, [cooling]);

  useEffect(() => {
    if (!error) return;
    jamRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    retryRef.current?.focus({ preventScroll: true });
  }, [error]);

  // Bring the finished sheet into view; on a phone the printer sits below the controls.
  useEffect(() => {
    if (status !== "ready" || printId === 0) return;
    stageRef.current?.scrollIntoView({
      block: "start",
      behavior: scrollBehaviour(),
    });
  }, [status, printId]);

  const markDrawn = useCallback((id: number) => setDrawnPrintId(id), []);

  async function run(attempt: Attempt) {
    if (busyRef.current || cooling) return;
    busyRef.current = true;
    const zh = hasChinese(attempt.text);
    setError(null);
    setInputError(null);
    setLastAttempt(attempt);
    setSeed(attempt.seed);
    setStage("copy");
    setStatus("printing");
    const started = Date.now();
    // Any attempt that reaches the image service may have spent a free slot,
    // including one that came back 5xx, so the cooldown starts either way.
    let reachedImage = false;
    try {
      const copy = await generate(attempt.text, attempt.seed);
      setStage("image");
      reachedImage = true;
      const remaining = TOTAL_TIMEOUT_MS - (Date.now() - started);
      const image = await loadPosterImage(
        copy.scene,
        attempt.seed,
        Math.max(10_000, Math.min(IMAGE_TIMEOUT_MS, remaining)),
      );
      setStage("finish");
      setPoster({ copy, image, seed: attempt.seed });
      setPrintId((n) => n + 1);
      setStatus("ready");
      startCooldown(IMAGE_COOLDOWN_SECONDS);
    } catch (e) {
      const copy = jamCopy(e, zh);
      setError((prev) => ({ id: (prev?.id ?? 0) + 1, ...copy }));
      setStatus("jammed");
      if (copy.retryAfterSeconds !== null)
        startCooldown(copy.retryAfterSeconds);
      else if (reachedImage) startCooldown(IMAGE_COOLDOWN_SECONDS);
    } finally {
      busyRef.current = false;
    }
  }

  function handlePrint() {
    const text = input.trim();
    if (!text) {
      setInputError(
        hasChinese(input)
          ? "请先输入标签或一句话。"
          : "Type a tag or a sentence first.",
      );
      return;
    }
    // Same idea again reuses the seed, which reuses the cached picture for free;
    // a new idea gets a new seed so the backend picks a different creative angle.
    const sameIdea = lastAttempt?.text === text;
    void run({ text, seed: sameIdea ? seed : freshSeed() });
  }

  function handleVariant() {
    if (!lastAttempt) return;
    void run({ text: lastAttempt.text, seed: lastAttempt.seed + 1 });
  }

  function handleDownload() {
    if (!poster) return;
    const slug = poster.copy.headline
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32);
    const filename = `midnight-poster-${slug || "print"}.png`;
    const imageUrl = poster.image.url;
    const canvas = canvasRef.current;
    // A picture that only loaded without CORS cannot be exported from the canvas.
    if (!canvas || !poster.image.source) {
      saveLink(imageUrl, filename, true);
      return;
    }
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          saveLink(imageUrl, filename, true);
          return;
        }
        const url = URL.createObjectURL(blob);
        saveLink(url, filename, false);
        window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      }, "image/png");
    } catch {
      saveLink(imageUrl, filename, true);
    }
  }

  const printing = status === "printing";
  const zh = hasChinese(lastAttempt?.text ?? input);
  const busy = error?.kind === "busy";
  const posterReady = Boolean(poster) && status === "ready";
  const canSave = posterReady && drawnPrintId === printId;
  const jam = error ? (
    <div
      ref={jamRef}
      role="alert"
      data-ocid="poster.error_state"
      className={`${busy ? "cool-panel" : "jam-panel"} flex flex-col gap-4 rounded-sm p-4`}
    >
      <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest">
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 rounded-full ${busy ? "led-amber motion-safe:animate-pixel-blink" : "led-red"}`}
        />
        {busy ? (
          <Hourglass className="h-4 w-4" aria-hidden="true" />
        ) : (
          <TriangleAlert className="h-4 w-4" aria-hidden="true" />
        )}
        {error.heading}
      </p>
      <p className="break-words text-sm leading-relaxed text-[oklch(var(--paper))]">
        {error.message}
      </p>
      {lastAttempt && (
        <button
          ref={retryRef}
          type="button"
          data-ocid="poster.retry_button"
          disabled={printing || cooling}
          onClick={() => void run(lastAttempt)}
          className={`label-mono min-h-11 rounded-sm border-2 border-warning px-4 text-warning transition-smooth hover:bg-warning hover:text-warning-foreground disabled:opacity-60 ${FOCUS}`}
        >
          {cooling ? cooldownLabel(cooldownLeft, zh) : error.retry}
        </button>
      )}
    </div>
  ) : null;

  const printLabel = printing
    ? progressLabel(stage, zh)
    : cooling
      ? cooldownLabel(cooldownLeft, zh)
      : "Print";

  return (
    <section
      data-ocid="poster.page"
      className="mx-auto w-full max-w-xl px-4 pb-16 pt-6 sm:pt-8"
    >
      <header className="mb-6 text-center">
        <h1 className="chrome-text text-4xl leading-none tracking-tight sm:text-5xl">
          Midnight Poster Press
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Type a tag or a sentence. The press prints a rough 1980s film-title
          poster, in your language.
        </p>
        <div
          aria-hidden="true"
          className="relative mx-auto mt-4 h-px max-w-sm overflow-hidden"
        >
          <div className="laser-line laser-sweep absolute inset-x-0 top-0" />
        </div>
      </header>

      <div
        data-ocid="poster.controls_panel"
        className="relative rounded-sm border-2 border-border bg-card p-4 shadow-pixel-offset sm:p-5"
      >
        <label
          htmlFor="poster-input"
          className="label-mono mb-2 block text-foreground"
        >
          What's the feature?
        </label>
        <input
          id="poster-input"
          data-ocid="poster.input"
          type="text"
          value={input}
          maxLength={160}
          autoComplete="off"
          placeholder="Give your midnight movie a title or a one-line idea."
          aria-invalid={inputError ? true : undefined}
          aria-describedby={inputError ? "poster-input-error" : undefined}
          onChange={(e) => {
            setInput(e.target.value);
            if (inputError) setInputError(null);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (printing || cooling) return;
            handlePrint();
          }}
          className={`min-h-12 w-full rounded-sm border-2 border-input bg-muted px-4 font-mono text-base text-foreground caret-accent transition-smooth placeholder:text-muted-foreground hover:border-accent ${FOCUS} focus-visible:border-accent`}
        />
        {inputError && (
          <p
            id="poster-input-error"
            data-ocid="poster.input_error_state"
            role="alert"
            className="mt-2 text-sm font-semibold text-warning"
          >
            {inputError}
          </p>
        )}

        <fieldset className="mt-4 min-w-0 border-0 p-0">
          <legend className="sr-only">Example ideas</legend>
          <ul className="flex flex-wrap gap-2">
            {EXAMPLES.map((idea, index) => (
              <li key={idea}>
                <button
                  type="button"
                  data-ocid={`poster.example.${index + 1}`}
                  aria-pressed={input === idea}
                  onClick={() => {
                    setInput(idea);
                    setInputError(null);
                  }}
                  className={`label-mono min-h-11 rounded-none border-2 border-accent px-3 text-[0.7rem] tracking-wider text-accent transition-smooth hover:bg-accent hover:text-accent-foreground active:translate-y-px ${input === idea ? "bg-accent/10" : "bg-transparent"} ${FOCUS}`}
                >
                  {idea}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>

        <button
          type="button"
          data-ocid="poster.primary_button"
          disabled={printing || cooling}
          aria-busy={printing}
          onClick={handlePrint}
          className={`btn-arcade mt-5 flex min-h-14 w-full items-center justify-center gap-3 bg-primary px-6 text-lg text-primary-foreground disabled:cursor-wait ${FOCUS}`}
        >
          <Printer className="h-5 w-5" aria-hidden="true" />
          {printLabel}
        </button>
        <p
          data-ocid="poster.feed_note"
          className="label-mono mt-3 text-center text-[0.6rem] leading-relaxed text-warning/80"
        >
          {cooling
            ? zh
              ? "免费图像印刷机每 45 秒印一张新海报"
              : "Free image press: one new poster every 45 seconds"
            : "Tractor feed ready · 1200 baud"}
        </p>
      </div>

      <div ref={stageRef} className="relative mt-8 scroll-mt-4">
        <div
          aria-hidden="true"
          className="retro-grid pointer-events-none absolute inset-x-[-20%] bottom-0 h-1/3 opacity-40"
        />
        <PrinterFrame
          status={status}
          progress={progressLabel(stage, zh)}
          printId={printId}
          alert={error?.kind ?? null}
          jam={jam}
        >
          {poster ? (
            <NeonPoster
              poster={poster}
              canvasRef={canvasRef}
              printId={printId}
              onRendered={markDrawn}
            />
          ) : null}
        </PrinterFrame>

        {posterReady && (
          <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-3 px-3 sm:px-5">
            <button
              type="button"
              data-ocid="poster.download_button"
              disabled={!canSave}
              onClick={handleDownload}
              className={SECONDARY}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download
            </button>
            <button
              type="button"
              data-ocid="poster.variant_button"
              disabled={printing || cooling}
              onClick={handleVariant}
              className={SECONDARY}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {cooling ? cooldownLabel(cooldownLeft, zh) : "New variant"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
