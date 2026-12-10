import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ApiError, GramGiftsClient, TransportError, normalizeGiftSlug } from "../dist/index.js";

const spec = JSON.parse(await readFile(new URL("../spec/openapi.json", import.meta.url), "utf8"));
const methods = {
  "gift": "getGift",
  "collections": "listCollections",
  "traits": "getCollectionTraits",
  "floors": "getCollectionFloors",
  "floorHistory": "getFloorHistory",
  "giftSales": "getGiftSales",
  "similarSales": "getSimilarSales",
  "collectionSales": "getCollectionSales",
  "listings": "listListings",
  "valuation": "getValuation",
  "liquidity": "getLiquidity",
  "population": "getPopulation",
  "wallet": "getWallet",
  "transaction": "getTransaction",
  "tickers": "listTickers",
  "ticker": "getTicker"
};
const meta = { requestId: "test-request", checkedAt: 1, sourceTime: null, freshness: "stale", partial: true };

test("all documented operations send the correct request and preserve payloads and quota data", async () => {
  for (const [path, { get }] of Object.entries(spec.paths)) {
    if (get.operationId === "batchGifts") continue;
    const input = get.parameters.find((parameter) => parameter.in === "path");
    const example = get.responses["200"].content["application/json"].examples.illustrative.value;
    const client = new GramGiftsClient({
      apiKey: "test-key",
      baseUrl: "https://example.test/custom/v1/",
      fetch: async (url, init) => {
        const expected = input
          ? path.replace(`{${input.name}}`, encodeURIComponent(input.name === "slug" ? input.schema.example.toLowerCase() : input.schema.example))
          : path;
        assert.equal(url, "https://example.test/custom/v1" + expected);
        assert.equal(init.redirect, "manual");
        assert.equal(init.headers.authorization, "Bearer test-key");
        return Response.json(example, {
          headers: {
            "X-Request-Id": "test-request",
            "X-RateLimit-Limit": "15",
            "X-API-Credits-Charged": "3",
            "X-API-Credits-Remaining": "0",
          },
        });
      },
    });
    const data = await client[methods[get.operationId]](...(input ? [input.schema.example] : []));
    assert.deepEqual(data.data, example.data);
    assert.deepEqual(data.meta, example.meta);
    assert.deepEqual(data.headers, { requestId: "test-request", rateLimit: 15, creditsCharged: 3, creditsRemaining: 0 });
  }
});

test("path parameters and comma-separated lists are encoded once", async () => {
  const calls = [];
  const client = new GramGiftsClient({
    apiKey: "test-key",
    fetch: async (url) => {
      calls.push(url);
      return Response.json({ data: { ok: true }, meta });
    },
  });
  await client.getCollectionSales("Gift & Gift", { models: ["Bright Blue", "Red"], limit: 3 });
  await client.getTransaction("a+b/c=");
  assert.equal(new URL(calls[0]).searchParams.get("models"), "Bright Blue,Red");
  assert.match(calls[0], /Gift%20%26%20Gift\/sales/);
  assert.match(calls[1], /a%2Bb%2Fc%3D$/);
  assert.throws(() => client.getGift(".."), TypeError);
});


test("normalizes gift references consistently without I/O", () => {
  const inputs = [
    "ExampleGift-410",
    "examplegift410",
    "  Example Gift #00410  ",
    "Example_Gift_410",
    "T.ME/NFT/Example%20Gift-410",
    "https://t.me/nft/ExampleGift-410/?from=app#details",
    "https://telegram.me/nft/ExampleGift-410",
    new URL("https://t.me/nft/ExampleGift-410"),
    { collection: "Example Gift", number: 410 },
  ];
  for (const input of inputs) {
    assert.equal(normalizeGiftSlug(input), "examplegift-410");
  }
  assert.equal(normalizeGiftSlug("Gift2026-12"), "gift2026-12");
  assert.equal(normalizeGiftSlug("Collector’s Gift #12"), "collectorsgift-12");

  for (const input of [
    "", "410", "ExampleGift", "ExampleGift-0", "ExampleGift--410",
    "ExampleGift-0000000001", "ExampleGift-4.1", "ExampleGift４１０",
    "https://t.me.example.com/nft/ExampleGift-410",
    "https://t.me@other.test/nft/ExampleGift-410",
    "https://t.me/nft/test%2FExampleGift-410",
    "https://t.me/nft/Example%0AGift-410",
    "https://t.me/nft/ExampleGift-410/more",
    { collection: "Example Gift", number: 1.5 },
    { collection: "../Example Gift", number: 410 },
    { collection: "A".repeat(65), number: 410 },
    { collection: "Example Gift", number: 1_000_000_000 },
  ]) {
    assert.throws(() => normalizeGiftSlug(input), TypeError, JSON.stringify(input));
  }
});

test("accepts gift references on every gift route and preserves request options", async () => {
  const calls = [];
  const client = new GramGiftsClient({
    apiKey: "test-key",
    fetch: async (url) => {
      calls.push(new URL(url));
      return Response.json({ data: { ok: true }, meta });
    },
  });
  const slug = "https://t.me/nft/ExampleGift-410?source=test";
  await client.getGift(slug, { include: "listing" });
  await client.getGiftSales({ collection: "Example Gift", number: 410 }, { limit: 3 });
  await client.getSimilarSales("examplegift410", { market: "telegram" });
  await client.getValuation(slug);
  await client.getLiquidity(slug);
  await client.getPopulation(slug);
  assert.throws(() => client.getGift("https://another.test/nft/ExampleGift-410"), TypeError);
  const gift = "/v1/gifts/examplegift-410";
  assert.deepEqual(calls.map((url) => url.pathname + url.search), [
    gift + "?include=listing",
    gift + "/sales?limit=3",
    gift + "/similar-sales?market=telegram",
    gift + "/valuation",
    gift + "/liquidity",
    gift + "/population",
  ]);
  assert.doesNotThrow(() => new GramGiftsClient("test-key"));
});

test("rejects unsafe configuration and returns structured errors without retrying", async () => {
  assert.throws(() => new GramGiftsClient({ apiKey: "bad\r\n" }), TypeError);
  for (const baseUrl of ["http://example.test", "https://user@example.test/v1", "https://example.test/v1?x=y"]) {
    assert.throws(() => new GramGiftsClient({ apiKey: "test-key", baseUrl }), TypeError);
  }
  let requests = 0;
  const client = new GramGiftsClient({
    apiKey: "test-key",
    fetch: async () => {
      requests++;
      return Response.json({ code: "rate_limited", detail: "Do not repeat test-key.", requestId: "error-id" }, {
        status: 429,
        headers: { "Retry-After": "9" },
      });
    },
  });
  await assert.rejects(() => client.listCollections(), (error) =>
    error instanceof ApiError && error.status === 429 && error.code === "rate_limited" &&
    error.headers.requestId === "error-id" && error.headers.retryAfterSeconds === 9 &&
    !error.message.includes("test-key"));
  assert.equal(requests, 1);
});

test("returns a typed failure on malformed envelopes, timeouts, and aborts", async () => {
  const bad = new GramGiftsClient({ apiKey: "test-key", fetch: async () => Response.json({ data: {} }) });
  await assert.rejects(() => bad.getGift("PlushPepe-1"), { name: "TransportError", code: "invalid_response" });
  const blocker = async (_url, { signal }) => {
    signal.throwIfAborted();
    return new Promise((_resolve, reject) => {
      const hold = setTimeout(() => reject(new Error("expected cancellation")), 500);
      signal.addEventListener("abort", () => { clearTimeout(hold); reject(signal.reason); }, { once: true });
    });
  };
  const wait = new GramGiftsClient({ apiKey: "test-key", timeoutMs: 20, fetch: blocker });
  await assert.rejects(() => wait.listCollections(), { name: "TransportError", code: "timeout" });
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(() => wait.listCollections({}, { signal: abort.signal }), { name: "TransportError", code: "aborted" });
});


test("retries are opt-in, respect the wait limit, and preserve the credit budget", async () => {
  const cases = [
    { retry: undefined, status: 429, after: "0", expected: 1 },
    { retry: true, status: 429, after: "0", expected: 2 },
    { retry: true, status: 429, after: "0", code: "credits_exhausted", expected: 1 },
    { retry: true, status: 429, after: "120", expected: 1 },
    { retry: true, status: 429, after: "-1", expected: 1 },
    { retry: true, status: 429, expected: 1 },
    { retry: true, status: 503, after: "0", expected: 1 },
    { retry: true, status: 503, after: "0", charged: "1", expected: 1 },
    { retry: { baseDelayMs: 0 }, status: 503, charged: "0", expected: 2 },
  ];
  for (const { retry, status, after, code, charged, expected } of cases) {
    let calls = 0;
    const client = new GramGiftsClient({
      apiKey: "test-key",
      ...(retry === undefined ? {} : { retry }),
      fetch: async () => {
        if (++calls > 1) return Response.json({ data: { ok: true }, meta });
        const headers = {};
        if (after !== undefined) headers["Retry-After"] = after;
        if (charged !== undefined) headers["X-API-Credits-Charged"] = charged;
        return Response.json({ code: code ?? "temporary_error" }, { status, headers });
      },
    });
    if (expected === 1) {
      await assert.rejects(() => client.listCollections(), (error) => error.status === status);
    } else {
      assert.equal((await client.listCollections()).data.ok, true);
    }
    assert.equal(calls, expected);
  }

  let calls = 0;
  const client = new GramGiftsClient({
    apiKey: "test-key",
    retry: { maxRetries: 1 },
    fetch: async () => {
      calls++;
      return Response.json({}, { status: 429, headers: { "Retry-After": "0" } });
    },
  });
  await assert.rejects(() => client.listCollections(), ApiError);
  assert.equal(calls, 2);
});

test("aborting during Retry-After prevents another request", async () => {
  let calls = 0;
  const controller = new AbortController();
  const client = new GramGiftsClient({
    apiKey: "test-key",
    retry: true,
    fetch: async () => {
      calls++;
      setTimeout(() => controller.abort(), 20);
      return Response.json({}, { status: 429, headers: { "Retry-After": "1" } });
    },
  });
  await assert.rejects(
    () => client.listCollections({}, { signal: controller.signal }),
    { code: "aborted" },
  );
  assert.equal(calls, 1);
});

test("collection pagination tracks offsets and detects stalled pages", async () => {
  const offsets = [];
  const client = new GramGiftsClient({
    apiKey: "test-key",
    fetch: async (url) => {
      const offset = Number(new URL(url).searchParams.get("offset"));
      offsets.push(offset);
      return Response.json({ data: { items: [{ name: `Page ${offset}` }], nextOffset: offset ? null : 10 }, meta });
    },
  });
  assert.deepEqual(await Array.fromAsync(client.iterateCollections()), [{ name: "Page 0" }, { name: "Page 10" }]);
  assert.deepEqual(offsets, [0, 10]);

  const stalled = new GramGiftsClient({
    apiKey: "test-key",
    fetch: async () => Response.json({ data: { items: [], nextOffset: 0 }, meta }),
  });
  await assert.rejects(() => Array.fromAsync(stalled.iterateCollections()), TransportError);
});
