import { TransportError } from "./errors.js";
import type { ResponseHeaders, ResponseMeta } from "./types.js";

export const DEFAULT_BASE_URL = "https://gramgifts.org/v1";
const MAX_RESPONSE_BYTES = 8 * 1024 * 1024;
type JsonObject = Record<string, unknown>;
type QueryValue = string | number | readonly string[] | undefined;

export function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function baseUrl(input: string | URL): string {
  if (typeof input === "string" && (!/^https?:\/\//iu.test(input) || /[\u0000-\u0020\u007f\\]/u.test(input))) {
    throw new TypeError("baseUrl must be an absolute HTTP or HTTPS URL.");
  }
  const url = new URL(input);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(url.protocol === "http:" && local)) ||
    !url.hostname || url.username || url.password || url.port === "0" || /[?#]/u.test(url.href)
  ) {
    throw new TypeError("baseUrl must be an HTTPS API root without credentials, query, or fragment.");
  }
  return url.href.replace(/\/+$/u, "");
}

export function segment(value: string): string {
  if (typeof value !== "string" || !value.trim() || value === "." || value === ".." ||
      /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError("API path parameters must be nonempty strings.");
  }
  return encodeURIComponent(value);
}

export function queryString(query: object): string {
  const encoded = new URLSearchParams();
  for (const [name, value] of Object.entries(query) as [string, QueryValue][]) {
    if (value === undefined) continue;
    if (typeof value === "string" || (typeof value === "number" && Number.isSafeInteger(value))) {
      encoded.set(name, String(value));
    } else if (Array.isArray(value) && value.length === 0) {
      continue;
    } else if (Array.isArray(value) && value.every((part) => typeof part === "string" && part.trim() && !part.includes(","))) {
      encoded.set(name, value.join(","));
    } else {
      throw new TypeError(`Invalid API query value for ${name}.`);
    }
  }
  encoded.sort();
  const text = encoded.toString();
  return text ? `?${text}` : "";
}

export function readHeaders(headers: Headers): ResponseHeaders {
  function count(key: string): number | undefined {
    const raw = headers.get(key);
    if (!raw || !/^\d+$/u.test(raw)) return;
    const value = Number(raw);
    return Number.isSafeInteger(value) ? value : undefined;
  }
  const requestId = headers.get("x-request-id");
  const rateLimit = count("x-ratelimit-limit");
  const creditsRemaining = count("x-api-credits-remaining");
  const creditsCharged = count("x-api-credits-charged");
  const rawRetry = headers.get("retry-after");
  const parsedDate = rawRetry && /^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/u.test(rawRetry)
    ? new Date(rawRetry)
    : undefined;
  const date = parsedDate?.toUTCString() === rawRetry ? parsedDate?.getTime() ?? NaN : NaN;
  const retryAfterSeconds = count("retry-after") ??
    (Number.isFinite(date) ? Math.max(0, Math.ceil((date - Date.now()) / 1000)) : undefined);
  return {
    ...(requestId ? { requestId } : {}),
    ...(rateLimit === undefined ? {} : { rateLimit }),
    ...(creditsRemaining === undefined ? {} : { creditsRemaining }),
    ...(creditsCharged === undefined ? {} : { creditsCharged }),
    ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
  };
}

export function readMeta(value: unknown): ResponseMeta {
  const timestamp = (item: unknown) =>
    item === null || (typeof item === "number" && Number.isSafeInteger(item) && item >= 0);
  if (!isObject(value) || typeof value.requestId !== "string" || !value.requestId ||
      !timestamp(value.checkedAt) || !timestamp(value.sourceTime) ||
      (value.freshness !== "fresh" && value.freshness !== "stale") || typeof value.partial !== "boolean") {
    throw new TransportError("invalid_response", "The API response is missing valid metadata.");
  }
  return value as unknown as ResponseMeta;
}

export async function readJson(response: Response): Promise<unknown> {
  if (!response.body) return null;
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const chunks: string[] = [];
  function decode(chunk?: Uint8Array): string {
    try {
      return decoder.decode(chunk, { stream: chunk !== undefined });
    } catch {
      throw new TransportError("invalid_response", "The API returned invalid UTF-8.");
    }
  }
  let size = 0;
  let completed = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        completed = true;
        break;
      }
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) {
        throw new TransportError("invalid_response", "The API response exceeds the 8 MiB limit.");
      }
      chunks.push(decode(value));
    }
    chunks.push(decode());
  } finally {
    if (!completed) await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
  try {
    return JSON.parse(chunks.join("")) as unknown;
  } catch {
    return null;
  }
}
