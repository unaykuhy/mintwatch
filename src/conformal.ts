import { classify, type SnapshotProtocol } from './classify.ts';
import type { ValueModel } from './value-model.ts';

/** A calibrated implied-value interval for one ranked protocol. */
export interface ImpliedRange {
  p10: number;
  p25: number;
  p75: number;
  p90: number;
}

/** Held-out coverage compared with the interval's stated central coverage. */
export interface CoverageResult {
  stated: number;
  realised: number;
  count: number;
}

export interface ConformalModel {
  coverage: { p50: CoverageResult; p80: CoverageResult };
  range(ifLaunchValue: number, tokenOdds: number): ImpliedRange;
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

/** The same peer hygiene used by the primary value fit. */
function fittingPeers(protocols: readonly SnapshotProtocol[], watchlist: ReadonlySet<string>): Peer[] {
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

function featureVector(peer: Peer, useGrowth: boolean, means: { x: number; g: number }, scales: { x: number; g: number }): number[] {
  const values = [1, (Math.log(peer.protocol.tvl_usd) - means.x) / scales.x];
  if (useGrowth) values.push(((peer.protocol.change_7d ?? means.g) - means.g) / scales.g);
  return values;
}

/** Fast deterministic robust refit used only to construct held-out calibration residuals. */
function fit(rows: readonly Peer[], useGrowth: boolean): Fit {
  const xValues = rows.map((p) => Math.log(p.protocol.tvl_usd));
  const gValues = rows.map((p) => p.protocol.change_7d ?? 0);
  const means = {
    x: xValues.reduce((sum, value) => sum + value, 0) / Math.max(1, xValues.length),
    g: gValues.reduce((sum, value) => sum + value, 0) / Math.max(1, gValues.length),
  };
  const scales = {
    x: Math.max(1e-8, Math.sqrt(xValues.reduce((sum, value) => sum + (value - means.x) ** 2, 0) / Math.max(1, xValues.length))),
    g: Math.max(1e-8, Math.sqrt(gValues.reduce((sum, value) => sum + (value - means.g) ** 2, 0) / Math.max(1, gValues.length))),
  };
  const categories = [...new Set(rows.map((p) => p.protocol.category ?? 'Unknown'))].sort();
  const effects = new Map(categories.map((category) => [category, 0]));
  const dimension = useGrowth ? 3 : 2;
  let coefficients = new Array<number>(dimension).fill(0);
  coefficients[0] = median(rows.map((p) => p.y));
  let weights = rows.map(() => 1);
  for (let iteration = 0; iteration < 20; iteration++) {
    const design = rows.map((p) => featureVector(p, useGrowth, means, scales));
    const residuals = rows.map((p, i) => p.y - design[i]!.reduce((sum, value, j) => sum + value * coefficients[j]!, 0) - effects.get(p.protocol.category ?? 'Unknown')!);
    const center = median(residuals);
    const robustScale = Math.max(1e-6, 1.4826 * median(residuals.map((value) => Math.abs(value - center))));
    weights = residuals.map((value) => Math.min(1, 1.345 * robustScale / Math.max(1e-12, Math.abs(value))));
    const matrix = Array.from({ length: dimension }, () => new Array<number>(dimension).fill(0));
    const vector = new Array<number>(dimension).fill(0);
    for (let i = 0; i < rows.length; i++) {
      const x = design[i]!;
      const y = rows[i]!.y - effects.get(rows[i]!.protocol.category ?? 'Unknown')!;
      for (let left = 0; left < dimension; left++) {
        vector[left] += weights[i]! * x[left]! * y;
        for (let right = 0; right < dimension; right++) matrix[left]![right] += weights[i]! * x[left]! * x[right]!;
      }
    }
    const next = solve(matrix, vector);
    for (const category of categories) {
      let numerator = 0;
      let denominator = 8;
      for (let i = 0; i < rows.length; i++) {
        if ((rows[i]!.protocol.category ?? 'Unknown') !== category) continue;
        numerator += weights[i]! * (rows[i]!.y - design[i]!.reduce((sum, value, j) => sum + value * next[j]!, 0));
        denominator += weights[i]!;
      }
      effects.set(category, numerator / denominator);
    }
    const movement = Math.max(...next.map((value, index) => Math.abs(value - coefficients[index]!)));
    coefficients = next;
    if (movement < 1e-7) break;
  }
  return {
    intercept: coefficients[0]!,
    slope: coefficients[1]!,
    growth: coefficients[2] ?? 0,
    xMean: means.x,
    xScale: scales.x,
    growthMean: means.g,
    growthScale: scales.g,
    useGrowth,
    categories: effects,
  };
}

function predict(peer: Peer, model: Fit): number {
  let value = model.intercept + model.slope * ((Math.log(peer.protocol.tvl_usd) - model.xMean) / model.xScale);
  if (model.useGrowth) value += model.growth * (((peer.protocol.change_7d ?? model.growthMean) - model.growthMean) / model.growthScale);
  return value + (model.categories.get(peer.protocol.category ?? 'Unknown') ?? 0);
}

function hashSlug(slug: string): number {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i++) hash = Math.imul(hash ^ slug.charCodeAt(i), 16777619) >>> 0;
  return hash >>> 0;
}

function conformalQuantile(values: readonly number[], coverage: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((sorted.length + 1) * coverage) - 1));
  return sorted[index]!;
}

/** Fit five deterministic held-out folds and retain absolute log-residual conformal cutoffs. */
export function fitConformalModel(
  protocols: readonly SnapshotProtocol[],
  watchlistSlugs: ReadonlySet<string>,
  valueModel: ValueModel,
): ConformalModel {
  const peers = fittingPeers(protocols, watchlistSlugs);
  const errors: number[] = [];
  for (let fold = 0; fold < 5; fold++) {
    const train = peers.filter((peer) => hashSlug(peer.protocol.slug) % 5 !== fold);
    const test = peers.filter((peer) => hashSlug(peer.protocol.slug) % 5 === fold);
    if (train.length < 20 || test.length === 0) continue;
    const fitted = fit(train, valueModel.useGrowth);
    for (const peer of test) errors.push(Math.abs(peer.y - predict(peer, fitted)));
  }
  const q50 = conformalQuantile(errors, 0.5);
  const q80 = conformalQuantile(errors, 0.8);
  const realised = (cutoff: number): number => errors.length === 0 ? 0 : errors.filter((error) => error <= cutoff).length / errors.length;
  return {
    coverage: {
      p50: { stated: 0.5, realised: realised(q50), count: errors.length },
      p80: { stated: 0.8, realised: realised(q80), count: errors.length },
    },
    range(ifLaunchValue: number, tokenOdds: number): ImpliedRange {
      const center = Math.max(0, ifLaunchValue) * Math.max(0, tokenOdds);
      return {
        p10: center * Math.exp(-q80),
        p25: center * Math.exp(-q50),
        p75: center * Math.exp(q50),
        p90: center * Math.exp(q80),
      };
    },
  };
}
