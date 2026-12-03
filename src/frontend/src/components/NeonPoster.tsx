import type { PosterPrint } from "@/lib/posterImage";
import {
  POSTER_FONT_SPECS,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  renderPoster,
} from "@/lib/posterRender";
import { type RefObject, useEffect } from "react";

interface NeonPosterProps {
  poster: PosterPrint;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** Identifies this print, so the page knows which one finished drawing. */
  printId: number;
  /** Called once this print is fully drawn and safe to export. */
  onRendered: (printId: number) => void;
}

/**
 * Composited AI poster on a canvas; the same canvas is what gets downloaded.
 * When the picture could only load without CORS it sits under the canvas, which
 * then carries just the title overlay and the retro finish.
 */
export default function NeonPoster({
  poster,
  canvasRef,
  printId,
  onRendered,
}: NeonPosterProps) {
  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;
      renderPoster(canvas, poster.image.source, poster.copy, poster.seed);
      // Download stays closed until this runs, so no one can save a blank canvas.
      onRendered(printId);
    };
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    if (!fonts) {
      draw();
      return;
    }
    const sample = `${poster.copy.headline}${poster.copy.subtitle}${poster.copy.tagline}`;
    Promise.all(POSTER_FONT_SPECS.map((spec) => fonts.load(spec, sample)))
      .catch(() => undefined)
      .then(draw);
    return () => {
      cancelled = true;
    };
  }, [poster, canvasRef, printId, onRendered]);

  const { headline, subtitle, tagline } = poster.copy;
  const layered = poster.image.source === null;
  return (
    <div className="relative aspect-[2/3] w-full overflow-hidden bg-background">
      {layered && (
        <img
          src={poster.image.url}
          alt=""
          aria-hidden="true"
          data-ocid="poster.image"
          className="absolute inset-0 h-full w-full object-cover contrast-125 saturate-[.8] sepia-[.2]"
        />
      )}
      <canvas
        ref={canvasRef}
        width={POSTER_WIDTH}
        height={POSTER_HEIGHT}
        data-ocid="poster.canvas_target"
        role="img"
        aria-label={`Poster: ${headline}. ${subtitle} ${tagline}`.trim()}
        className="absolute inset-0 block h-full w-full"
      />
    </div>
  );
}
