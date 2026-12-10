import { ApiError, TransportError } from "./errors.js";

/** Bounded retries for rate limits and uncharged transient HTTP errors. */
export interface RetryOptions {
  /** Additional attempts after the first request. Defaults to 2, up to 5. */
  readonly maxRetries?: number;
  /** Initial delay when the server does not supply Retry-After. Defaults to 250 ms. */
  readonly baseDelayMs?: number;
  /** Maximum accepted delay. Defaults to 5000 ms, up to 60000 ms. */
  readonly maxDelayMs?: number;
}

export function retryPolicy(retry: boolean | RetryOptions): Required<RetryOptions> {
  const options = typeof retry === "boolean" ? {} : retry;
  const maxRetries = retry === false ? 0 : options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 250;
  const maxDelayMs = options.maxDelayMs ?? 5_000;
  if (!Number.isInteger(maxRetries) || maxRetries < 0 || maxRetries > 5) {
    throw new RangeError("maxRetries must be an integer from 0 to 5.");
  }
  if (![baseDelayMs, maxDelayMs].every(Number.isInteger) ||
      baseDelayMs < 0 || baseDelayMs > 60_000 || maxDelayMs < 0 || maxDelayMs > 60_000) {
    throw new RangeError("Retry delays must be integers from 0 to 60000 milliseconds.");
  }
  return { maxRetries, baseDelayMs, maxDelayMs };
}

export function retryDelay(error: unknown, attempt: number, policy: Required<RetryOptions>): number | undefined {
  if (attempt >= policy.maxRetries || !(error instanceof ApiError) ||
      error.code === "credits_exhausted" || (error.headers.creditsCharged ?? 0) > 0) return;

  const retryAfter = error.headers.retryAfterSeconds;
  const throttled = error.status === 429 && retryAfter !== undefined;
  const uncharged = [502, 503, 504].includes(error.status) && error.headers.creditsCharged === 0;
  if (!throttled && !uncharged) return;
  if (retryAfter !== undefined) {
    const delay = retryAfter * 1_000;
    return delay <= policy.maxDelayMs ? delay : undefined;
  }

  return Math.min(policy.maxDelayMs, policy.baseDelayMs * 2 ** attempt);
}

export function abortError(): TransportError {
  return new TransportError("aborted", "The GramGifts API request was aborted.");
}

export async function waitToRetry(delay: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw abortError();
  if (delay === 0) return;

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, delay);
    function onAbort(): void {
      clearTimeout(timer);
      reject(abortError());
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
