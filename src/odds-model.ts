import { classifyProtocols, type SnapshotProtocol } from './classify.ts';

const SNAPSHOT_DATE = '2026-11-14';
const DAY_MS = 86_400_000;
const RNG_SEED = 0x5eed1234;

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export interface OddsRecord extends SnapshotProtocol {
  lane: string;
  ageYears: number;
  event: boolean;
}

export interface OddsEvaluation {
  p_ever: number;
  p_horizon: number;
  expected_weeks: number;
}

export interface OddsDiagnostics {
  cohort_size: number;
  priced_peers: number;
  event_rate: number;
  age_curve: string;
  fallback_used: boolean;
  fallback_reason: string | null;
  ten_fold_brier: number;
  ten_fold_base_rate_brier: number;
  walk_forward_brier: number;
  walk_forward_base_rate_brier: number;
  reliability: Array<{ bucket: string; predicted: number; realised: number; count: number }>;
  isotonic_applied: boolean;
  isotonic_brier: number | null;
  term_selection: Array<{
    term: string;
    ten_fold_brier: number;
    ten_fold_base_rate_brier: number;
    walk_forward_brier: number;
    walk_forward_base_rate_brier: number;
    selected: boolean;
  }>;
  placebo: {
    term: string;
    ten_fold_improved: boolean;
    walk_forward_improved: boolean;
    selected: boolean;
    selection_test_passed: boolean;
    passed: boolean;
  };
  selected_terms: string[];
  limitation: string;
}

interface Split {
  train: OddsRecord[];
  test: OddsRecord[];
}

interface LogisticFit {
  terms: string[];
  means: Map<string, number>;
  scales: Map<string, number>;
  categories: Map<string, string[]>;
  coefficients: number[];
  baseRate: number;
}

interface IsotonicBlock {
  low: number;
  high: number;
  value: number;
}

function finite(value: number | null): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function ageAtSnapshot(listedAt: string | null): number | null {
  if (listedAt === null || !/^\d{4}-\d{2}-\d{2}$/.test(listedAt)) return null;
  const snapshot = Date.parse(`${SNAPSHOT_DATE}T00:00:00Z`);
  const listed = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(snapshot) || !Number.isFinite(listed) || listed > snapshot) return null;
  return (snapshot - listed) / DAY_MS / 365.25;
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

function shuffle<T>(values: T[], seed: number): T[] {
  const result = [...values];
  const random = mulberry32(seed);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

function makeCohort(protocols: readonly SnapshotProtocol[], watchlist: ReadonlySet<string>): OddsRecord[] {
  return classifyProtocols(protocols, watchlist)
    .filter((p) => p.lane === 'priced-peer' || p.lane === 'watchlist' || p.lane === 'early' || p.lane === 'off-list')
    .flatMap((p) => {
      const ageYears = ageAtSnapshot(p.listed_at);
      if (ageYears === null) return [];
      return [{ ...p, ageYears, event: p.lane === 'priced-peer' }];
    });
}

function tenFoldSplits(rows: OddsRecord[]): Split[] {
  const shuffled = shuffle(rows, RNG_SEED);
  return Array.from({ length: 10 }, (_, fold) => ({
    train: shuffled.filter((_, index) => index % 10 !== fold),
    test: shuffled.filter((_, index) => index % 10 === fold),
  })).filter((split) => split.train.length > 0 && split.test.length > 0);
}

function walkForwardSplits(rows: OddsRecord[]): Split[] {
  const sorted = [...rows].sort((a, b) => compareText(a.listed_at!, b.listed_at!) || compareText(a.slug, b.slug));
  const dates = [...new Set(sorted.map((row) => row.listed_at!))];
  const result: Split[] = [];
  if (dates.length < 5) return result;
  const first = Math.floor(dates.length * 0.5);
  for (let fold = 0; fold < 5; fold++) {
    const startIndex = first + Math.floor((dates.length - first) * fold / 5);
    const endIndex = first + Math.floor((dates.length - first) * (fold + 1) / 5);
    const start = dates[startIndex];
    const end = dates[endIndex];
    if (start === undefined) continue;
    const train = sorted.filter((row) => row.listed_at! < start);
    const test = sorted.filter((row) => row.listed_at! >= start && (end === undefined || row.listed_at! < end));
    if (train.length > 0 && test.length > 0) result.push({ train, test });
  }
  return result;
}

function featureValue(row: OddsRecord, term: string): number {
  if (term === 'age') return row.ageYears;
  if (term === 'log_tvl') return Math.log(Math.max(1, row.tvl_usd));
  if (term === 'growth_7d') return finite(row.change_7d) ?? 0;
  if (term === 'placebo') {
    let hash = RNG_SEED >>> 0;
    for (let i = 0; i < row.slug.length; i++) hash = Math.imul(hash ^ row.slug.charCodeAt(i), 0x45d9f3b) >>> 0;
    const random = mulberry32(hash ^ RNG_SEED);
    return random();
  }
  return 0;
}

function categoryValue(row: OddsRecord): string {
  return row.category ?? 'Unknown';
}

function featureLayout(rows: OddsRecord[], terms: string[]): Pick<LogisticFit, 'means' | 'scales' | 'categories'> {
  const means = new Map<string, number>();
  const scales = new Map<string, number>();
  const categories = new Map<string, string[]>();
  for (const term of terms) {
    if (term === 'category') {
      const counts = new Map<string, number>();
      for (const row of rows) counts.set(categoryValue(row), (counts.get(categoryValue(row)) ?? 0) + 1);
      const eligible = [...counts.entries()].filter(([, count]) => count >= 5).map(([value]) => value).sort();
      categories.set(term, eligible.slice(1));
      continue;
    }
    const values = rows.map((row) => featureValue(row, term));
    const mean = values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
    const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, values.length);
    means.set(term, mean);
    scales.set(term, Math.sqrt(variance) > 1e-8 ? Math.sqrt(variance) : 1);
  }
  return { means, scales, categories };
}

function designRow(row: OddsRecord, fit: Pick<LogisticFit, 'terms' | 'means' | 'scales' | 'categories'>): number[] {
  const values = [1];
  for (const term of fit.terms) {
    if (term === 'category') {
      for (const category of fit.categories.get(term) ?? []) values.push(categoryValue(row) === category ? 1 : 0);
    } else {
      values.push((featureValue(row, term) - (fit.means.get(term) ?? 0)) / (fit.scales.get(term) ?? 1));
    }
  }
  return values;
}

function sigmoid(value: number): number {
  if (value > 30) return 1 - 1e-13;
  if (value < -30) return 1e-13;
  return 1 / (1 + Math.exp(-value));
}

function solve(matrix: number[][], vector: number[]): number[] {
  const size = vector.length;
  const rows = matrix.map((row, index) => [...row, vector[index]!]);
  for (let column = 0; column < size; column++) {
    let pivot = column;
    for (let row = column + 1; row < size; row++) if (Math.abs(rows[row]![column]!) > Math.abs(rows[pivot]![column]!)) pivot = row;
    [rows[column], rows[pivot]] = [rows[pivot]!, rows[column]!];
    const divisor = rows[column]![column]!;
    if (Math.abs(divisor) < 1e-12) continue;
    for (let j = column; j <= size; j++) rows[column]![j] = rows[column]![j]! / divisor;
    for (let row = 0; row < size; row++) {
      if (row === column) continue;
      const factor = rows[row]![column]!;
      for (let j = column; j <= size; j++) rows[row]![j] = rows[row]![j]! - factor * rows[column]![j]!;
    }
  }
  return rows.map((row) => row[size]!);
}

function fitLogistic(rows: OddsRecord[], terms: string[]): LogisticFit {
  const layout = featureLayout(rows, terms);
  const placeholder: LogisticFit = { terms, ...layout, coefficients: [], baseRate: 0 };
  const design = rows.map((row) => designRow(row, placeholder));
  const labels = rows.map((row) => row.event ? 1 : 0);
  const baseRate = labels.reduce((sum, value) => sum + value, 0) / Math.max(1, labels.length);
  let coefficients = new Array(design[0]?.length ?? 1).fill(0);
  coefficients[0] = Math.log(Math.max(1e-5, baseRate) / Math.max(1e-5, 1 - baseRate));
  for (let iteration = 0; iteration < 30; iteration++) {
    const gradient = new Array(coefficients.length).fill(0);
    const hessian = Array.from({ length: coefficients.length }, () => new Array(coefficients.length).fill(0));
    for (let index = 0; index < design.length; index++) {
      const x = design[index]!;
      const prediction = sigmoid(x.reduce((sum, value, column) => sum + value * coefficients[column]!, 0));
      const residual = labels[index]! - prediction;
      const weight = Math.max(1e-8, prediction * (1 - prediction));
      for (let i = 0; i < coefficients.length; i++) {
        gradient[i] += x[i]! * residual;
        for (let j = 0; j < coefficients.length; j++) hessian[i]![j] += x[i]! * x[j]! * weight;
      }
    }
    for (let i = 1; i < coefficients.length; i++) {
      gradient[i] -= 0.5 * coefficients[i]!;
      hessian[i]![i] += 0.5;
    }
    hessian[0]![0] += 1e-8;
    const delta = solve(hessian, gradient);
    let largest = 0;
    for (let i = 0; i < coefficients.length; i++) {
      const step = Math.max(-2, Math.min(2, delta[i] ?? 0));
      coefficients[i] += step;
      largest = Math.max(largest, Math.abs(step));
    }
    if (largest < 1e-7) break;
  }
  return { ...placeholder, coefficients, baseRate };
}

function predictLogistic(row: OddsRecord, fit: LogisticFit): number {
  const values = designRow(row, fit);
  return sigmoid(values.reduce((sum, value, index) => sum + value * fit.coefficients[index]!, 0));
}

function brier(rows: OddsRecord[], predictions: number[]): number {
  if (rows.length === 0) return 0;
  return rows.reduce((sum, row, index) => sum + ((predictions[index] ?? 0) - (row.event ? 1 : 0)) ** 2, 0) / rows.length;
}

function cvPredictions(splits: Split[], terms: string[]): { rows: OddsRecord[]; predictions: number[]; basePredictions: number[] } {
  const rows: OddsRecord[] = [];
  const predictions: number[] = [];
  const basePredictions: number[] = [];
  for (const split of splits) {
    const fit = fitLogistic(split.train, terms);
    for (const row of split.test) {
      rows.push(row);
      predictions.push(predictLogistic(row, fit));
      basePredictions.push(fit.baseRate);
    }
  }
  return { rows, predictions, basePredictions };
}

function typicalBrier(predictions: { rows: OddsRecord[]; predictions: number[]; basePredictions: number[] }): { model: number; base: number } {
  return { model: brier(predictions.rows, predictions.predictions), base: brier(predictions.rows, predictions.basePredictions) };
}

function empiricalCdf(age: number, eventAges: number[], eventRate: number): number {
  if (eventAges.length === 0) return 0;
  let count = 0;
  for (const eventAge of eventAges) if (eventAge <= age) count++;
  return eventRate * count / eventAges.length;
}

function cohortOdds(age: number, horizonWeeks: number, eventAges: number[], eventRate: number, fallback: boolean): OddsEvaluation {
  if (fallback) {
    const medianAge = eventAges.length === 0 ? 1 : eventAges[Math.floor(eventAges.length / 2)]!;
    return {
      p_ever: eventRate,
      p_horizon: eventRate * Math.min(1, Math.max(0, horizonWeeks) / 52),
      expected_weeks: medianAge * 52.1429,
    };
  }
  const fAtAge = empiricalCdf(age, eventAges, eventRate);
  const fInfinity = eventRate;
  const remaining = Math.max(1e-9, 1 - fAtAge);
  const pEver = Math.max(0, Math.min(1, (fInfinity - fAtAge) / remaining));
  const horizonAge = age + Math.max(0, horizonWeeks) / 52.1429;
  const fHorizon = empiricalCdf(horizonAge, eventAges, eventRate);
  const pHorizon = Math.max(0, Math.min(1, (fHorizon - fAtAge) / remaining));
  const futureAges = eventAges.filter((eventAge) => eventAge > age);
  const expectedWeeks = futureAges.length > 0
    ? futureAges.reduce((sum, eventAge) => sum + (eventAge - age) * 52.1429, 0) / futureAges.length
    : eventAges.length > 0
      ? Math.max(0, (eventAges.reduce((sum, eventAge) => sum + eventAge, 0) / eventAges.length - age) * 52.1429)
      : 0;
  return { p_ever: pEver, p_horizon: pHorizon, expected_weeks: expectedWeeks };
}

function reliability(rows: OddsRecord[], predictions: number[]): OddsDiagnostics['reliability'] {
  const bucketCount = 5;
  return Array.from({ length: bucketCount }, (_, bucket) => {
    const selected = rows.map((row, index) => ({ row, prediction: predictions[index] ?? 0 }))
      .filter(({ prediction }) => Math.min(bucketCount - 1, Math.floor(prediction * bucketCount)) === bucket);
    const predicted = selected.length === 0 ? 0 : selected.reduce((sum, item) => sum + item.prediction, 0) / selected.length;
    const realised = selected.length === 0 ? 0 : selected.reduce((sum, item) => sum + (item.row.event ? 1 : 0), 0) / selected.length;
    return { bucket: `${bucket * 20}-${(bucket + 1) * 20}%`, predicted, realised, count: selected.length };
  });
}

function fitIsotonic(predictions: number[], labels: number[]): IsotonicBlock[] {
  const points = predictions.map((prediction, index) => ({ x: prediction, y: labels[index] ?? 0 })).sort((a, b) => a.x - b.x);
  const blocks: Array<{ low: number; high: number; sum: number; count: number }> = [];
  for (const point of points) {
    blocks.push({ low: point.x, high: point.x, sum: point.y, count: 1 });
    while (blocks.length > 1) {
      const last = blocks[blocks.length - 1]!;
      const previous = blocks[blocks.length - 2]!;
      if (previous.sum / previous.count <= last.sum / last.count) break;
      blocks.splice(-2, 2, { low: previous.low, high: last.high, sum: previous.sum + last.sum, count: previous.count + last.count });
    }
  }
  return blocks.map((block) => ({ low: block.low, high: block.high, value: block.sum / block.count }));
}

/** Cross-fit the calibration map so each evaluated point is excluded from its calibrator. */
function crossValidatedIsotonic(rows: OddsRecord[], predictions: number[]): { brier: number; fitted: IsotonicBlock[] } {
  const labels = rows.map((row) => row.event ? 1 : 0);
  const adjusted = new Array<number>(predictions.length).fill(0);
  const foldCount = 5;
  for (let fold = 0; fold < foldCount; fold++) {
    const trainPredictions = predictions.filter((_, index) => index % foldCount !== fold);
    const trainLabels = labels.filter((_, index) => index % foldCount !== fold);
    const blocks = fitIsotonic(trainPredictions, trainLabels);
    for (let index = fold; index < predictions.length; index += foldCount) adjusted[index] = applyIsotonic(predictions[index]!, blocks);
  }
  return { brier: brier(rows, adjusted), fitted: fitIsotonic(predictions, labels) };
}

function applyIsotonic(prediction: number, blocks: IsotonicBlock[]): number {
  const block = blocks.find((candidate) => prediction <= candidate.high) ?? blocks[blocks.length - 1];
  return block?.value ?? prediction;
}

export interface OddsModel {
  readonly diagnostics: OddsDiagnostics;
  evaluateOdds(protocol: SnapshotProtocol, horizonWeeks: number): OddsEvaluation;
}

/** Fit a snapshot-only cohort curve and cross-validated optional terms. */
export function fitOddsModel(protocols: readonly SnapshotProtocol[], watchlistSlugs: ReadonlySet<string>): OddsModel {
  const cohort = makeCohort(protocols, watchlistSlugs);
  const events = cohort.filter((row) => row.event);
  const eventAges = events.map((row) => row.ageYears).sort((a, b) => a - b);
  const eventRate = cohort.length > 0 ? events.length / cohort.length : 0;
  const fallbackUsed = events.length < 40 || cohort.length < 80;
  const fallbackReason = fallbackUsed
    ? `Only ${events.length} priced peers across ${cohort.length} eligible dated protocols; use the empirical cohort event rate and median priced-peer age as a small-sample fallback.`
    : null;
  const folds = tenFoldSplits(cohort);
  const forward = walkForwardSplits(cohort);
  const candidates = ['age', 'log_tvl', 'growth_7d', 'category'] as const;
  const selected: string[] = [];
  const termSelection: OddsDiagnostics['term_selection'] = [];
  for (const term of candidates) {
    const ten = typicalBrier(cvPredictions(folds, [...selected, term]));
    const walk = typicalBrier(cvPredictions(forward, [...selected, term]));
    const tenBase = typicalBrier(cvPredictions(folds, selected));
    const walkBase = typicalBrier(cvPredictions(forward, selected));
    const keep = ten.model < tenBase.model && walk.model < walkBase.model;
    termSelection.push({
      term,
      ten_fold_brier: ten.model,
      ten_fold_base_rate_brier: tenBase.model,
      walk_forward_brier: walk.model,
      walk_forward_base_rate_brier: walkBase.model,
      selected: keep,
    });
    if (keep) selected.push(term);
  }
  const placeboTen = typicalBrier(cvPredictions(folds, [...selected, 'placebo']));
  const placeboWalk = typicalBrier(cvPredictions(forward, [...selected, 'placebo']));
  const placeboTenBase = typicalBrier(cvPredictions(folds, selected));
  const placeboWalkBase = typicalBrier(cvPredictions(forward, selected));
  const placeboTenImproved = placeboTen.model < placeboTenBase.model;
  const placeboWalkImproved = placeboWalk.model < placeboWalkBase.model;
  const placeboSelected = placeboTenImproved && placeboWalkImproved;

  const tenFinal = cvPredictions(folds, selected);
  const walkFinal = cvPredictions(forward, selected);
  const tenScores = typicalBrier(tenFinal);
  const walkScores = typicalBrier(walkFinal);
  const isotonic = crossValidatedIsotonic(tenFinal.rows, tenFinal.predictions);
  const isotonicBlocks = isotonic.fitted;
  const isotonicBrier = isotonic.brier;
  const isotonicApplied = isotonicBrier + 1e-8 < tenScores.model;
  const finalFit = fitLogistic(cohort, selected);
  const diagnostics: OddsDiagnostics = {
    cohort_size: cohort.length,
    priced_peers: events.length,
    event_rate: eventRate,
    age_curve: 'The empirical event-time CDF is the priced-peer fraction multiplied by the fraction of priced-peer listing ages at or below the queried age. It treats each priced peer age on 2026-11-14 as an interval-censored token time proxy.',
    fallback_used: fallbackUsed,
    fallback_reason: fallbackReason,
    ten_fold_brier: tenScores.model,
    ten_fold_base_rate_brier: tenScores.base,
    walk_forward_brier: walkScores.model,
    walk_forward_base_rate_brier: walkScores.base,
    reliability: reliability(tenFinal.rows, tenFinal.predictions),
    isotonic_applied: isotonicApplied,
    isotonic_brier: isotonicBrier,
    term_selection: termSelection,
    placebo: {
      term: 'fixed-seed noise column',
      ten_fold_improved: placeboTenImproved,
      walk_forward_improved: placeboWalkImproved,
      selected: placeboSelected,
      selection_test_passed: !placeboSelected,
      passed: !placeboSelected,
    },
    selected_terms: selected,
    limitation: 'The snapshot has no token-launch dates, so listed_at is only an interval-censored proxy for token time. Brier and reliability use held-out priced-peer status as a current-snapshot proxy, not observed future launches.',
  };
  return {
    diagnostics,
    evaluateOdds(protocol: SnapshotProtocol, horizonWeeks: number): OddsEvaluation {
      const age = ageAtSnapshot(protocol.listed_at) ?? 0;
      const base = cohortOdds(age, horizonWeeks, eventAges, eventRate, fallbackUsed);
      const matching = cohort.find((row) => row.slug === protocol.slug);
      if (selected.length === 0 || matching === undefined) {
        return isotonicApplied
          ? { ...base, p_ever: applyIsotonic(base.p_ever, isotonicBlocks) }
          : base;
      }
      const adjustment = predictLogistic(matching, finalFit) - Math.log(Math.max(1e-5, eventRate) / Math.max(1e-5, 1 - eventRate));
      const adjustedEver = sigmoid(Math.log(Math.max(1e-8, base.p_ever) / Math.max(1e-8, 1 - base.p_ever)) + adjustment);
      const adjustedHorizon = sigmoid(Math.log(Math.max(1e-8, base.p_horizon) / Math.max(1e-8, 1 - base.p_horizon)) + adjustment);
      return isotonicApplied
        ? { ...base, p_ever: applyIsotonic(adjustedEver, isotonicBlocks), p_horizon: adjustedHorizon }
        : { ...base, p_ever: adjustedEver, p_horizon: adjustedHorizon };
    },
  };
}

/** Convenience entry point for a protocol and horizon, fitted from its supplied snapshot cohort. */
export function evaluateOdds(
  protocol: SnapshotProtocol,
  horizonWeeks: number,
  protocols: readonly SnapshotProtocol[],
  watchlistSlugs: ReadonlySet<string>,
): OddsEvaluation {
  return fitOddsModel(protocols, watchlistSlugs).evaluateOdds(protocol, horizonWeeks);
}
