import type { ReactNode } from "react";

export type PrinterStatus = "idle" | "printing" | "jammed" | "ready";

interface PrinterFrameProps {
  status: PrinterStatus;
  /** Progress text while printing, e.g. "Writing copy…". */
  progress: string;
  /** Changes with every finished poster so the feed animation restarts. */
  printId: number;
  /** `busy` is a cooldown the machine recovers from on its own; `failed` is a jam. */
  alert: "busy" | "failed" | null;
  /** Cooldown or jam message with its Retry, shown on the paper. */
  jam: ReactNode;
  /** The finished poster, shown when ready. */
  children: ReactNode;
}

function PerforationStrip() {
  return (
    <div
      aria-hidden="true"
      className="paper-perforation w-5 shrink-0 bg-[oklch(var(--paper))] sm:w-6"
    />
  );
}

export default function PrinterFrame({
  status,
  progress,
  printId,
  alert,
  jam,
  children,
}: PrinterFrameProps) {
  const stopped = status === "jammed";
  const jammed = stopped && alert !== "busy";
  const printing = status === "printing";
  const lampLabel = jammed ? "Jam" : stopped ? "Cool" : "Busy";
  const lampLit = stopped || printing;

  return (
    <div data-ocid="printer.panel" className="mx-auto w-full max-w-md">
      <div
        data-ocid={stopped ? "printer.jam_state" : undefined}
        className={`printer-body relative z-10 px-4 pb-5 pt-4 sm:px-6 ${jammed ? "printer-jam shadow-jam" : ""}`}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-8 w-4/5 rounded-sm bg-[repeating-linear-gradient(90deg,oklch(var(--printer-shade))_0_3px,transparent_3px_8px)]"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="label-mono shrink-0 text-[0.65rem] opacity-70">
            MP-84
            <span className="hidden sm:inline"> · Midnight Press</span>
          </span>
          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="flex items-center gap-1.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${lampLit ? "led-red motion-safe:animate-pixel-blink" : "led-red opacity-30"}`}
              />
              <span className="label-mono text-[0.55rem] opacity-70">
                {lampLabel}
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className={`h-2.5 w-2.5 rounded-full led-green ${lampLit ? "opacity-30" : ""}`}
              />
              <span className="label-mono text-[0.55rem] opacity-70">
                On line
              </span>
            </span>
          </div>
        </div>
        <div
          aria-hidden="true"
          className={`mt-3 h-3 w-full ${jammed ? "jam-stripe" : "printer-slot"}`}
        />
      </div>

      <div className="relative -mt-2 flex justify-center px-3 sm:px-5">
        <div className="flex w-full overflow-hidden rounded-b-sm bg-[oklch(var(--paper))] shadow-poster">
          <PerforationStrip />
          <div
            className={`relative min-w-0 flex-1 ${printing ? "motion-safe:animate-paper-jitter" : ""}`}
          >
            {status === "ready" ? (
              <div
                key={printId}
                data-ocid="printer.paper"
                className="print-reveal relative color-bleed"
              >
                {children}
              </div>
            ) : stopped ? (
              <div className="flex w-full flex-col items-stretch justify-center gap-4 bg-[oklch(var(--paper))] p-4 sm:p-6">
                <div
                  aria-hidden="true"
                  className={`h-4 w-full ${jammed ? "jam-stripe" : "cooling-stripe"}`}
                />
                {jam}
                <div
                  aria-hidden="true"
                  className={`h-4 w-full ${jammed ? "jam-stripe" : "cooling-stripe"}`}
                />
              </div>
            ) : (
              // Idle and printing stay a short strip of tractor paper, so the
              // input and Print sit above the fold; the sheet only unrolls to
              // full 2:3 once there is a poster on it.
              <div
                data-ocid={
                  printing ? "printer.loading_state" : "printer.empty_state"
                }
                className="flex h-28 w-full items-center gap-4 bg-[oklch(var(--paper))] px-5 text-left text-[oklch(var(--printer-ink))] sm:h-32"
              >
                <div
                  aria-hidden="true"
                  className="pixel-dots h-12 w-12 shrink-0 rounded-sm bg-[oklch(var(--printer-shade))]"
                />
                <div className="min-w-0">
                  <p className="label-mono" aria-live="polite">
                    {printing ? progress : "Paper ready"}
                  </p>
                  <p className="mt-1 text-sm opacity-75">
                    {printing
                      ? "Stay tuned — the feature presentation is developing."
                      : "Your poster feeds out here."}
                  </p>
                </div>
              </div>
            )}
          </div>
          <PerforationStrip />
        </div>
      </div>
    </div>
  );
}
