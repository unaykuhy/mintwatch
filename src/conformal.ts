import { classify, type SnapshotProtocol } from './classify.ts';
import type { ValueModel } from './value-model.ts';

/** Snapshot-conditional if-launch intervals, scaled by the supplied token odds. */
export interface ImpliedRange {
  p10: number;
  p25: number;
  p75: number;
  p90: number;
}

/** Coverage is scored on outer test folds excluded from every interval refit. */
export interface CoverageResult {
  stated: number;
  realised: number;
  count: number;
  method: 'jackknife+';
  test: 'independent outer five-fold';
}

export interface ConformalModel {
  coverage: { p50: CoverageResult; p80: CoverageResult };
  heldOut: Array<ImpliedRange & { slug: string; actual: number }>;
  range(ifLaunchValue: number, tokenOdds: number, protocol: SnapshotProtocol): ImpliedRange;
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

interface JackknifeFit {
  model: Fit;
  residual: number;
}

/** Keep exactly the hygiene rules used by the primary value model. */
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

function featureVector(protocol: SnapshotProtocol, useGrowth: boolean, means: { x: number; g: number }, scales: { x: number; g: number }): number[] {
  const values = [1, (Math.log(protocol.tvl_usd) - means.x) / scales.x];
  if (useGrowth) values.push(((protocol.change_7d ?? means.g) - means.g) / scales.g);
  return values;
}

/** Huber IRLS and category ridge use the primary model's fixed selected terms. */
function fit(rows: readonly Peer[], useGrowth: boolean): Fit {
  const xValues = rows.map((p) => Math.log(p.protocol.tvl_usd));
  const availableGrowth = rows.map((p) => p.protocol.change_7d).filter((g): g is number => g !== null && Number.isFinite(g));
  const means = {
    x: xValues.reduce((sum, value) => sum + value, 0) / Math.max(1, xValues.length),
    g: availableGrowth.reduce((sum, value) => sum + value, 0) / Math.max(1, availableGrowth.length),
  };
  const gValues = rows.map((p) => p.protocol.change_7d ?? means.g);
  const scales = {
    x: Math.max(1e-8, Math.sqrt(xValues.reduce((sum, value) => sum + (value - means.x) ** 2, 0) / Math.max(1, xValues.length))),
    g: Math.max(1e-8, Math.sqrt(gValues.reduce((sum, value) => sum + (value - means.g) ** 2, 0) / Math.max(1, gValues.length))),
  };
  const categories = [...new Set(rows.map((p) => p.protocol.category ?? 'Unknown'))].sort();
  const effects = new Map(categories.map((category) => [category, 0]));
  const dimension = useGrowth ? 3 : 2;
  let coefficients = new Array<number>(dimension).fill(0);
  coefficients[0] = median(rows.map((p) => p.y));
  const design = rows.map((p) => featureVector(p.protocol, useGrowth, means, scales));
  for (let iteration = 0; iteration < 35; iteration++) {
    const residuals = rows.map((p, i) => p.y - design[i]!.reduce((sum, value, j) => sum + value * coefficients[j]!, 0) - effects.get(p.protocol.category ?? 'Unknown')!);
    const center = median(residuals);
    const robustScale = Math.max(1e-6, 1.4826 * median(residuals.map((value) => Math.abs(value - center))));
    const weights = residuals.map((value) => Math.min(1, 1.345 * robustScale / Math.max(1e-12, Math.abs(value))));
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
    const nextEffects = new Map<string, number>();
    for (const category of categories) {
      let numerator = 0;
      let denominator = 8;
      for (let i = 0; i < rows.length; i++) {
        if ((rows[i]!.protocol.category ?? 'Unknown') !== category) continue;
        numerator += weights[i]! * (rows[i]!.y - design[i]!.reduce((sum, value, j) => sum + value * next[j]!, 0));
        denominator += weights[i]!;
      }
      nextEffects.set(category, numerator / denominator);
    }
    const movement = Math.max(
      ...next.map((value, index) => Math.abs(value - coefficients[index]!)),
      ...categories.map((category) => Math.abs(nextEffects.get(category)! - effects.get(category)!)),
    );
    coefficients = next;
    for (const category of categories) effects.set(category, nextEffects.get(category)!);
    if (movement < 1e-7) break;
  }
  return {
    intercept: coefficients[0]!, slope: coefficients[1]!, growth: coefficients[2] ?? 0,
    xMean: means.x, xScale: scales.x, growthMean: means.g, growthScale: scales.g,
    useGrowth, categories: effects,
  };
}

function predict(protocol: SnapshotProtocol, model: Fit): number {
  let value = model.intercept + model.slope * ((Math.log(protocol.tvl_usd) - model.xMean) / model.xScale);
  if (model.useGrowth) value += model.growth * (((protocol.change_7d ?? model.growthMean) - model.growthMean) / model.growthScale);
  return value + (model.categories.get(protocol.category ?? 'Unknown') ?? 0);
}

function hashSlug(slug: string): number {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i++) hash = Math.imul(hash ^ slug.charCodeAt(i), 16777619) >>> 0;
  return hash >>> 0;
}

/** Each residual is paired with the fit that excluded that same observation. */
function jackknife(rows: readonly Peer[], useGrowth: boolean): JackknifeFit[] {
  return rows.map((peer, index) => {
    const model = fit(rows.filter((_, other) => other !== index), useGrowth);
    return { model, residual: Math.abs(peer.y - predict(peer.protocol, model)) };
  });
}

/** Finite-sample jackknife+ order statistics, with conservative integer ranks. */
function bounds(protocol: SnapshotProtocol, refits: readonly JackknifeFit[], coverage: number): [number, number] {
  const lower: number[] = [];
  const upper: number[] = [];
  for (const refit of refits) {
    const prediction = predict(protocol, refit.model);
    lower.push(prediction - refit.residual);
    upper.push(prediction + refit.residual);
  }
  lower.sort((a, b) => a - b);
  upper.sort((a, b) => a - b);
  const tail = 1 - coverage;
  const lowRank = Math.max(0, Math.floor((lower.length + 1) * tail) - 1);
  const highRank = Math.min(upper.length - 1, Math.ceil((upper.length + 1) * (1 - tail)) - 1);
  return [Math.exp(lower[lowRank]!), Math.exp(upper[highRank]!)];
}

/** Independent outer folds test the complete interval procedure, not its own cutoffs.
 * The snapshot has no launch dates; listing-age odds remain a timing proxy.
 * These intervals describe if-launch market-cap residuals conditional on fixed odds.
 */
export function fitConformalModel(
  protocols: readonly SnapshotProtocol[],
  watchlistSlugs: ReadonlySet<string>,
  valueModel: ValueModel,
): ConformalModel {
  const peers = fittingPeers(protocols, watchlistSlugs);
  if (peers.length < 20) throw new Error('Jackknife+ needs at least 20 fitting peers.');
  const heldOut: ConformalModel['heldOut'] = [];
  for (let fold = 0; fold < 5; fold++) {
    const train = peers.filter((peer) => hashSlug(peer.protocol.slug) % 5 !== fold);
    const test = peers.filter((peer) => hashSlug(peer.protocol.slug) % 5 === fold);
    if (train.length < 20) throw new Error('An independent coverage fold has too few fitting peers.');
    const inner = jackknife(train, valueModel.useGrowth);
    for (const peer of test) {
      const [p25, p75] = bounds(peer.protocol, inner, 0.5);
      const [p10, p90] = bounds(peer.protocol, inner, 0.8);
      heldOut.push({ slug: peer.protocol.slug, actual: Math.exp(peer.y), p10, p25, p75, p90 });
    }
  }
  heldOut.sort((a, b) => a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
  const score = (stated: number, low: 'p10' | 'p25', high: 'p75' | 'p90'): CoverageResult => ({
    stated,
    realised: heldOut.filter((row) => row.actual >= row[low] && row.actual <= row[high]).length / heldOut.length,
    count: heldOut.length,
    method: 'jackknife+',
    test: 'independent outer five-fold',
  });
  const refits = jackknife(peers, valueModel.useGrowth);
  return {
    coverage: { p50: score(0.5, 'p25', 'p75'), p80: score(0.8, 'p10', 'p90') },
    heldOut,
    range(ifLaunchValue: number, tokenOdds: number, protocol: SnapshotProtocol): ImpliedRange {
      if (!(ifLaunchValue > 0) || !(protocol.tvl_usd > 0)) return { p10: 0, p25: 0, p75: 0, p90: 0 };
      const odds = Math.max(0, Math.min(1, tokenOdds));
      const [p25, p75] = bounds(protocol, refits, 0.5);
      const [p10, p90] = bounds(protocol, refits, 0.8);
      return { p10: p10 * odds, p25: p25 * odds, p75: p75 * odds, p90: p90 * odds };
    },
  };
}
