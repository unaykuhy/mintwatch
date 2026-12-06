import type { Protocol } from '../lib/model.ts';

export type Lane = 'priced-peer' | 'token-recorded' | 'excluded' | 'watchlist' | 'early' | 'off-list';

export type Classification = {
  lane: Lane;
  reason: string;
};

export type ClassifiedProtocol = Protocol & Classification;

const categoryExclusions = new Set([
  'Bridge',
  'Canonical Bridge',
  'CEX',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
]);

/** Apply token evidence before structural exclusions and watchlist membership. */
export function classify(candidate: Protocol, watchedSlugs: Set<string>): Classification {
  const recorded = candidate.gecko_id !== null || candidate.symbol !== null;
  if (recorded && (candidate.mcap_usd ?? 0) > 0) {
    return {
      lane: 'priced-peer',
      reason: 'A token is recorded and its market cap is greater than zero.',
    };
  }
  if (recorded) {
    return {
      lane: 'token-recorded',
      reason: 'A token is recorded, but no positive market cap is available.',
    };
  }

  if (categoryExclusions.has(candidate.category as string)) {
    return {
      lane: 'excluded',
      reason: `Excluded by the category test because its category is ${candidate.category}.`,
    };
  }
  const wrappedWord = /\b(staked|staking|wrapped)\b/i.exec(candidate.name);
  if (wrappedWord !== null) {
    return {
      lane: 'excluded',
      reason: `Excluded by the whole-word name test because its name contains ${wrappedWord[0]}.`,
    };
  }
  const versionEnding = /\s(v\d+(?:\.\d+)*)$/i.exec(candidate.name);
  if (versionEnding !== null) {
    return {
      lane: 'excluded',
      reason: `Excluded by the space-prefixed version-suffix test because its name ends in ${versionEnding[1]}.`,
    };
  }

  if (watchedSlugs.has(candidate.slug)) {
    return {
      lane: 'watchlist',
      reason: 'The slug is in the snapshot watchlist.',
    };
  }
  return candidate.tvl_usd >= 50000000
    ? {
        lane: 'off-list',
        reason: 'The protocol is not watchlisted and its TVL is at least $50 million.',
      }
    : {
        lane: 'early',
        reason: 'The protocol is not watchlisted and its TVL is below $50 million.',
      };
}

/** Keep reconciliation order independent of the input snapshot's ordering. */
export function classifyProtocols(protocols: Protocol[], watchedSlugs: Set<string>): ClassifiedProtocol[] {
  const classified = protocols.map(candidate => ({
    ...candidate,
    ...classify(candidate, watchedSlugs),
  }));
  return classified.sort((left, right) => {
    if (left.slug === right.slug) return 0;
    return left.slug < right.slug ? -1 : 1;
  });
}
