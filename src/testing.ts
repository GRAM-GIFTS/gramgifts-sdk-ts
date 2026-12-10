import type { ResponseMeta } from "./types.js";

export interface MockReply {
  readonly status?: number;
  readonly body: unknown;
  readonly headers?: Record<string, string>;
}

/** Make a successful or stale response with deterministic metadata. */
export function mockSuccess(data: object, meta: Partial<ResponseMeta> = {}, creditsCharged = 1): MockReply {
  return {
    body: {
      data,
      meta: { requestId: "test-request", checkedAt: 0, sourceTime: 0, freshness: "fresh", partial: false, ...meta },
    },
    headers: { "X-API-Credits-Charged": String(creditsCharged) },
  };
}

/** Make a structured API error, such as a rate limit or exhausted credits. */
export function mockProblem(status: number, code: string, headers: Record<string, string> = {}): MockReply {
  return {
    status,
    body: { status, code, detail: "Mock GramGifts API error.", requestId: "test-request" },
    headers,
  };
}

/** Return a local Fetch implementation and a log of URLs. Supply one reply per request. */
export function mockFetch(...replies: readonly MockReply[]): {
  readonly fetch: typeof globalThis.fetch;
  readonly requests: readonly string[];
} {
  const requests: string[] = [];
  return {
    requests,
    fetch: async (input, init) => {
      init?.signal?.throwIfAborted();
      const reply = replies[requests.length];
      requests.push(input instanceof Request ? input.url : String(input));
      if (!reply) throw new Error("No mock GramGifts response remains.");
      return Response.json(reply.body, { status: reply.status ?? 200, headers: reply.headers ?? {} });
    },
  };
}
