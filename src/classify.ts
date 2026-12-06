/** Snapshot protocols belong to exactly one reconciliation lane. */
export type Lane =
  | "priced-peer"
  | "token-recorded"
  | "excluded"
  | "watchlist"
  | "off-list"
  | "early";

export interface Classification {
  lane: Lane;
  reason: string;
}

interface ClassificationInput {
  slug: string;
  name: string;
  category: string;
  tvl_usd: number;
  mcap_usd: number | null;
  gecko_id: string | null;
  symbol: string | null;
}

export type ClassifiedProtocol<T extends ClassificationInput = ClassificationInput> =
  T & Classification;

const excludedCategories = new Set([
  "Bridge",
  "Canonical Bridge",
  "CEX",
  "Liquid Staking",
  "Liquid Restaking",
  "Restaked BTC",
]);

/** Token records take precedence over the candidate exclusion rules. */
export function classify(
  protocol: ClassificationInput,
  watchlistSlugs: ReadonlySet<string>,
): Classification {
  if (protocol.gecko_id !== null || protocol.symbol !== null) {
    return protocol.mcap_usd !== null && protocol.mcap_usd > 0
      ? {
          lane: "priced-peer",
          reason: "A token is recorded and its market cap is greater than zero.",
        }
      : {
          lane: "token-recorded",
          reason: "A token is recorded, but no positive market cap is available.",
        };
  }

  if (excludedCategories.has(protocol.category)) {
    return {
      lane: "excluded",
      reason: `Excluded by the category test because its category is ${protocol.category}.`,
    };
  }

  const nameWord = protocol.name.match(/\b(staked|staking|wrapped)\b/i);
  if (nameWord) {
    return {
      lane: "excluded",
      reason: `Excluded by the whole-word name test because its name contains ${nameWord[1]}.`,
    };
  }

  const version = protocol.name.match(/\s(v\d+(?:\.\d+)*)$/i);
  if (version) {
    return {
      lane: "excluded",
      reason: `Excluded by the space-prefixed version-suffix test because its name ends in ${version[1]}.`,
    };
  }

  if (watchlistSlugs.has(protocol.slug)) {
    return {
      lane: "watchlist",
      reason: "The slug is in the snapshot watchlist.",
    };
  }

  return protocol.tvl_usd >= 50_000_000
    ? {
        lane: "off-list",
        reason: "The protocol is not watchlisted and its TVL is at least $50 million.",
      }
    : {
        lane: "early",
        reason: "The protocol is not watchlisted and its TVL is below $50 million.",
      };
}

/** Copy the input records and keep reconciliation order independent of input order. */
export function classifyProtocols<T extends ClassificationInput>(
  protocols: readonly T[],
  watchlistSlugs: ReadonlySet<string>,
): ClassifiedProtocol<T>[] {
  return [...protocols]
    .sort((left, right) => left.slug < right.slug ? -1 : left.slug > right.slug ? 1 : 0)
    .map((protocol) => ({ ...protocol, ...classify(protocol, watchlistSlugs) }));
}
