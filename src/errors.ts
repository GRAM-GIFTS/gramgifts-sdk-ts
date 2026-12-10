import type { ResponseHeaders } from "./types.js";

export class ApiError extends Error {
  override readonly name = "ApiError";

  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly headers: ResponseHeaders,
  ) {
    super(message);
  }
}

export class TransportError extends Error {
  override readonly name = "TransportError";

  constructor(readonly code: "timeout" | "aborted" | "network" | "invalid_response", message: string) {
    super(message);
  }
}
