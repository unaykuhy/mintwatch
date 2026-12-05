import { classify, type SnapshotProtocol } from './classify.ts';
import type { ValueModel } from './value-model.ts';

export const BOOTSTRAP_SEED = 0x6b8b4567;
export const BOOTSTRAP_REPLICATES = 200;

export interface BootstrapTarget {
  protocol: SnapshotProtocol;
  tokenOdds: number;
}

export interface RankHistogramBin {
  rank: number;
  count: number;
}

export interface BootstrapRankRange {
  p10: number;
  p50: number;
  p90: number;
  histogram: RankHistogramBin[];
}

export interface BootstrapResult {
  seed: number;
  replicates: number;
  ranks: Record<string, BootstrapRankRange>;
  meanSpread: number;
}

interface Peer {
  protocol: SnapshotProtocol;
  y: number;
}

interface Fit {
  intercept: number;
  slope: number;
  growth: number;
  xMean: number;
  xScale: number;
  growthMean: number;
  growthScale: number;
  useGrowth: boolean;
  categories: Map<string, number>;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function cleanPeers(protocols: readonly SnapshotProtocol[], watchlist: ReadonlySet<string>): Peer[] {
  return protocols
    .filter((p) => classify(p, watchlist).lane === 'priced-peer' && p.tvl_usd > 0 && p.mcap_usd !== null && p.mcap_usd > 0)
    .filter((p) => {
      const ratio = p.mcap_usd! / p.tvl_usd;
      return !((ratio >= 0.9 && ratio <= 1.1) || ratio <= 0.001);
    })
    .toSorted((a, b) => a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0)
    .map((protocol) => ({ protocol, y: Math.log(protocol.mcap_usd!) }));
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length === 0 ? 0 : sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

function solve(matrix: number[][], vector: number[]): number[] {
  const n = vector.length;
  const rows = matrix.map((row, i) => [...row, vector[i]!]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(rows[row]![col]!) > Math.abs(rows[pivot]![col]!)) pivot = row;
    [rows[col], rows[pivot]] = [rows[pivot]!, rows[col]!];
    const divisor = rows[col]![col]!;
    if (Math.abs(divisor) < 1e-12) continue;
    for (let j = col; j <= n; j++) rows[col]![j] = rows[col]![j]! / divisor;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = rows[row]![col]!;
      for (let j = col; j <= n; j++) rows[row]![j] = rows[row]![j]! - factor * rows[col]![j]!;
    }
  }
  return rows.map((row) => Number.isFinite(row[n]!) ? row[n]! : 0);
}

/** Fit a robust linear value curve and ridge-shrunk category offsets to one resample. */
function fit(rows: readonly Peer[], useGrowth: boolean): Fit {
  const x = rows.map((row) => Math.log(row.protocol.tvl_usd));
  const growth = rows.map((row) => row.protocol.change_7d ?? 0);
  const xMean = x.reduce((sum, value) => sum + value, 0) / Math.max(1, x.length);
  const growthMean = growth.reduce((sum, value) => sum + value, 0) / Math.max(1, growth.length);
  const xScale = Math.max(1e-8, Math.sqrt(x.reduce((sum, value) => sum + (value - xMean) ** 2, 0) / Math.max(1, x.length)));
  const growthScale = Math.max(1e-8, Math.sqrt(growth.reduce((sum, value) => sum + (value - growthMean) ** 2, 0) / Math.max(1, growth.length)));
  const categories = [...new Set(rows.map((row) => row.protocol.category ?? 'Unknown'))].sort();
  const offsets = new Map(categories.map((category) => [category, 0]));
  const dimension = useGrowth ? 3 : 2;
  let coefficients = new Array<number>(dimension).fill(0);
  coefficients[0] = median(rows.map((row) => row.y));

  for (let iteration = 0; iteration < 18; iteration++) {
    const design = rows.map((row) => {
      const vector = [1, (Math.log(row.protocol.tvl_usd) - xMean) / xScale];
      if (useGrowth) vector.push(((row.protocol.change_7d ?? growthMean) - growthMean) / growthScale);
      return vector;
    });
    const residuals = rows.map((row, i) => row.y - design[i]!.reduce((sum, value, j) => sum + value * coefficients[j]!, 0) - offsets.get(row.protocol.category ?? 'Unknown')!);
    const center = median(residuals);
    const robustScale = Math.max(1e-6, 1.4826 * median(residuals.map((value) => Math.abs(value - center))));
    const weights = residuals.map((value) => Math.min(1, 1.345 * robustScale / Math.max(1e-12, Math.abs(value))));
    const matrix = Array.from({ length: dimension }, () => new Array<number>(dimension).fill(0));
    const rhs = new Array<number>(dimension).fill(0);
    for (let i = 0; i < rows.length; i++) {
      const vector = design[i]!;
      const target = rows[i]!.y - offsets.get(rows[i]!.protocol.category ?? 'Unknown')!;
      for (let left = 0; left < dimension; left++) {
        rhs[left] += weights[i]! * vector[left]! * target;
        for (let right = 0; right < dimension; right++) matrix[left]![right] += weights[i]! * vector[left]! * vector[right]!;
      }
    }
    const next = solve(matrix, rhs);
    for (const category of categories) {
      let numerator = 0;
      let denominator = 8;
      for (let i = 0; i < rows.length; i++) {
        if ((rows[i]!.protocol.category ?? 'Unknown') !== category) continue;
        numerator += weights[i]! * (rows[i]!.y - design[i]!.reduce((sum, value, j) => sum + value * next[j]!, 0));
        denominator += weights[i]!;
      }
      offsets.set(category, numerator / denominator);
    }
    const change = Math.max(...next.map((value, index) => Math.abs(value - coefficients[index]!)));
    coefficients = next;
    if (change < 1e-6) break;
  }
  return {
    intercept: coefficients[0]!,
    slope: coefficients[1]!,
    growth: coefficients[2] ?? 0,
    xMean,
    xScale,
    growthMean,
    growthScale,
    useGrowth,
    categories: offsets,
  };
}

function predictedCap(protocol: SnapshotProtocol, fitModel: Fit): number {
  let logValue = fitModel.intercept + fitModel.slope * ((Math.log(protocol.tvl_usd) - fitModel.xMean) / fitModel.xScale);
  if (fitModel.useGrowth) logValue += fitModel.growth * (((protocol.change_7d ?? fitModel.growthMean) - fitModel.growthMean) / fitModel.growthScale);
  logValue += fitModel.categories.get(protocol.category ?? 'Unknown') ?? 0;
  return Math.exp(Math.max(-30, Math.min(50, logValue)));
}

function quantile(values: readonly number[], probability: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(probability * sorted.length) - 1))] ?? 0;
}

/** Resample fitting priced peers 200 times and rank all supplied candidates on each fit. */
export function bootstrapRankRanges(
  protocols: readonly SnapshotProtocol[],
  watchlistSlugs: ReadonlySet<string>,
  targets: readonly BootstrapTarget[],
  valueModel: ValueModel,
): BootstrapResult {
  const peers = cleanPeers(protocols, watchlistSlugs);
  if (peers.length < 20) throw new Error(`Bootstrap requires at least 20 fitting peers; got ${peers.length}.`);
  const random = mulberry32(BOOTSTRAP_SEED);
  const samples = new Map<string, number[]>();
  const histograms = new Map<string, Map<number, number>>();
  for (const target of targets) {
    samples.set(target.protocol.slug, []);
    histograms.set(target.protocol.slug, new Map());
  }
  for (let iteration = 0; iteration < BOOTSTRAP_REPLICATES; iteration++) {
    const sample = Array.from({ length: peers.length }, () => peers[Math.floor(random() * peers.length)]!);
    const fitted = fit(sample, valueModel.useGrowth);
    const ranked = targets.map((target) => ({
      slug: target.protocol.slug,
      score: predictedCap(target.protocol, fitted) * Math.max(0, target.tokenOdds),
    })).sort((a, b) => b.score - a.score || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
    ranked.forEach((entry, index) => {
      const rank = index + 1;
      samples.get(entry.slug)!.push(rank);
      const histogram = histograms.get(entry.slug)!;
      histogram.set(rank, (histogram.get(rank) ?? 0) + 1);
    });
  }
  const ranks: Record<string, BootstrapRankRange> = {};
  let totalSpread = 0;
  for (const target of targets) {
    const values = samples.get(target.protocol.slug)!;
    const p10 = quantile(values, 0.1);
    const p50 = quantile(values, 0.5);
    const p90 = quantile(values, 0.9);
    totalSpread += p90 - p10;
    ranks[target.protocol.slug] = {
      p10,
      p50,
      p90,
      histogram: [...histograms.get(target.protocol.slug)!.entries()]
        .sort(([left], [right]) => left - right)
        .map(([rank, count]) => ({ rank, count })),
    };
  }
  return { seed: BOOTSTRAP_SEED, replicates: BOOTSTRAP_REPLICATES, ranks, meanSpread: totalSpread / Math.max(1, targets.length) };
}
