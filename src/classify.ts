export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export type Lane = 'priced-peer' | 'token-recorded' | 'excluded' | 'watchlist' | 'early' | 'off-list';

export interface Classification {
  lane: Lane;
  reason: string;
}

const EXCLUDED_CATEGORIES: ReadonlySet<string> = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)/i;
const WRAPPED_OR_STAKED_WORD = /\b(wrapped|staked|staking)\b/i;
const VERSION_SUFFIX = /\s+(?:v\d+(?:\.\d+)*|\d+\.\d+(?:\.\d+)*)$/i;

/** Classify one snapshot record using only its fields and the supplied watchlist. */
export function classify(protocol: SnapshotProtocol, watchlistSlugs: ReadonlySet<string>): Classification {
  const tokenRecorded = protocol.gecko_id !== null || protocol.symbol !== null;

  if (tokenRecorded) {
    if (typeof protocol.mcap_usd === 'number' && protocol.mcap_usd > 0) {
      return { lane: 'priced-peer', reason: 'A token is recorded and its market cap is greater than zero.' };
    }
    return { lane: 'token-recorded', reason: 'A token is recorded, but no positive market cap is available.' };
  }

  if (EXCLUDED_CATEGORIES.has(protocol.category ?? '')) {
    return {
      lane: 'excluded',
      reason: `Excluded by the category test because its category is ${protocol.category}.`,
    };
  }

  const version = protocol.name.match(VERSION_SUFFIX);
  if (version !== null) {
    return {
      lane: 'excluded',
      reason: `Excluded by the space-prefixed version-suffix test because its name ends in ${version[0].trim()}.`,
    };
  }

  const wrappedOrStaked = protocol.name.match(WRAPPED_OR_STAKED_WORD);
  if (wrappedOrStaked !== null) {
    return {
      lane: 'excluded',
      reason: `Excluded by the whole-word name test because its name contains ${wrappedOrStaked[1]}.`,
    };
  }

  const exchange = protocol.name.match(EXCHANGE_PREFIX);
  if (exchange !== null) {
    return {
      lane: 'excluded',
      reason: `Excluded by the exchange-name prefix test because its name begins with ${exchange[1]}.`,
    };
  }

  if (watchlistSlugs.has(protocol.slug)) {
    return { lane: 'watchlist', reason: 'The slug is in the snapshot watchlist.' };
  }

  if (protocol.tvl_usd < 50_000_000) {
    return { lane: 'early', reason: 'The protocol is not watchlisted and its TVL is below $50 million.' };
  }

  return { lane: 'off-list', reason: 'The protocol is not watchlisted and its TVL is at least $50 million.' };
}

/** Classify a full snapshot in stable slug order. */
export function classifyProtocols(
  protocols: readonly SnapshotProtocol[],
  watchlistSlugs: ReadonlySet<string>,
): Array<SnapshotProtocol & Classification> {
  return [...protocols]
    .sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .map((protocol) => ({ ...protocol, ...classify(protocol, watchlistSlugs) }));
}
