// Response and query types for GramGifts API v1. See spec/openapi.json.

import type { ResponseMeta } from "./types.js";

export type BatchGiftItem =
  | { readonly slug: string; readonly ok: true; readonly data: GiftData; readonly meta: ResponseMeta; readonly error?: never }
  | { readonly slug: string; readonly ok: false; readonly error: { readonly status: number; readonly code: string; readonly detail: string }; readonly data?: never; readonly meta?: never };

export interface BatchGiftsQuery extends GiftQuery {
  /** Optional credit ceiling for the entire batch. */
  readonly maxCredits?: number;
}

export interface BatchGiftsData {
  readonly items: readonly BatchGiftItem[];
}

export type GiftData = {
  readonly slug: string;
  readonly number: number;
  readonly collection: string;
  readonly model: {
    readonly name?: string;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
  } | null;
  readonly backdrop: {
    readonly name?: string;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
  } | null;
  readonly symbol: {
    readonly name?: string;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
  } | null;
  readonly quantity: string | null;
  readonly supply: {
    readonly upgraded?: number;
    readonly total?: number;
  } | null;
  readonly telegramUrl: string;
  readonly source?: "telegram" | "recorded_sale";
  readonly imageUrl: string | null;
  readonly images: ReadonlyArray<{
    readonly size?: "small" | "medium" | "large";
    readonly url?: string;
  }>;
  readonly currency: string;
  readonly craftTier: "legendary" | "epic" | "rare" | "uncommon" | null;
  readonly craft: {
    readonly tier?: "legendary" | "epic" | "rare" | "uncommon";
    readonly label?: "Legendary" | "Epic" | "Rare" | "Uncommon";
  } | null;
  readonly floors: ReadonlyArray<{
    readonly kind?: "collection" | "model" | "backdrop" | "symbol" | "model_backdrop" | "exact";
    readonly label?: string;
    readonly market?: string;
    readonly listed?: number | null;
    readonly price?: string;
    readonly priceStarsEstimate?: number | null;
    readonly observedAt?: number | null;
  }>;
  readonly floorCoverage: ReadonlyArray<{
    readonly kind?: "collection" | "model" | "backdrop" | "symbol" | "model_backdrop" | "exact";
    readonly available?: boolean;
  }>;
  readonly listings?: ReadonlyArray<{
    readonly slug?: string;
    readonly imageUrl?: string | null;
    readonly telegramUrl?: string;
    readonly collection?: string;
    readonly number?: number;
    readonly market?: string;
    readonly price?: string;
    readonly priceStars?: number | null;
    readonly priceStarsEstimate?: number | null;
    readonly model?: string | null;
    readonly backdrop?: string | null;
    readonly symbol?: string | null;
    readonly url?: string;
    readonly marketLabel?: string;
    readonly discountBp?: number | null;
    readonly modelDiscountBp?: number | null;
    readonly modelFloor?: string | null;
    readonly mono?: string | null;
  }>;
  readonly listingsCheckedAt?: number | null;
};
export interface GiftQuery {
  readonly include?: "listing";
}

export type CollectionsData = {
  readonly currency: string;
  readonly total: number;
  readonly nextOffset: number | null;
  readonly items: ReadonlyArray<{
    readonly name?: string;
    readonly giftId?: string | null;
    readonly floor?: string | null;
    readonly listed?: number | null;
    readonly floorStarsEstimate?: number | null;
  }>;
};
export interface CollectionsQuery {
  readonly q?: string;
  readonly limit?: number;
  readonly offset?: number;
}

export type TraitsData = {
  readonly currency: string;
  readonly collection: string;
  readonly models: ReadonlyArray<{
    readonly name?: string;
    readonly floor?: string | null;
    readonly price?: string | null;
    readonly listed?: number | null;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly craftTier?: "legendary" | "epic" | "rare" | "uncommon" | null;
    readonly craft?: {
      readonly tier?: "legendary" | "epic" | "rare" | "uncommon";
      readonly label?: "Legendary" | "Epic" | "Rare" | "Uncommon";
    } | null;
    readonly artName?: string;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
    readonly floorStarsEstimate?: number | null;
    readonly priceStarsEstimate?: number | null;
  }>;
  readonly backdrops: ReadonlyArray<{
    readonly name?: string;
    readonly floor?: string | null;
    readonly price?: string | null;
    readonly listed?: number | null;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly craftTier?: "legendary" | "epic" | "rare" | "uncommon" | null;
    readonly craft?: {
      readonly tier?: "legendary" | "epic" | "rare" | "uncommon";
      readonly label?: "Legendary" | "Epic" | "Rare" | "Uncommon";
    } | null;
    readonly artName?: string;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
    readonly floorStarsEstimate?: number | null;
    readonly priceStarsEstimate?: number | null;
  }>;
  readonly symbols: ReadonlyArray<{
    readonly name?: string;
    readonly floor?: string | null;
    readonly price?: string | null;
    readonly listed?: number | null;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly craftTier?: "legendary" | "epic" | "rare" | "uncommon" | null;
    readonly craft?: {
      readonly tier?: "legendary" | "epic" | "rare" | "uncommon";
      readonly label?: "Legendary" | "Epic" | "Rare" | "Uncommon";
    } | null;
    readonly artName?: string;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
    readonly floorStarsEstimate?: number | null;
    readonly priceStarsEstimate?: number | null;
  }>;
};

export type FloorsData = {
  readonly currency: string;
  readonly collection: string;
  readonly floor: string | null;
  readonly floorStarsEstimate: number | null;
  readonly markets: ReadonlyArray<{
    readonly market?: string;
    readonly marketLabel?: string;
    readonly floor?: string;
    readonly floorStarsEstimate?: number | null;
    readonly listed?: number | null;
    readonly updatedAt?: number;
  }>;
  readonly matchingFloor: {
    readonly price?: string;
    readonly priceStars?: number | null;
    readonly priceStarsEstimate?: number | null;
    readonly market?: string;
    readonly slug?: string;
    readonly imageUrl?: string | null;
    readonly telegramUrl?: string;
  } | null;
  readonly traitFloorScope: string | null;
  readonly models: ReadonlyArray<{
    readonly name?: string;
    readonly floor?: string | null;
    readonly price?: string | null;
    readonly listed?: number | null;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly craftTier?: "legendary" | "epic" | "rare" | "uncommon" | null;
    readonly craft?: {
      readonly tier?: "legendary" | "epic" | "rare" | "uncommon";
      readonly label?: "Legendary" | "Epic" | "Rare" | "Uncommon";
    } | null;
    readonly artName?: string;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
    readonly floorStarsEstimate?: number | null;
    readonly priceStarsEstimate?: number | null;
  }>;
  readonly backdrops: ReadonlyArray<{
    readonly name?: string;
    readonly floor?: string | null;
    readonly price?: string | null;
    readonly listed?: number | null;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly craftTier?: "legendary" | "epic" | "rare" | "uncommon" | null;
    readonly craft?: {
      readonly tier?: "legendary" | "epic" | "rare" | "uncommon";
      readonly label?: "Legendary" | "Epic" | "Rare" | "Uncommon";
    } | null;
    readonly artName?: string;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
    readonly floorStarsEstimate?: number | null;
    readonly priceStarsEstimate?: number | null;
  }>;
  readonly symbols: ReadonlyArray<{
    readonly name?: string;
    readonly floor?: string | null;
    readonly price?: string | null;
    readonly listed?: number | null;
    readonly rarityPermille?: number | null;
    readonly rarityPercent?: number | null;
    readonly craftTier?: "legendary" | "epic" | "rare" | "uncommon" | null;
    readonly craft?: {
      readonly tier?: "legendary" | "epic" | "rare" | "uncommon";
      readonly label?: "Legendary" | "Epic" | "Rare" | "Uncommon";
    } | null;
    readonly artName?: string;
    readonly imageUrl?: string | null;
    readonly colors?: {
      readonly center?: string;
      readonly edge?: string;
      readonly pattern?: string;
      readonly text?: string;
    } | null;
    readonly floorStarsEstimate?: number | null;
    readonly priceStarsEstimate?: number | null;
  }>;
};
export interface FloorsQuery {
  readonly market?: "telegram" | "portals" | "mrkt" | "tonnel" | "getgems" | "fragment" | "marketapp";
  readonly model?: string;
  readonly backdrop?: string;
  readonly symbol?: string;
}

export type FloorHistoryData = {
  readonly currency: string;
  readonly collection: string;
  readonly range: string;
  readonly items: ReadonlyArray<{
    readonly at?: number;
    readonly floor?: string;
    readonly source?: string;
  }>;
};
export interface FloorHistoryQuery {
  readonly range?: "24h" | "7d" | "30d";
}

export type GiftSalesData = {
  readonly slug: string;
  readonly currency: string;
  readonly items: ReadonlyArray<{
    readonly slug?: string;
    readonly imageUrl?: string | null;
    readonly telegramUrl?: string;
    readonly priceStarsEstimate?: number | null;
    readonly number?: number;
    readonly price?: string;
    readonly market?: string | null;
    readonly at?: number;
    readonly model?: string | null;
    readonly backdrop?: string | null;
    readonly symbol?: string | null;
    readonly offMarket?: boolean;
    readonly changePct?: number | null;
    readonly kind?: string;
  }>;
  readonly totalFound: number;
  readonly source?: string;
};
export interface GiftSalesQuery {
  readonly market?: "telegram" | "portals" | "mrkt" | "tonnel" | "getgems" | "fragment" | "marketapp";
  readonly limit?: number;
}

export type SimilarSalesData = {
  readonly slug: string;
  readonly currency: string;
  readonly match: string;
  readonly items: ReadonlyArray<{
    readonly slug?: string;
    readonly imageUrl?: string | null;
    readonly telegramUrl?: string;
    readonly priceStarsEstimate?: number | null;
    readonly number?: number;
    readonly price?: string;
    readonly market?: string | null;
    readonly at?: number;
    readonly model?: string | null;
    readonly backdrop?: string | null;
    readonly symbol?: string | null;
    readonly offMarket?: boolean;
    readonly changePct?: number | null;
    readonly kind?: string;
  }>;
};
export interface SimilarSalesQuery {
  readonly market?: "telegram" | "portals" | "mrkt" | "tonnel" | "getgems" | "fragment" | "marketapp";
  readonly limit?: number;
}

export type CollectionSalesData = {
  readonly collection: string;
  readonly currency: string;
  readonly items: ReadonlyArray<{
    readonly slug?: string;
    readonly imageUrl?: string | null;
    readonly telegramUrl?: string;
    readonly priceStarsEstimate?: number | null;
    readonly number?: number;
    readonly price?: string;
    readonly market?: string | null;
    readonly at?: number;
    readonly model?: string | null;
    readonly backdrop?: string | null;
    readonly symbol?: string | null;
    readonly offMarket?: boolean;
    readonly changePct?: number | null;
    readonly kind?: string;
  }>;
  readonly totalFound: number;
  readonly sources: ReadonlyArray<string>;
};
export interface CollectionSalesQuery {
  readonly models?: string | readonly string[];
  readonly backdrops?: string | readonly string[];
  readonly symbols?: string | readonly string[];
  readonly market?: "telegram" | "portals" | "mrkt" | "tonnel" | "getgems" | "fragment" | "marketapp";
  readonly number?: number;
  readonly sort?: "date" | "price";
  readonly limit?: number;
}

export type ListingsData = {
  readonly currency: string;
  readonly page: number;
  readonly floor: string | null;
  readonly floorStarsEstimate: number | null;
  readonly items: ReadonlyArray<{
    readonly slug?: string;
    readonly imageUrl?: string | null;
    readonly telegramUrl?: string;
    readonly collection?: string;
    readonly number?: number;
    readonly market?: string;
    readonly price?: string;
    readonly priceStars?: number | null;
    readonly priceStarsEstimate?: number | null;
    readonly model?: string | null;
    readonly backdrop?: string | null;
    readonly symbol?: string | null;
    readonly url?: string;
    readonly marketLabel?: string;
    readonly discountBp?: number | null;
    readonly modelDiscountBp?: number | null;
    readonly modelFloor?: string | null;
    readonly mono?: string | null;
  }>;
  readonly limited: boolean;
  readonly total: number;
  readonly checked?: number | null;
  readonly deeper?: boolean;
  readonly missed?: ReadonlyArray<string>;
  readonly pending?: ReadonlyArray<string>;
  readonly unavailable?: ReadonlyArray<string>;
  readonly limitedMarkets?: ReadonlyArray<string>;
};
export interface ListingsQuery {
  readonly collection?: string;
  readonly markets?: string | readonly string[];
  readonly models?: string | readonly string[];
  readonly backdrops?: string | readonly string[];
  readonly symbols?: string | readonly string[];
  readonly min_price?: string;
  readonly max_price?: string;
  readonly number?: number;
  readonly page?: number;
  readonly sort?: "price_asc" | "price_desc" | "number_asc" | "number_desc" | "discount";
}

export type ValuationData = {
  readonly slug: string;
  readonly currency: string;
  readonly estimate: {
    readonly low?: string;
    readonly typical?: string;
    readonly high?: string;
    readonly confidence?: string;
    readonly basis?: string;
    readonly sales?: number;
    readonly days?: number | null;
  } | null;
  readonly sold: ReadonlyArray<{
    readonly slug?: string;
    readonly imageUrl?: string | null;
    readonly telegramUrl?: string;
    readonly priceStarsEstimate?: number | null;
    readonly number?: number;
    readonly price?: string;
    readonly market?: string | null;
    readonly at?: number;
    readonly model?: string | null;
    readonly backdrop?: string | null;
    readonly symbol?: string | null;
    readonly offMarket?: boolean;
    readonly changePct?: number | null;
    readonly kind?: string;
  }>;
  readonly comparableSales: ReadonlyArray<{
    readonly slug?: string;
    readonly imageUrl?: string | null;
    readonly telegramUrl?: string;
    readonly priceStarsEstimate?: number | null;
    readonly number?: number;
    readonly price?: string;
    readonly market?: string | null;
    readonly at?: number;
    readonly model?: string | null;
    readonly backdrop?: string | null;
    readonly symbol?: string | null;
    readonly offMarket?: boolean;
    readonly changePct?: number | null;
    readonly kind?: string;
  }>;
};

export type LiquidityData = {
  readonly slug: string;
  readonly scope: string;
  readonly sales24H: number;
  readonly sales7D: number;
  readonly listed: number | null;
  readonly daysOfSupply: number | null;
  readonly rating: string | null;
  readonly windowDays: number | null;
  readonly perDay: number | null;
  readonly markets: ReadonlyArray<{
    readonly market?: string;
    readonly sales7D?: number;
  }>;
};

export type PopulationData = {
  readonly slug: string;
  readonly state: string | null;
  readonly look: number | null;
  readonly exact: number | null;
  readonly checkedAt: number | null;
};

export type WalletData = {
  readonly network: string;
  readonly currency: string;
  readonly address: string;
  readonly friendlyAddress: string;
  readonly balanceNano: string | null;
  readonly state: string | null;
  readonly source: string;
  readonly offset: number;
  readonly limit: number;
  readonly unavailableSections: ReadonlyArray<string>;
  readonly transactions: ReadonlyArray<{
    readonly hash?: string | null;
    readonly account?: string | null;
    readonly lt?: string | null;
    readonly timestamp?: number | null;
    readonly feesNano?: string | null;
    readonly successful?: boolean | null;
    readonly endStatus?: string | null;
  }> | null;
  readonly nfts: ReadonlyArray<{
    readonly address?: string | null;
    readonly collection?: string | null;
    readonly owner?: string | null;
    readonly name?: string | null;
    readonly giftSlug?: string | null;
  }> | null;
  readonly jettons: ReadonlyArray<{
    readonly address?: string | null;
    readonly balance?: string | null;
    readonly wallet?: string | null;
    readonly symbol?: string | null;
    readonly name?: string | null;
    readonly decimals?: string | null;
  }> | null;
};
export interface WalletQuery {
  readonly limit?: number;
  readonly offset?: number;
}

export type TransactionData = {
  readonly network: string;
  readonly currency: string;
  readonly source: string;
  readonly hash?: string | null;
  readonly account?: string | null;
  readonly lt: string | null;
  readonly timestamp: number | null;
  readonly successful: boolean | null;
  readonly feesNano: string | null;
  readonly endStatus: string | null;
  readonly inbound: {
    readonly hash?: string | null;
    readonly from?: string | null;
    readonly to?: string | null;
    readonly valueNano?: string | null;
    readonly bounced?: boolean;
    readonly opcode?: string | null;
  } | null;
  readonly outbound: ReadonlyArray<{
    readonly hash?: string | null;
    readonly from?: string | null;
    readonly to?: string | null;
    readonly valueNano?: string | null;
    readonly bounced?: boolean;
    readonly opcode?: string | null;
  }>;
  readonly actions: ReadonlyArray<{
    readonly id?: string | null;
    readonly type?: string | null;
    readonly successful?: boolean | null;
    readonly traceId?: string | null;
    readonly timestamp?: number | null;
  }> | null;
};

export type TickersData = {
  readonly items: ReadonlyArray<{
    readonly id?: string;
    readonly name?: string;
    readonly usd?: number | null;
    readonly volumeUsd?: number | null;
    readonly changePct?: number | null;
    readonly irt?: number | null;
    readonly irtChangePct?: number | null;
    readonly kind?: string;
    readonly region?: string | null;
    readonly spark?: ReadonlyArray<number>;
    readonly stale?: boolean;
  }>;
  readonly missing: ReadonlyArray<string>;
  readonly quoteCurrency: string;
};
export interface TickersQuery {
  readonly symbols?: string | readonly string[];
}

export type TickerData = {
  readonly asset: {
    readonly id?: string;
    readonly name?: string;
    readonly usd?: number | null;
    readonly volumeUsd?: number | null;
    readonly changePct?: number | null;
    readonly irt?: number | null;
    readonly irtChangePct?: number | null;
    readonly kind?: string;
    readonly region?: string | null;
    readonly spark?: ReadonlyArray<number>;
    readonly stale?: boolean;
  };
  readonly stats: {
    readonly unit?: string;
    readonly open?: number | null;
    readonly prevClose?: number | null;
    readonly dayHigh?: number | null;
    readonly dayLow?: number | null;
    readonly yearHigh?: number | null;
    readonly yearLow?: number | null;
    readonly volumeUsd?: number | null;
    readonly marketCapUsd?: number | null;
    readonly fdvUsd?: number | null;
    readonly rank?: number | null;
    readonly circulating?: number | null;
    readonly totalSupply?: number | null;
    readonly maxSupply?: number | null;
    readonly athUsd?: number | null;
    readonly athAt?: number | null;
    readonly athChangePct?: number | null;
    readonly atlUsd?: number | null;
    readonly atlAt?: number | null;
    readonly atlChangePct?: number | null;
    readonly volatilityPct?: number | null;
    readonly maxDrawdownPct?: number | null;
    readonly upDaysPct?: number | null;
    readonly sma50?: number | null;
    readonly sma200?: number | null;
    readonly rsi14?: number | null;
    readonly bestDay?: {
      readonly at?: number;
      readonly changePct?: number;
    } | null;
    readonly worstDay?: {
      readonly at?: number;
      readonly changePct?: number;
    } | null;
  };
  readonly performance: ReadonlyArray<{
    readonly range?: string;
    readonly changePct?: number | null;
  }>;
  readonly about: {
    readonly name?: string;
    readonly currency?: string | null;
    readonly category?: string | null;
    readonly description?: string | null;
    readonly since?: string | null;
    readonly links?: ReadonlyArray<{
      readonly kind?: string;
      readonly url?: string;
    }>;
  };
  readonly updatedAt: number;
};
export interface TickerQuery {
  readonly unit?: "USD" | "IRT" | "RUB" | "TRY";
}
