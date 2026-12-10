import assert from "node:assert/strict";
import test from "node:test";
import { GramGiftsClient, RateLimiter } from "../dist/index.js";
import { mockFetch, mockProblem, mockSuccess } from "../dist/testing.js";

test("bulk lookup uses one call, keeping both successes and per-gift errors", async () => {
  const values = [
    { slug: "examplegift-1", ok: true, data: { slug: "examplegift-1" }, meta: { freshness: "fresh" } },
    { slug: "examplegift-2", ok: false, error: { status: 404, code: "not_found", detail: "Gift not found." } },
  ];
  const transport = mockFetch(mockSuccess({ items: values }, { partial: true }, 2));
  const client = new GramGiftsClient({ apiKey: "test-key", fetch: transport.fetch });
  const result = await client.getGifts(["https://t.me/nft/ExampleGift-1", "examplegift1", "ExampleGift-2"]);
  assert.deepEqual(result.data.items, values);
  assert.equal(transport.requests.length, 1);
  assert.equal(new URL(transport.requests[0]).searchParams.get("slugs"), "examplegift-1,examplegift-2");
  assert.throws(() => client.getGifts([]), RangeError);
});

test("page limits stop before extra calls and credit budgets are checked by the API", async () => {
  const transport = mockFetch(
    mockSuccess({ page: 1, items: [{ slug: "examplegift-1" }], deeper: true }, { freshness: "stale" }, 6),
    mockProblem(422, "credit_budget_exceeded"),
    mockSuccess({ offset: 0, limit: 1, transactions: [{ hash: "test" }], nfts: [], jettons: [] }, {}, 8),
  );
  const client = new GramGiftsClient({ apiKey: "test-key", fetch: transport.fetch });
  const listings = await Array.fromAsync(client.iterateListings({}, { maxCredits: 9 }));
  assert.equal(listings.length, 1);
  assert.equal(listings[0].meta.freshness, "stale");
  assert.deepEqual(transport.requests.slice(0, 2).map((url) => new URL(url).searchParams.get("max_credits")), ["9", "3"]);
  const wallet = await Array.fromAsync(client.iterateWallet("wallet", { limit: 1 }, { maxPages: 1 }));
  assert.equal(wallet.length, 1);
  assert.equal(transport.requests.length, 3);
});

test("overlapping identical requests coalesce and a shared limiter is used by clients", async () => {
  const limiter = new RateLimiter(1000);
  let reservations = 0;
  const wait = limiter.wait.bind(limiter);
  limiter.wait = async (signal) => { reservations++; await wait(signal); };
  const transport = mockFetch(
    mockSuccess({ slug: "examplegift-1" }),
    mockSuccess({ slug: "examplegift-1" }),
  );
  const config = { apiKey: "test-key", fetch: transport.fetch, coalesceRequests: true, rateLimiter: limiter };
  const first = new GramGiftsClient(config);
  const second = new GramGiftsClient(config);
  const results = await Promise.all([first.getGift("ExampleGift-1"), first.getGift("examplegift1"), second.getGift("examplegift1")]);
  assert.equal(results.length, 3);
  assert.equal(transport.requests.length, 2);
  assert.equal(reservations, 2);
});
