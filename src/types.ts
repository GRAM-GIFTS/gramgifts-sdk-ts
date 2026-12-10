import type { RateLimiter } from "./controls.js";
import type { RetryOptions } from "./retry.js";

export interface ResponseMeta {
  readonly requestId: string;
  readonly checkedAt: number | null;
  readonly sourceTime: number | null;
  readonly freshness: "fresh" | "stale";
  readonly partial: boolean;
}

export interface ResponseHeaders {
  readonly requestId?: string;
  readonly rateLimit?: number;
  readonly creditsRemaining?: number;
  readonly creditsCharged?: number;
  readonly retryAfterSeconds?: number;
}

export interface ApiResponse<T> {
  readonly data: T;
  readonly meta: ResponseMeta;
  readonly headers: ResponseHeaders;
}

export interface RequestOptions {
  readonly signal?: AbortSignal;
}

export interface ClientOptions {
  /** Bearer token. Defaults to GRAMGIFTS_API_KEY. */
  readonly apiKey?: string;
  /** Versioned API root. Defaults to GRAMGIFTS_BASE_URL or https://gramgifts.org/v1. */
  readonly baseUrl?: string | URL;
  /** Deadline for each request attempt in milliseconds. Defaults to 15000. */
  readonly timeoutMs?: number;
  /** Fetch-compatible transport. Defaults to the runtime's native fetch. */
  readonly fetch?: typeof globalThis.fetch;
  /** Opt in to bounded retries, or provide a custom retry policy. Defaults to false. */
  readonly retry?: boolean | RetryOptions;
  /** Optional request pacing. Share the limiter between clients using the same account. */
  readonly rateLimiter?: RateLimiter;
  /** Share identical in-flight requests without individual AbortSignals. Defaults to false. */
  readonly coalesceRequests?: boolean;
}
