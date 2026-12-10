import { ApiError, TransportError } from "./errors.js";
import { waitToRetry } from "./retry.js";
import type { ResponseHeaders } from "./types.js";

/** Request pacing shared by every client that receives this instance. */
export class RateLimiter {
  #next = 0;
  readonly #interval: number;

  constructor(requestsPerSecond: number) {
    if (!Number.isFinite(requestsPerSecond) || requestsPerSecond < 1 || requestsPerSecond > 1_000) {
      throw new RangeError("requestsPerSecond must be between 1 and 1000.");
    }
    this.#interval = 1_000 / requestsPerSecond;
  }

  /** Wait until the next request slot is available. */
  async wait(signal?: AbortSignal): Promise<void> {
    const now = performance.now();
    const slot = Math.max(now, this.#next);
    this.#next = slot + this.#interval;
    await waitToRetry(Math.ceil(slot - now), signal);
  }
}

/** Limits for an iterator. maxCredits is enforced by the API before each page is charged. */
export interface PaginationOptions {
  readonly maxPages?: number;
  readonly maxCredits?: number;
}

export class PageBudget {
  readonly #maxPages: number;
  #pages = 0;
  remaining: number | undefined;

  constructor(options: PaginationOptions, defaultPages = Infinity) {
    for (const value of [options.maxPages, options.maxCredits]) {
      if (value !== undefined && (!Number.isSafeInteger(value) || value < 0 || value > 999_999_999)) {
        throw new RangeError("Pagination limits must be nonnegative integers of at most nine digits.");
      }
    }
    this.#maxPages = options.maxPages ?? defaultPages;
    this.remaining = options.maxCredits;
  }

  get hasNext(): boolean {
    return this.#pages < this.#maxPages && this.remaining !== 0;
  }

  accept(headers: ResponseHeaders): void {
    this.#pages++;
    if (this.remaining === undefined) return;
    if (headers.creditsCharged === undefined || headers.creditsCharged > this.remaining) {
      throw new TransportError("invalid_response", "The API did not confirm the requested credit budget.");
    }
    this.remaining -= headers.creditsCharged;
  }
}

export function budgetExceeded(error: unknown): boolean {
  return error instanceof ApiError && error.status === 422 && error.code === "credit_budget_exceeded";
}
