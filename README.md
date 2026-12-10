<p align="center">
  <img src="https://i.ibb.co/by0V6nQ/ts-banner.png" alt="GramGifts SDK for TypeScript" width="840">
</p>

<h1 align="center">GramGifts SDK for TypeScript</h1>

<p align="center">
  <img alt="SDK version 1.0.0" src="https://img.shields.io/badge/SDK-1.0.0-3178C6">
  <img alt="Node.js 22.12+" src="https://img.shields.io/badge/Node.js-22.12%2B-3C873A?logo=nodedotjs">
  <a href="https://www.npmjs.com/package/@gramgifts/sdk"><img alt="@gramgifts/sdk" src="https://img.shields.io/badge/npm-%40gramgifts%2Fsdk-CB3837?logo=npm"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-2D8A59"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#configuration">Configuration</a> ·
  <a href="#api-methods">API methods</a> ·
  <a href="https://gramgifts.org/api-reference">API reference</a>
</p>

The official GramGifts API v1 SDK. Typed ESM client with native Fetch and no runtime dependencies.

## Quick start

Requires Node.js 22.12+. Install `@gramgifts/sdk` from its package registry.

```sh
npm install @gramgifts/sdk
```

Create an application key in **Developer Hub → Developer API** and store it on your server as `GRAMGIFTS_API_KEY`.

```ts
import { GramGiftsClient } from "@gramgifts/sdk";

const api = new GramGiftsClient();
const { data } = await api.getGift("https://t.me/nft/PlushPepe-1");

console.log(data.model?.name, data.floors);
```

### Filters and options

Gift methods accept Telegram links, compact IDs, and a collection name plus gift number. Paste the link directly or pass the name and number as shown below. The client validates the input locally and sends the request to your configured API root.

```ts
import { GramGiftsClient } from "@gramgifts/sdk";

const api = new GramGiftsClient({
  timeoutMs: 8_000,
  retry: { maxRetries: 2, baseDelayMs: 250, maxDelayMs: 5_000 },
});

const gift = { collection: "Plush Pepe", number: 1 };
const result = await api.getGift(
  gift,
  { include: "listing" },
  { signal: AbortSignal.timeout(3_000) },
);
const sales = await api.getSimilarSales(gift, { market: "telegram", limit: 5 });

console.log(result.meta.freshness, result.headers.creditsRemaining, sales.data.items);
```

## Configuration

| Setting | Option |
| --- | --- |
| API key | `GRAMGIFTS_API_KEY` or `apiKey` or `new GramGiftsClient(apiKey)` |
| API root | `GRAMGIFTS_BASE_URL` or `baseUrl`. Defaults to `https://gramgifts.org/v1` |
| Timeout | `timeoutMs` in milliseconds |
| Transport | `fetch:`, a Fetch-compatible implementation |
| Retries | `retry` defaults to false |

### Retries

`retry: true` enables the defaults. Pass `RetryOptions` to set the attempt limit and delays in milliseconds. The default retry policy allows two additional attempts, starts with a 250 ms delay where the server gives no delay, and skips any `Retry-After` longer than five seconds.

Retries cover HTTP 429 with a valid `Retry-After` and HTTP 502, 503, or 504 when the response explicitly reports zero credits charged. Exhausted credits, charged responses, timeouts, and transport failures are surfaced to the caller.

## Response and errors

Read the result from `data`, use `meta.freshness` to check how current it is, and check `headers.`creditsRemaining`` for the remaining credit balance. Decimal prices and raw nano amounts stay as strings to preserve precision.

`ApiError` / `TransportError` distinguish HTTP errors from transport failures. Open any method in your IDE for its purpose and available filters. Use `iterateCollections` for lazy collection pagination.

## Bulk gift lookup

Use `getGifts` to fetch up to ten gifts in one call. Duplicate references count once. Results stay in first-appearance order and include the API error for any gift the server couldn’t return. Each unique gift uses the current gift-details credit rate.

```ts
import { GramGiftsClient } from "@gramgifts/sdk";

const api = new GramGiftsClient();
const { data } = await api.getGifts([
  "https://t.me/nft/PlushPepe-1",
  { collection: "Resistance Dog", number: 275 },
]);

for (const item of data.items) {
  if (item.ok) console.log(item.data.model?.name);
  else console.error(item.slug, item.error.code);
}
```

## Control request usage

`iterateListings` and `iterateWallet` yield complete page responses. `iterateCollections` yields individual collections. Set a page limit to stop before the next request, or set a credit budget to have the API check the remaining allowance before charging each page. The iterator ends when the next page would exceed that budget.

Set the limiter to your account’s requests-per-second allowance and reuse it across clients in the same process. Overlapping identical requests share a response within the same client when `coalesceRequests` is enabled. Requests with their own `AbortSignal` run independently.

```ts
import { GramGiftsClient, RateLimiter } from "@gramgifts/sdk";

const limiter = new RateLimiter(2);
const api = new GramGiftsClient({ rateLimiter: limiter, coalesceRequests: true });

for await (const page of api.iterateListings({ collection: "Plush Pepe" }, {
  maxPages: 3,
  maxCredits: 18,
})) {
  console.log(page.data.items);
}
```

## Test your integration

Use `mockFetch`, `mockSuccess`, and `mockProblem` from `@gramgifts/sdk/testing` to simulate fresh or stale results, rate limits, and exhausted credits. Use a test key and a mock transport to run your tests locally without using API credits.

```ts
import { GramGiftsClient } from "@gramgifts/sdk";
import { mockFetch, mockSuccess } from "@gramgifts/sdk/testing";

const mock = mockFetch(mockSuccess({ items: [] }, { freshness: "stale" }));
const api = new GramGiftsClient({ apiKey: "test-key", fetch: mock.fetch });

const result = await api.listCollections();
console.log(result.meta.freshness, mock.requests.length);
```

## API methods

| Area | Methods |
| --- | --- |
| Gifts | `getGift`, `getGifts`, `getGiftSales`, `getSimilarSales`, `getValuation`, `getLiquidity`, `getPopulation` |
| Collections | `listCollections`, `getCollectionTraits`, `getCollectionFloors`, `getFloorHistory`, `getCollectionSales` |
| Listings | `listListings` |
| TON | `getWallet`, `getTransaction` |
| Tickers | `listTickers`, `getTicker` |

See the API reference for response schemas, filter values, and plan-dependent credit costs. [GramGifts API reference](https://gramgifts.org/api-reference)

## License

[MIT](LICENSE)
