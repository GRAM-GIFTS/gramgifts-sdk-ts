import { PageBudget, budgetExceeded, type PaginationOptions, type RateLimiter } from "./controls.js";
import { ApiError, TransportError } from "./errors.js";
import { normalizeGiftSlug, type GiftInput } from "./gift.js";
import { DEFAULT_BASE_URL, baseUrl, isObject, queryString, readHeaders, readJson, readMeta, segment } from "./http.js";
import type {
  BatchGiftsData,
  BatchGiftsQuery,
  CollectionSalesData,
  CollectionSalesQuery,
  CollectionsData,
  CollectionsQuery,
  FloorHistoryData,
  FloorHistoryQuery,
  FloorsData,
  FloorsQuery,
  GiftData,
  GiftQuery,
  GiftSalesData,
  GiftSalesQuery,
  LiquidityData,
  ListingsData,
  ListingsQuery,
  PopulationData,
  SimilarSalesData,
  SimilarSalesQuery,
  TickerData,
  TickerQuery,
  TickersData,
  TickersQuery,
  TraitsData,
  TransactionData,
  ValuationData,
  WalletData,
  WalletQuery,
} from "./models.js";
import { abortError, retryDelay, retryPolicy, waitToRetry, type RetryOptions } from "./retry.js";
import type { ApiResponse, ClientOptions, RequestOptions } from "./types.js";

export { RateLimiter } from "./controls.js";
export type { PaginationOptions } from "./controls.js";
export { ApiError, TransportError } from "./errors.js";
export { normalizeGiftSlug } from "./gift.js";
export type { GiftInput, GiftReference } from "./gift.js";
export { DEFAULT_BASE_URL } from "./http.js";
export type * from "./models.js";
export type { RetryOptions } from "./retry.js";
export type { ApiResponse, ClientOptions, RequestOptions, ResponseHeaders, ResponseMeta } from "./types.js";

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const TOKEN = /^[A-Za-z0-9._~+/-]+=*$/u;

/** Server-side client for the GramGifts API v1. */
export class GramGiftsClient {
  readonly #baseUrl: string;
  #apiKey: string;
  #timeoutMs: number;
  #fetch: typeof globalThis.fetch;
  readonly #retry: Required<RetryOptions>;
  readonly #limiter: RateLimiter | undefined;
  readonly #coalesceRequests: boolean;
  readonly #inFlight = new Map<string, Promise<ApiResponse<unknown>>>();

  /** Use an API key directly, set GRAMGIFTS_API_KEY, or pass client options. */
  constructor(config: ClientOptions | string = {}) {
    const options = typeof config === "string" ? { apiKey: config } : config;
    const apiKey = options.apiKey ?? env?.GRAMGIFTS_API_KEY;
    if (!apiKey || !TOKEN.test(apiKey)) throw new TypeError("A valid GramGifts API key is required.");
    const timeoutMs = options.timeoutMs ?? 15_000;
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2_147_483_647) {
      throw new RangeError("timeoutMs must be a positive integer no greater than 2147483647.");
    }

    this.#baseUrl = baseUrl(options.baseUrl ?? env?.GRAMGIFTS_BASE_URL ?? DEFAULT_BASE_URL);
    this.#apiKey = apiKey;
    this.#timeoutMs = timeoutMs;
    this.#retry = retryPolicy(options.retry ?? false);
    this.#limiter = options.rateLimiter;
    this.#coalesceRequests = options.coalesceRequests ?? false;
    this.#fetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  }

  get baseUrl(): string {
    return this.#baseUrl;
  }

  /** Get a gift’s attributes, images, and floor comparisons. Set include to listing to add active listings. */
  getGift(slug: GiftInput, query: GiftQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<GiftData>> {
    return this.#get(`/gifts/${normalizeGiftSlug(slug)}`, query, options);
  }

  /** Fetch up to ten unique gifts in one API call, preserving first-input order. */
  getGifts(gifts: readonly GiftInput[], query: BatchGiftsQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<BatchGiftsData>> {
    if (!Array.isArray(gifts) || gifts.length < 1 || gifts.length > 10) {
      throw new RangeError("Provide one to ten gift references.");
    }
    const slugs = [...new Set(gifts.map(normalizeGiftSlug))];
    return this.#get("/gifts/batch", { include: query.include, slugs, max_credits: query.maxCredits }, options);
  }

  /** List gift collections. Filter by name and use limit and offset to page through results. */
  listCollections(query: CollectionsQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<CollectionsData>> {
    return this.#get("/collections", query, options);
  }

  /** List the models, backdrops, and symbols in a collection, with available rarity and asset metadata. */
  getCollectionTraits(collection: string, options: RequestOptions = {}): Promise<ApiResponse<TraitsData>> {
    return this.#get(`/collections/${segment(collection)}/traits`, {}, options);
  }

  /** Get floor prices for a collection or selected traits. Pass a market to scope the results. */
  getCollectionFloors(collection: string, query: FloorsQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<FloorsData>> {
    return this.#get(`/collections/${segment(collection)}/floors`, query, options);
  }

  /** Get recorded floor-price points for a collection over the requested time range. */
  getFloorHistory(collection: string, query: FloorHistoryQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<FloorHistoryData>> {
    return this.#get(`/collections/${segment(collection)}/floor-history`, query, options);
  }

  /** Get recorded sales of this exact numbered gift, optionally scoped to a marketplace. */
  getGiftSales(slug: GiftInput, query: GiftSalesQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<GiftSalesData>> {
    return this.#get(`/gifts/${normalizeGiftSlug(slug)}/sales`, query, options);
  }

  /** Get sales of comparable gifts. The response includes the matching criteria used by the API. */
  getSimilarSales(slug: GiftInput, query: SimilarSalesQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<SimilarSalesData>> {
    return this.#get(`/gifts/${normalizeGiftSlug(slug)}/similar-sales`, query, options);
  }

  /** Find recorded sales in a collection with optional trait, market, number, sort, and limit filters. */
  getCollectionSales(collection: string, query: CollectionSalesQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<CollectionSalesData>> {
    return this.#get(`/collections/${segment(collection)}/sales`, query, options);
  }

  /** List active offers by collection, traits, markets, and price bounds. Pass prices as decimal strings. */
  listListings(query: ListingsQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<ListingsData>> {
    return this.#get("/listings", query, options);
  }

  /** Get the estimated value range and confidence for a gift using available comparable sales. */
  getValuation(slug: GiftInput, options: RequestOptions = {}): Promise<ApiResponse<ValuationData>> {
    return this.#get(`/gifts/${normalizeGiftSlug(slug)}/valuation`, {}, options);
  }

  /** Get observed sales activity, active supply, and liquidity metrics for a gift. */
  getLiquidity(slug: GiftInput, options: RequestOptions = {}): Promise<ApiResponse<LiquidityData>> {
    return this.#get(`/gifts/${normalizeGiftSlug(slug)}/liquidity`, {}, options);
  }

  /** Get the observed population of gifts matching the requested gift’s traits. */
  getPopulation(slug: GiftInput, options: RequestOptions = {}): Promise<ApiResponse<PopulationData>> {
    return this.#get(`/gifts/${normalizeGiftSlug(slug)}/population`, {}, options);
  }

  /** Read a TON wallet’s balances and available transaction and asset sections. */
  getWallet(address: string, query: WalletQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<WalletData>> {
    return this.#get(`/ton/wallets/${segment(address)}`, query, options);
  }

  /** Get TON transaction details, including status, fees, and inbound and outbound messages. */
  getTransaction(hash: string, options: RequestOptions = {}): Promise<ApiResponse<TransactionData>> {
    return this.#get(`/ton/transactions/${segment(hash)}`, {}, options);
  }

  /** List current ticker summaries. Optionally select the symbols to return. */
  listTickers(query: TickersQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<TickersData>> {
    return this.#get("/tickers", query, options);
  }

  /** Get price and market details for a single ticker in the selected quote currency. */
  getTicker(symbol: string, query: TickerQuery = {}, options: RequestOptions = {}): Promise<ApiResponse<TickerData>> {
    return this.#get(`/tickers/${segment(symbol)}`, query, options);
  }

  /** Yield collections lazily, requesting the next page only as needed. */
  async *iterateCollections(
    query: CollectionsQuery = {},
    options: RequestOptions & PaginationOptions = {},
  ): AsyncGenerator<CollectionsData["items"][number], void, undefined> {
    const budget = new PageBudget(options);
    let offset = query.offset ?? 0;
    while (budget.hasNext && offset <= 20_000) {
      const result = await this.#page<CollectionsData>("/collections", { ...query, offset }, options, budget);
      if (!result) return;
      const { data } = result;
      if (!Array.isArray(data.items) || !data.items.every(isObject) || !("nextOffset" in data)) {
        throw new TransportError("invalid_response", "The API returned an invalid collections page.");
      }
      yield* data.items;
      if (data.nextOffset === null) return;
      if (!Number.isSafeInteger(data.nextOffset) || data.nextOffset <= offset) {
        throw new TransportError("invalid_response", "The API returned a non-advancing collection offset.");
      }
      offset = data.nextOffset;
    }
  }

  /** Yield listing pages with response metadata. Stops when the market reports no deeper page. */
  async *iterateListings(query: ListingsQuery = {}, options: RequestOptions & PaginationOptions = {}): AsyncGenerator<ApiResponse<ListingsData>> {
    const budget = new PageBudget(options, 10);
    for (let page = query.page ?? 1; page <= 100 && budget.hasNext; page++) {
      const result = await this.#page<ListingsData>("/listings", { ...query, page }, options, budget);
      if (!result) return;
      if (result.data.page !== page || !Array.isArray(result.data.items)) {
        throw new TransportError("invalid_response", "The API returned an invalid listings page.");
      }
      yield result;
      if (result.data.deeper !== true || result.data.items.length === 0) return;
    }
  }

  /** Yield wallet pages until the available sections are shorter than the page size. */
  async *iterateWallet(address: string, query: WalletQuery = {}, options: RequestOptions & PaginationOptions = {}): AsyncGenerator<ApiResponse<WalletData>> {
    const path = "/ton/wallets/" + segment(address);
    const budget = new PageBudget(options, 10);
    const limit = query.limit ?? 10;
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new RangeError("Wallet limit must be from 1 to 50.");
    for (let offset = query.offset ?? 0; offset <= 10_000 && budget.hasNext; offset += limit) {
      const result = await this.#page<WalletData>(path, { limit, offset }, options, budget);
      if (!result) return;
      const data = result.data;
      if (data.offset !== offset || data.limit !== limit) {
        throw new TransportError("invalid_response", "The API returned an invalid wallet page.");
      }
      yield result;
      if (![data.transactions, data.nfts, data.jettons].some((section) => Array.isArray(section) && section.length >= limit)) return;
    }
  }

  async #page<T>(path: string, query: object, options: RequestOptions, budget: PageBudget): Promise<ApiResponse<T> | undefined> {
    try {
      const result = await this.#get<T>(path, { ...query, max_credits: budget.remaining }, options);
      budget.accept(result.headers);
      return result;
    } catch (error) {
      if (budget.remaining !== undefined && budgetExceeded(error)) return;
      throw error;
    }
  }

  async #get<T>(path: string, query: object, options: RequestOptions): Promise<ApiResponse<T>> {
    const url = this.baseUrl + path + queryString(query);
    if (!this.#coalesceRequests || options.signal) return this.#send<T>(url, options.signal);
    const pending = this.#inFlight.get(url);
    if (pending) return pending as Promise<ApiResponse<T>>;
    const request = this.#send<T>(url).finally(() => this.#inFlight.delete(url));
    this.#inFlight.set(url, request);
    return request;
  }

  async #send<T>(url: string, signal?: AbortSignal): Promise<ApiResponse<T>> {
    for (let attempt = 0; ; attempt++) {
      if (signal?.aborted) throw abortError();
      await this.#limiter?.wait(signal);
      try {
        return await this.#request<T>(url, signal);
      } catch (error) {
        const delay = retryDelay(error, attempt, this.#retry);
        if (delay === undefined) throw error;
        await waitToRetry(delay, signal);
      }
    }
  }

  async #request<T>(url: string, cancellation?: AbortSignal): Promise<ApiResponse<T>> {
    const timeout = AbortSignal.timeout(this.#timeoutMs);
    const signal = cancellation ? AbortSignal.any([cancellation, timeout]) : timeout;
    try {
      const response = await this.#fetch(url, {
        method: "GET",
        headers: {
          accept: "application/json, application/problem+json",
          authorization: `Bearer ${this.#apiKey}`,
        },
        redirect: "manual",
        cache: "no-store",
        signal,
      });
      const headers = readHeaders(response.headers);
      const body = await readJson(response);
      if (!response.ok) {
        const problem = isObject(body) ? body : {};
        const safe = (value: string) => value.replaceAll(this.#apiKey, "[redacted]");
        const requestId = headers.requestId ?? (typeof problem.requestId === "string" ? problem.requestId : undefined);
        const errorHeaders = requestId ? { ...headers, requestId: safe(requestId) } : headers;
        throw new ApiError(
          response.status,
          typeof problem.code === "string" ? safe(problem.code) : "http_error",
          typeof problem.detail === "string" ? safe(problem.detail) : `GramGifts API returned HTTP ${response.status}.`,
          errorHeaders,
        );
      }
      if (!isObject(body) || !isObject(body.data)) {
        throw new TransportError("invalid_response", "The API returned an invalid response envelope.");
      }
      return { data: body.data as T, meta: readMeta(body.meta), headers };
    } catch (error) {
      if (error instanceof ApiError || error instanceof TransportError) throw error;
      if (signal.aborted) {
        if (timeout.aborted && signal.reason === timeout.reason) {
          throw new TransportError("timeout", "The GramGifts API request timed out.");
        }
        throw abortError();
      }
      throw new TransportError("network", "The GramGifts API request failed.");
    }
  }
}
