import { classify, type SnapshotProtocol } from './classify.ts';

/** One observed peer, with response and deterministic validation-only features. */
interface Peer {
  protocol: SnapshotProtocol;
  y: number;
  logTvl: number;
  growth: number | null;
  noise: number;
}

export interface ExcludedPeer {
  slug: string;
  name: string;
  ratio: number;
  reason: string;
}

export interface MissPair {
  fitted: number;
  flat: number;
  count: number;
}

export interface ValueDiagnostics {
  pricedPeers: number;
  fittingPeers: number;
  excludedPeers: ExcludedPeer[];
  coefficients: { a: number; b: number; growth: number | null; categoryEffects: Record<string, number> };
  typicalMiss: { loo: MissPair; walkForward: MissPair };
  hygieneHeldOut: {
    looWithout: number;
    looWith: number;
    walkForwardWithout: number;
    walkForwardWith: number;
  };
  growthSelection: { selected: boolean; looBefore: number; looAfter: number; walkForwardBefore: number; walkForwardAfter: number };
  placebo: { seed: number; selected: boolean; looBefore: number; looAfter: number; walkForwardBefore: number; walkForwardAfter: number };
}

export interface ValueModel {
  a: number;
  b: number;
  growthCoefficient: number | null;
  categoryEffects: Record<string, number>;
  growthMean: number;
  logTvlMean: number;
  logTvlScale: number;
  growthScale: number;
  useGrowth: boolean;
  diagnostics: ValueDiagnostics;
}

interface Fold {
  train: Peer[];
  test: Peer[];
}

interface InternalFit {
  intercept: number;
  slopes: number[];
  categories: Map<string, number>;
  xMean: number;
  xScale: number;
  featureMean: number;
  featureScale: number;
}

const SNAPSHOT_DATE = '2026-11-14';
const PLACEBO_SEED = 0x51a7c0de;
const HuberK = 1.345;

/** Median of a copied numeric vector. */
function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1]! + sorted[middle]!) / 2 : sorted[middle]!;
}

/** Compare identifiers by code-unit order so every runtime builds the same row sequence. */
function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** A numerically stable small dense linear solve with pivoting. */
function solve(matrix: number[][], vector: number[]): number[] {
  const n = vector.length;
  const a = matrix.map((row, i) => [...row, vector[i]!]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(a[row]![col]!) > Math.abs(a[pivot]![col]!)) pivot = row;
    if (Math.abs(a[pivot]![col]!) < 1e-12) continue;
    [a[col], a[pivot]] = [a[pivot]!, a[col]!];
    const divisor = a[col]![col]!;
    for (let j = col; j <= n; j++) a[col]![j] = a[col]![j]! / divisor;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = a[row]![col]!;
      for (let j = col; j <= n; j++) a[row]![j] = a[row]![j]! - factor * a[col]![j]!;
    }
  }
  return a.map((row) => (Number.isFinite(row[n]!) ? row[n]! : 0));
}

/** Fixed-seed Mulberry32 makes the placebo feature reproducible. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A strict date age in years; missing or invalid listings remain unavailable to chronological folds. */
function validListingDate(listedAt: string | null): boolean {
  if (listedAt === null || !/^\d{4}-\d{2}-\d{2}$/.test(listedAt)) return false;
  const listed = Date.parse(`${listedAt}T00:00:00Z`);
  const snapshot = Date.parse(`${SNAPSHOT_DATE}T00:00:00Z`);
  return Number.isFinite(listed) && listed <= snapshot;
}

/** Assign a stable seeded placebo column in slug order. */
function peersFromProtocols(protocols: readonly SnapshotProtocol[], watchlistSlugs: ReadonlySet<string>): { peers: Peer[]; rawPeers: Peer[]; excluded: ExcludedPeer[]; pricedCount: number } {
  const priced = protocols
    .filter((p) => classify(p, watchlistSlugs).lane === 'priced-peer' && typeof p.mcap_usd === 'number' && p.mcap_usd > 0 && p.tvl_usd > 0)
    .toSorted((a, b) => compareText(a.slug, b.slug));
  const random = mulberry32(PLACEBO_SEED);
  const rawPeers: Peer[] = [];
  const excluded: ExcludedPeer[] = [];
  const excludedSlugs = new Set<string>();
  for (const protocol of priced) {
    const marketToTvl = protocol.mcap_usd! / protocol.tvl_usd;
    const peer: Peer = {
      protocol,
      y: Math.log(protocol.mcap_usd!),
      logTvl: Math.log(protocol.tvl_usd),
      growth: protocol.change_7d !== null && Number.isFinite(protocol.change_7d) ? protocol.change_7d : null,
      noise: random() * 2 - 1,
    };
    rawPeers.push(peer);
    const reasons: string[] = [];
    if (marketToTvl >= 0.9 && marketToTvl <= 1.1) reasons.push('Market-cap-to-TVL is near 1.00, consistent with a receipt or savings token.');
    if (marketToTvl <= 0.001) reasons.push('Market-cap-to-TVL is at or below 0.001, consistent with a near-dead token.');
    if (reasons.length > 0) {
      excluded.push({ slug: protocol.slug, name: protocol.name, ratio: marketToTvl, reason: reasons.join(' ') });
      excludedSlugs.add(protocol.slug);
      continue;
    }
  }
  return { peers: rawPeers.filter((peer) => !excludedSlugs.has(peer.protocol.slug)), rawPeers, excluded, pricedCount: priced.length };
}

/** Fit Huber IRLS with ridge-shrunk category offsets. */
function fitHuber(rows: readonly Peer[], feature: 'none' | 'growth' | 'placebo'): InternalFit {
  const xValues = rows.map((row) => row.logTvl);
  const xMean = xValues.reduce((sum, value) => sum + value, 0) / Math.max(1, xValues.length);
  const xScaleRaw = Math.sqrt(xValues.reduce((sum, value) => sum + (value - xMean) ** 2, 0) / Math.max(1, xValues.length));
  const xScale = xScaleRaw > 1e-9 ? xScaleRaw : 1;
  const featureRows = rows.map((row) => feature === 'growth' ? row.growth : feature === 'placebo' ? row.noise : null);
  const available = featureRows.filter((value): value is number => value !== null && Number.isFinite(value));
  const featureMean = available.reduce((sum, value) => sum + value, 0) / Math.max(1, available.length);
  const completed = featureRows.map((value) => value ?? featureMean);
  const featureScaleRaw = Math.sqrt(completed.reduce((sum, value) => sum + (value - featureMean) ** 2, 0) / Math.max(1, completed.length));
  const featureScale = featureScaleRaw > 1e-9 ? featureScaleRaw : 1;
  const useFeature = feature !== 'none' && featureScaleRaw > 1e-9;
  const categories = [...new Set(rows.map((row) => row.protocol.category ?? 'Unknown'))].sort();
  const categoryEffects = new Map(categories.map((category) => [category, 0]));
  const slopes = useFeature ? [0, 0] : [0];
  let intercept = median(rows.map((row) => row.y));
  const standardized = rows.map((row, index) => {
    const features = [(row.logTvl - xMean) / xScale];
    if (useFeature) features.push((completed[index]! - featureMean) / featureScale);
    return features;
  });

  for (let iteration = 0; iteration < 35; iteration++) {
    const residuals = rows.map((row, index) => {
      const category = row.protocol.category ?? 'Unknown';
      const prediction = intercept + slopes.reduce((sum, slope, j) => sum + slope * standardized[index]![j]!, 0) + categoryEffects.get(category)!;
      return row.y - prediction;
    });
    const center = median(residuals);
    const scale = 1.4826 * median(residuals.map((residual) => Math.abs(residual - center)));
    const robustScale = Math.max(scale, 1e-6);
    const weights = residuals.map((residual) => Math.min(1, (HuberK * robustScale) / Math.max(1e-12, Math.abs(residual))));

    const dimension = 1 + slopes.length;
    const matrix = Array.from({ length: dimension }, () => Array<number>(dimension).fill(0));
    const vector = Array<number>(dimension).fill(0);
    for (let i = 0; i < rows.length; i++) {
      const category = rows[i]!.protocol.category ?? 'Unknown';
      const target = rows[i]!.y - categoryEffects.get(category)!;
      const columns = [1, ...standardized[i]!];
      const weight = weights[i]!;
      for (let left = 0; left < dimension; left++) {
        vector[left] = vector[left]! + weight * columns[left]! * target;
        for (let right = 0; right < dimension; right++) matrix[left]![right] = matrix[left]![right]! + weight * columns[left]! * columns[right]!;
      }
    }
    const global = solve(matrix, vector);
    const nextIntercept = global[0] ?? intercept;
    const nextSlopes = global.slice(1);

    // Ridge penalty 8 corresponds to category shrinkage n / (n + 8), so small groups move farther toward zero.
    const nextCategoryEffects = new Map<string, number>();
    for (const category of categories) {
      let numerator = 0;
      let denominator = 8;
      for (let i = 0; i < rows.length; i++) {
        if ((rows[i]!.protocol.category ?? 'Unknown') !== category) continue;
        const globalPrediction = nextIntercept + nextSlopes.reduce((sum, slope, j) => sum + slope * standardized[i]![j]!, 0);
        numerator += weights[i]! * (rows[i]!.y - globalPrediction);
        denominator += weights[i]!;
      }
      nextCategoryEffects.set(category, numerator / denominator);
    }
    const change = Math.max(
      Math.abs(nextIntercept - intercept),
      ...nextSlopes.map((slope, i) => Math.abs(slope - slopes[i]!)),
      ...categories.map((category) => Math.abs(nextCategoryEffects.get(category)! - categoryEffects.get(category)!)),
    );
    intercept = nextIntercept;
    for (let i = 0; i < slopes.length; i++) slopes[i] = nextSlopes[i] ?? 0;
    for (const category of categories) categoryEffects.set(category, nextCategoryEffects.get(category)!);
    if (change < 1e-7) break;
  }
  return { intercept, slopes, categories: categoryEffects, xMean, xScale, featureMean, featureScale };
}

/** A fitted log market-cap prediction for one protocol. */
function predictLogCap(protocol: SnapshotProtocol, fit: InternalFit, feature: 'none' | 'growth' | 'placebo', noise = 0): number {
  const categoryEffect = fit.categories.get(protocol.category ?? 'Unknown') ?? 0;
  const x = (Math.log(protocol.tvl_usd) - fit.xMean) / fit.xScale;
  let prediction = fit.intercept + fit.slopes[0]! * x + categoryEffect;
  if (fit.slopes.length > 1) {
    const value = feature === 'growth' ? protocol.change_7d : noise;
    const completed = value !== null && value !== undefined && Number.isFinite(value) ? value : fit.featureMean;
    prediction += fit.slopes[1]! * ((completed - fit.featureMean) / fit.featureScale);
  }
  return prediction;
}

/** Split dated peers into expanding walk-forward folds; every test listing is later than its training set. */
function walkForwardFolds(rows: readonly Peer[]): Fold[] {
  const dated = rows.filter((row) => validListingDate(row.protocol.listed_at))
    .toSorted((a, b) => compareText(a.protocol.listed_at!, b.protocol.listed_at!) || compareText(a.protocol.slug, b.protocol.slug));
  const dates = [...new Set(dated.map((row) => row.protocol.listed_at!))];
  if (dated.length < 20 || dates.length < 5) return [];
  const firstCut = Math.floor(dates.length * 0.5);
  const folds: Fold[] = [];
  for (let part = 0; part < 5; part++) {
    const startDateIndex = firstCut + Math.floor((dates.length - firstCut) * part / 5);
    const endDateIndex = firstCut + Math.floor((dates.length - firstCut) * (part + 1) / 5);
    const startDate = dates[startDateIndex];
    const endDate = dates[endDateIndex];
    if (startDate === undefined) continue;
    const train = dated.filter((row) => row.protocol.listed_at! < startDate);
    const test = dated.filter((row) => row.protocol.listed_at! >= startDate && (endDate === undefined || row.protocol.listed_at! < endDate));
    if (train.length >= 10 && test.length > 0) folds.push({ train, test });
  }
  return folds;
}

/** LOO folds use each row once as a held-out observation. */
function looFolds(rows: readonly Peer[]): Fold[] {
  return rows.map((row, index) => ({ train: rows.filter((_, rowIndex) => rowIndex !== index), test: [row] }));
}

/** Fit a constant cap-to-TVL multiple from the training set. */
function flatIntercept(rows: readonly Peer[]): number {
  return median(rows.map((row) => row.y - row.logTvl));
}

/** Exponentiated median absolute log error. */
function typicalMiss(errors: readonly number[]): number {
  return Math.exp(median(errors.map(Math.abs)));
}

/** Held-out model and flat-baseline errors for a set of chronological or LOO folds. */
function scoreFolds(folds: readonly Fold[], feature: 'none' | 'growth' | 'placebo'): MissPair {
  const modelErrors: number[] = [];
  const flatErrors: number[] = [];
  for (const fold of folds) {
    if (fold.train.length < 5) continue;
    const fit = fitHuber(fold.train, feature);
    const flat = flatIntercept(fold.train);
    for (const peer of fold.test) {
      const noise = peer.noise;
      modelErrors.push(peer.y - predictLogCap(peer.protocol, fit, feature, noise));
      flatErrors.push(peer.y - (peer.logTvl + flat));
    }
  }
  return { fitted: typicalMiss(modelErrors), flat: typicalMiss(flatErrors), count: modelErrors.length };
}

/** Paired candidate comparison; the candidate is selected only when both held-out methods improve. */
function compareFeature(rows: readonly Peer[], feature: 'growth' | 'placebo'): { beforeLoo: number; afterLoo: number; beforeWalk: number; afterWalk: number; selected: boolean } {
  const loo = looFolds(rows);
  const walk = walkForwardFolds(rows);
  const beforeLoo = scoreFolds(loo, 'none').fitted;
  const afterLoo = scoreFolds(loo, feature).fitted;
  const beforeWalk = scoreFolds(walk, 'none').fitted;
  const afterWalk = scoreFolds(walk, feature).fitted;
  return { beforeLoo, afterLoo, beforeWalk, afterWalk, selected: afterLoo < beforeLoo && afterWalk < beforeWalk };
}

/** Predict if-launch value and its fitted multiple for one protocol. */
export function predictIfLaunchValue(protocol: SnapshotProtocol, model: ValueModel): { if_launch_value: number; fitted_multiple: number } {
  if (!(protocol.tvl_usd > 0)) return { if_launch_value: 0, fitted_multiple: 0 };
  const lp = model.a + model.b * Math.log(protocol.tvl_usd)
    + (model.useGrowth && model.growthCoefficient !== null ? model.growthCoefficient * (protocol.change_7d ?? model.growthMean) : 0)
    + (model.categoryEffects[protocol.category ?? 'Unknown'] ?? 0);
  const multiple = Math.exp(lp - Math.log(protocol.tvl_usd));
  return { if_launch_value: protocol.tvl_usd * multiple, fitted_multiple: multiple };
}

/** Classify, clean and fit priced peers; diagnostics retain all held-out and hygiene comparisons. */
export function buildValueModel(protocols: readonly SnapshotProtocol[], watchlistSlugs: ReadonlySet<string>): ValueModel {
  const all = peersFromProtocols(protocols, watchlistSlugs);
  const peers = all.peers;
  if (peers.length < 20) throw new Error(`The cleaned priced-peer set is too small to fit: ${peers.length}.`);

  const growthCheck = compareFeature(peers, 'growth');
  const placeboCheck = compareFeature(peers, 'placebo');
  const selectedFeature = growthCheck.selected ? 'growth' : 'none';
  const loo = scoreFolds(looFolds(peers), selectedFeature);
  const walk = scoreFolds(walkForwardFolds(peers), selectedFeature);

  const cleanLoo = looFolds(peers);
  const cleanWalk = walkForwardFolds(peers);
  const rawForCleanLoo = cleanLoo.map((fold) => ({ train: all.rawPeers.filter((peer) => peer.protocol.slug !== fold.test[0]!.protocol.slug), test: fold.test }));
  const rawForCleanWalk = cleanWalk.map((fold) => {
    const firstTest = fold.test[0]!.protocol.listed_at!;
    return { train: all.rawPeers.filter((peer) => peer.protocol.listed_at !== null && peer.protocol.listed_at < firstTest), test: fold.test };
  });
  const hygieneLooWithout = scoreFolds(rawForCleanLoo, selectedFeature).fitted;
  const hygieneLooWith = scoreFolds(cleanLoo, selectedFeature).fitted;
  const hygieneWalkWithout = scoreFolds(rawForCleanWalk, selectedFeature).fitted;
  const hygieneWalkWith = scoreFolds(cleanWalk, selectedFeature).fitted;

  const finalFit = fitHuber(peers, selectedFeature);
  const b = finalFit.slopes[0]! / finalFit.xScale;
  const a = finalFit.intercept - b * finalFit.xMean
    - (finalFit.slopes.length > 1 ? (finalFit.slopes[1]! / finalFit.featureScale) * finalFit.featureMean : 0);
  const growthCoefficient = finalFit.slopes.length > 1 ? finalFit.slopes[1]! / finalFit.featureScale : null;
  const categoryEffects = Object.fromEntries([...finalFit.categories.entries()].sort(([aName], [bName]) => compareText(aName, bName)));
  const model = {
    a,
    b,
    growthCoefficient,
    categoryEffects,
    growthMean: finalFit.featureMean,
    logTvlMean: finalFit.xMean,
    logTvlScale: finalFit.xScale,
    growthScale: finalFit.featureScale,
    useGrowth: selectedFeature === 'growth',
    diagnostics: {
      pricedPeers: all.pricedCount,
      fittingPeers: peers.length,
      excludedPeers: all.excluded,
      coefficients: { a, b, growth: growthCoefficient, categoryEffects },
      typicalMiss: { loo, walkForward: walk },
      hygieneHeldOut: {
        looWithout: hygieneLooWithout,
        looWith: hygieneLooWith,
        walkForwardWithout: hygieneWalkWithout,
        walkForwardWith: hygieneWalkWith,
      },
      growthSelection: {
        selected: growthCheck.selected,
        looBefore: growthCheck.beforeLoo,
        looAfter: growthCheck.afterLoo,
        walkForwardBefore: growthCheck.beforeWalk,
        walkForwardAfter: growthCheck.afterWalk,
      },
      placebo: {
        seed: PLACEBO_SEED,
        selected: placeboCheck.selected,
        looBefore: placeboCheck.beforeLoo,
        looAfter: placeboCheck.afterLoo,
        walkForwardBefore: placeboCheck.beforeWalk,
        walkForwardAfter: placeboCheck.afterWalk,
      },
    },
  } satisfies ValueModel;
  return model;
}
