import { type Result, createActor } from "@/backend";
import { useActor } from "@caffeineai/core-infrastructure";
import { useCallback } from "react";
import {
  DEFAULT_FADED_PALETTE,
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  type PosterCopy,
  PrintError,
  type PrintErrorKind,
} from "./posterTypes";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
/** Copy step deadline; the image step has its own deadline in posterImage.ts. */
export const COPY_TIMEOUT_MS = 45 * 1000;

function clip(text: string, max: number): string {
  const chars = Array.from(text.trim().replace(/\s+/g, " "));
  return chars.length <= max ? chars.join("") : chars.slice(0, max).join("");
}

function extractJson(raw: string): unknown {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new PrintError("failed", "the AI did not return poster copy");
  }
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new PrintError("failed", "the poster copy was unreadable");
  }
}

function normalizePalette(value: unknown): string[] {
  const colors = Array.isArray(value)
    ? value
        .filter(
          (c): c is string => typeof c === "string" && HEX_COLOR.test(c.trim()),
        )
        .map((c) => c.trim().toLowerCase())
    : [];
  const unique = Array.from(new Set(colors)).slice(0, MAX_PALETTE_COLORS);
  for (const fallback of DEFAULT_FADED_PALETTE) {
    if (unique.length >= MIN_PALETTE_COLORS) break;
    if (!unique.includes(fallback)) unique.push(fallback);
  }
  return unique;
}

/** Validate and normalise model output into poster copy; throws a PrintError when unusable. */
export function parsePosterCopy(raw: string): PosterCopy {
  const data = extractJson(raw);
  if (typeof data !== "object" || data === null) {
    throw new PrintError("failed", "the poster copy was empty");
  }
  const record = data as Record<string, unknown>;
  const text = (key: string, max: number) =>
    typeof record[key] === "string" ? clip(record[key] as string, max) : "";
  const headline = text("headline", 28);
  if (!headline) {
    throw new PrintError("failed", "the poster had no headline");
  }
  const motif = text("motif", 60);
  const scene =
    text("scene", 320) ||
    `retro film title scene${motif ? ` with ${motif}` : ""}, starfield above a glowing grid horizon`;
  return {
    headline,
    subtitle: text("subtitle", 44),
    tagline: text("tagline", 36),
    palette: normalizePalette(record.palette),
    scene,
  };
}

/** Readable one-line text from an unknown thrown value, or "" when it is technical noise. */
export function readableMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const line = raw.split("\n")[0]?.trim() ?? "";
  if (
    !line ||
    line.length > 180 ||
    /reject code|canister|0x[0-9a-f]{8}/i.test(line)
  ) {
    return "";
  }
  return line.replace(/[.。!！\s]+$/u, "");
}

/** Chinese wording for every failure detail the press itself produces. */
const ZH_DETAILS: ReadonlyArray<[RegExp, string]> = [
  [/^type a tag or a sentence first$/i, "请先输入标签或一句话"],
  [/^the press is still warming up$/i, "印刷机还在预热"],
  [/^could not reach the poster press$/i, "无法连接文案印刷机"],
  [/^the copy step timed out$/i, "撰写文案超时"],
  [/^the printer jammed$/i, "印刷机卡纸了"],
  [/^the AI did not return poster copy$/i, "AI 没有返回海报文案"],
  [/^the poster copy was unreadable$/i, "海报文案无法读取"],
  [/^the poster copy was empty$/i, "海报文案为空"],
  [/^the poster had no headline$/i, "海报缺少标题"],
  [/^the image took too long to develop$/i, "图像显影超时"],
  [/^the image press is cooling down$/i, "图像印刷机正在冷却"],
  [/^could not reach the image press$/i, "无法连接图像印刷机"],
  [/^the image press did not return a picture$/i, "图像印刷机没有返回图片"],
  [/^the image download broke off$/i, "图像下载中断"],
  [/^the image press returned an empty picture$/i, "图像印刷机返回了空白图片"],
  [/^the picture could not be decoded$/i, "图片无法解码"],
  [
    /^the image press does not serve localhost, so open the deployed site$/i,
    "图像印刷机不接受 localhost 的请求，请打开已部署的网址",
  ],
  [/^the image press refused this request$/i, "图像印刷机拒绝了这次请求"],
  // Backend wording; these arrive as whole sentences, so they are not anchored.
  [/hourly print limit reached/i, "已达到每小时打印上限，请过几分钟再试"],
  [/print speed limit/i, "打印太频繁，请等几秒再印一张"],
  [/that text is too long/i, "输入太长了，请控制在 500 字以内"],
];

function zhDetail(detail: string): string {
  const status = /^the image press answered with error (\d+)$/i.exec(detail);
  if (status) return `图像印刷机返回错误 ${status[1]}`;
  for (const [pattern, text] of ZH_DETAILS) {
    if (pattern.test(detail)) return text;
  }
  // Unknown English detail is dropped so no English fragment reaches Chinese copy.
  return /[\u3400-\u9FFF]/.test(detail) ? detail : "";
}

export interface JamCopy {
  /** `busy` is a cooldown the visitor only has to wait out; `failed` is a real jam. */
  kind: PrintErrorKind;
  heading: string;
  message: string;
  retry: string;
  /** Seconds to wait before Retry can work, when the press told us. */
  retryAfterSeconds: number | null;
}

/**
 * Panel copy, fully Chinese for Chinese input and fully English otherwise.
 * A cooldown reads as the machine warming its platen, not as a paper jam,
 * because the visitor did nothing wrong and only has to wait.
 */
export function jamCopy(error: unknown, zh: boolean): JamCopy {
  const retry = zh ? "重试" : "Retry";
  if (error instanceof PrintError && error.kind === "busy") {
    const seconds = error.retryAfterSeconds;
    const heading = zh ? "冷却中" : "Cooling down";
    if (seconds !== null) {
      return {
        kind: "busy",
        heading,
        retry,
        retryAfterSeconds: seconds,
        message: zh
          ? `免费图像印刷机每 45 秒只印一张新海报。请等 ${seconds} 秒，倒数结束后再按“重试”。`
          : `The free image press makes one new poster every 45 seconds. Wait ${seconds} seconds, then press Retry.`,
      };
    }
    // No stated wait: this is the shared hourly copy budget, so pass its reason on.
    const raw = error.message.trim().replace(/[.。!！\s]+$/u, "");
    const text = zh ? zhDetail(raw) : raw;
    return {
      kind: "busy",
      heading,
      retry,
      retryAfterSeconds: null,
      message: zh
        ? `印刷机正忙${text ? `：${text}` : "，请稍等片刻"}。`
        : `The press is busy${text ? `: ${text}` : ""}. Wait a little while, then press Retry.`,
    };
  }
  const heading = zh ? "卡纸" : "Paper jam";
  const raw = error instanceof Error ? error.message.trim() : "";
  const detail = raw.replace(/[.。!！\s]+$/u, "");
  if (zh) {
    const text = detail ? zhDetail(detail) : "";
    return {
      kind: "failed",
      heading,
      retry,
      retryAfterSeconds: null,
      message: `无法打印${text ? `：${text}` : ""}。请按“重试”再试一次。`,
    };
  }
  return {
    kind: "failed",
    heading,
    retry,
    retryAfterSeconds: null,
    message: `Could not print${detail ? `: ${detail}` : ""}. Press Retry to try again.`,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new PrintError("failed", "the copy step timed out")),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** Hook returning (input, variantSeed) => poster copy, generated by the backend for any visitor. */
export function usePosterCopyGenerator() {
  const { actor } = useActor(createActor);
  return useCallback(
    async (input: string, variantSeed: number): Promise<PosterCopy> => {
      const text = input.trim();
      if (!text)
        throw new PrintError("failed", "type a tag or a sentence first");
      if (!actor) {
        throw new PrintError("failed", "the press is still warming up");
      }
      const seed = Math.abs(Math.trunc(variantSeed));
      let result: Result;
      try {
        result = await withTimeout(
          actor.generatePosterCopy(text, BigInt(seed)),
          COPY_TIMEOUT_MS,
        );
      } catch (error) {
        if (error instanceof PrintError) throw error;
        throw new PrintError(
          "failed",
          readableMessage(error) || "could not reach the poster press",
        );
      }
      if (result.__kind__ === "err") {
        const reason = result.err.trim().replace(/[.。!！\s]+$/u, "");
        if (/limit|busy/i.test(reason)) throw new PrintError("busy", reason);
        throw new PrintError("failed", reason || "the printer jammed");
      }
      return parsePosterCopy(result.ok);
    },
    [actor],
  );
}
