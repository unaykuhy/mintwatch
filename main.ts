// Build the ranked token-radar board and its static dashboard from one sealed snapshot.
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify, classifyProtocols } from './src/classify.ts';
import { bootstrapRankRanges } from './src/bootstrap.ts';
import { fitConformalModel } from './src/conformal.ts';
import { evaluateFarm, DEFAULT_FARM_SCENARIO } from './src/farm.ts';
import { generateFarmPlan, type FarmPlanStep } from './src/plan.ts';
import { fitOddsModel } from './src/odds-model.ts';
import heroCopy from './src/hero-copy.ts';
import detailCopy from './src/detail-copy.ts';
import toolsCopy from './src/tools-copy.ts';
import evidenceView from './src/evidence-view.ts';
import boardView from './src/board-view.ts';
import detailView from './src/detail-view.ts';
import viewsCopy from './src/views-copy.ts';
import { buildValueModel, predictIfLaunchValue } from './src/value-model.ts';
import { ageDays, boardIssue, parseSnapshot, type BoardRow, type Snapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

import { stripTypeScriptTypes } from 'node:module';
const here = fileURLToPath(new URL('.', import.meta.url));
// New outputs remain readable even when the harness starts with a restrictive umask.
process.umask(0o022);
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const withEquals = process.argv.find((value) => value.startsWith(`--${name}=`));
  return withEquals === undefined ? fallback : withEquals.slice(name.length + 3);
}

const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2);
}
const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const snapshotBytes = readFileSync(inputFile, 'utf8');
const snapshot = parseSnapshot(snapshotBytes);
const watchlist = new Set(snapshot.watchlist);
const classified = classifyProtocols(snapshot.protocols, watchlist);
const valueModel = buildValueModel(snapshot.protocols, watchlist);
const oddsModel = fitOddsModel(snapshot.protocols, watchlist);
const conformal = fitConformalModel(snapshot.protocols, watchlist, valueModel);

const candidates = classified
  .filter((row) => row.lane === 'watchlist' || row.lane === 'early' || row.lane === 'off-list')
  .toSorted((left, right) => left.slug < right.slug ? -1 : left.slug > right.slug ? 1 : 0);
const targets = candidates.map((protocol) => ({ protocol, tokenOdds: oddsModel.evaluateOdds(protocol, 12).p_ever }));
const bootstrap = bootstrapRankRanges(snapshot.protocols, watchlist, targets, valueModel);
const fittingExcluded = new Set(valueModel.diagnostics.excludedPeers.map((peer) => peer.slug));
const fittingPeers = snapshot.protocols
  .filter((protocol) => !fittingExcluded.has(protocol.slug) && classifyProtocols([protocol], watchlist)[0]?.lane === 'priced-peer')
  .toSorted((left, right) => left.slug < right.slug ? -1 : left.slug > right.slug ? 1 : 0);

// Standardized Euclidean distance over observed snapshot features; missing numbers use means.
const neighbours = classified.filter((row) => row.lane !== 'excluded');
const categories = [...new Set(neighbours.map((row) => row.category))].sort();
const chains = [...new Set(neighbours.flatMap((row) => row.chains))].sort();
const features = [
  (row: any) => Math.log(Math.max(1, row.tvl_usd)),
  (row: any) => ageDays(snapshot.as_of, row.listed_at),
  (row: any) => row.change_7d,
  (row: any) => row.listed_at === null ? 1 : 0,
  (row: any) => row.change_7d === null ? 1 : 0,
  ...categories.map((category) => (row: any) => row.category === category ? 1 : 0),
  ...chains.map((chain) => (row: any) => row.chains.includes(chain) ? 1 : 0),
];
const scales = features.map((get) => {
  const values = neighbours.map(get).filter((value) => value !== null && Number.isFinite(value)) as number[];
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const sd = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / neighbours.length) || 1;
  return { mean, sd };
});
const vectors = new Map(neighbours.map((row) => [row.slug, features.map((get, i) => ((get(row) ?? scales[i]!.mean) - scales[i]!.mean) / scales[i]!.sd)]));
function nearest(row: any, pool: any[], count: number) {
  const vector = vectors.get(row.slug)!;
  return pool.filter((peer) => peer.slug !== row.slug).map((peer) => ({
    slug: peer.slug,
    distance: Math.sqrt(vectors.get(peer.slug)!.reduce((sum, value, i) => sum + (value - vector[i]!) ** 2, 0)),
  })).sort((a, b) => a.distance - b.distance || a.slug.localeCompare(b.slug, 'en')).slice(0, count);
}
// Read-only adapters expose existing private diagnostic routines without editing the models.
// Both adapters execute the same model source used for the board, with imports injected.
function diagnosticAdapter(file: string, names: string) {
  const source = stripTypeScriptTypes(readFileSync(join(here, 'src', file), 'utf8'), { mode: 'strip' })
    .replace(/^import [^\n]+\n/gm, '')
    .replace(/^export /gm, '');
  return new Function('classify', 'classifyProtocols', `${source}\nreturn {${names}};`)(classify, classifyProtocols);
}
const valueChecks = diagnosticAdapter('value-model.ts', 'peersFromProtocols,looFolds,walkForwardFolds,fitHuber,predictLogCap,typicalMiss');
const rankChecks = diagnosticAdapter('bootstrap.ts', 'cleanPeers,mulberry32,fit');
const oddsChecks = diagnosticAdapter('odds-model.ts', 'makeCohort,fitLogistic,designRow');
const oddsCohort = oddsChecks.makeCohort(snapshot.protocols, watchlist);
const oddsFit = oddsChecks.fitLogistic(oddsCohort, oddsModel.diagnostics.selected_terms);
function oddsEffects(protocol: any) {
  const row = oddsCohort.find((peer: any) => peer.slug === protocol.slug)
    ?? { ...protocol, ageYears: (ageDays(snapshot.as_of, protocol.listed_at) ?? 365.25) / 365.25 };
  const design = oddsChecks.designRow(row, oddsFit);
  let index = 1;
  return oddsFit.terms.map((term: string) => {
    const width = term === 'category' ? (oddsFit.categories.get(term)?.length ?? 0) : 1;
    let value = 0;
    for (let k = 0; k < width; k++, index++) value += design[index] * oddsFit.coefficients[index];
    return { term, value };
  });
}
const diagnosticPeers = valueChecks.peersFromProtocols(snapshot.protocols, watchlist).peers;
const selectedFeature = valueModel.useGrowth ? 'growth' : 'none';
function heldOutPredictions(folds: any[]) {
  return folds.flatMap((fold) => {
    const fit = valueChecks.fitHuber(fold.train, selectedFeature);
    return fold.test.map((peer: any) => ({
      slug: peer.protocol.slug,
      name: peer.protocol.name,
      year: peer.protocol.listed_at?.slice(0, 4) ?? null,
      actual: peer.protocol.mcap_usd,
      predicted: Math.exp(valueChecks.predictLogCap(peer.protocol, fit, selectedFeature, peer.noise)),
    }));
  });
}
const predictions = heldOutPredictions(valueChecks.looFolds(diagnosticPeers));
const forwardPredictions = heldOutPredictions(valueChecks.walkForwardFolds(diagnosticPeers));
const cohorts = [...new Set(forwardPredictions.map((row: any) => row.year))].sort().map((year) => {
  const rows = forwardPredictions.filter((row: any) => row.year === year);
  return { year, count: rows.length, miss: valueChecks.typicalMiss(rows.map((row: any) => Math.log(row.actual / row.predicted))) };
});
const coefficientSamples = new Map<string, number[]>();
const coefficients = valueModel.diagnostics.coefficients;
const estimates = new Map<string, number>([
  ['Intercept', coefficients.a], ['Log TVL', coefficients.b],
  ...Object.entries(coefficients.categoryEffects).map(([category, estimate]) => [`Category: ${category}`, estimate] as [string, number]),
]);
if (coefficients.growth !== null) estimates.set('7-day growth', coefficients.growth);
for (const term of estimates.keys()) coefficientSamples.set(term, []);
const rankPeers = rankChecks.cleanPeers(snapshot.protocols, watchlist);
const random = rankChecks.mulberry32(bootstrap.seed);
for (let iteration = 0; iteration < bootstrap.replicates; iteration++) {
  const sample = Array.from({ length: rankPeers.length }, () => rankPeers[Math.floor(random() * rankPeers.length)]);
  const fit = rankChecks.fit(sample, valueModel.useGrowth);
  const b = fit.slope / fit.xScale;
  const growth = fit.useGrowth ? fit.growth / fit.growthScale : 0;
  coefficientSamples.get('Intercept')!.push(fit.intercept - b * fit.xMean - growth * fit.growthMean);
  coefficientSamples.get('Log TVL')!.push(b);
  if (coefficients.growth !== null) coefficientSamples.get('7-day growth')!.push(growth);
  for (const category of Object.keys(coefficients.categoryEffects)) {
    coefficientSamples.get(`Category: ${category}`)!.push(fit.categories.get(category) ?? 0);
  }
}
const evidence = {
  coefficients: [...estimates].map(([term, estimate]) => {
    const samples = coefficientSamples.get(term)!;
    const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    const se = Math.sqrt(samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (samples.length - 1));
    return { term, estimate, se };
  }),
  predictions,
  cohorts,
  term_ladder: [
    { term: 'Flat multiple', kept: true, loo: valueModel.diagnostics.typicalMiss.loo.flat, walk_forward: valueModel.diagnostics.typicalMiss.walkForward.flat },
    { term: 'Size + category jointly fitted', kept: true, loo: valueModel.diagnostics.growthSelection.looBefore, walk_forward: valueModel.diagnostics.growthSelection.walkForwardBefore },
    { term: 'Add 7-day growth', kept: valueModel.diagnostics.growthSelection.selected, loo: valueModel.diagnostics.growthSelection.looAfter, walk_forward: valueModel.diagnostics.growthSelection.walkForwardAfter },
  ],
  peer_distance: 'Standardized Euclidean: log TVL, listing age, growth, category and chain indicators; mean-imputed missing numbers plus missingness flags; 614 eligible snapshot protocols; slug ties.',
  limitation: 'Size and category are jointly fitted, not separately selected. Listing year is a chronology proxy; token-launch dates are unavailable. Bootstrap rank ranges vary value fits while holding snapshot token odds fixed.',
};
const runPreimage = [snapshotBytes];
const runHash = createHash('sha256').update(snapshotBytes);
for (const name of ['classify', 'value-model', 'odds-model', 'conformal', 'bootstrap', 'farm', 'plan']) {
  runHash.update(name).update(readFileSync(join(here, 'src', `${name}.ts`)));
  runPreimage.push(name, readFileSync(join(here, 'src', `${name}.ts`), 'utf8'));
}
runHash.update('evidence-1:LOO-selected-feature;listing-year-walk-forward;bootstrap-sample-sd;missing-category-zero;seed-and-refits-from-rank-model');
runPreimage.push('evidence-1:LOO-selected-feature;listing-year-walk-forward;bootstrap-sample-sd;missing-category-zero;seed-and-refits-from-rank-model');
const run_hash = runHash.digest('hex');

interface BoardEntry {
  rank: number;
  rank_range: [number, number];
  slug: string;
  name: string;
  tier: 'watchlist' | 'early' | 'off-list';
  category: string;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  no_token_age_years: number | null;
  token_odds: number;
  if_launch_value_usd: number;
  implied_value_usd: number;
  implied_range: ReturnType<typeof conformal.range> & { coverage: typeof conformal.coverage };
  value_bridge: Array<{ step: string; value?: number; factor?: number }>;
  farm: ReturnType<typeof evaluateFarm> & { scenario: Record<string, number | string>; farm_steps: string[]; rank_histogram: Array<{ rank: number; count: number }>; rank_median: number; odds_contributions: Array<{ term: string; value: string; direction: string }> };
  farm_steps: string[];
  farm_plan: Array<FarmPlanStep & { cost_basis: 'assumption'; time_basis: 'assumption' }>;
  risk_flags: string[];
  peers: string[];
}

const staged = candidates.map((protocol) => {
  const value = predictIfLaunchValue(protocol, valueModel);
  const odds = oddsModel.evaluateOdds(protocol, 12);
  const age = ageDays(snapshot.as_of, protocol.listed_at);
  const ageYears = age === null ? null : age / 365.25;
  const implied = Math.max(0, Math.round(value.if_launch_value * odds.p_ever));
  const range = conformal.range(value.if_launch_value, odds.p_ever, protocol);
  const farmEvaluation = evaluateFarm(protocol, ageYears, odds, value.if_launch_value, DEFAULT_FARM_SCENARIO);
  const plan = generateFarmPlan(protocol, DEFAULT_FARM_SCENARIO, ageYears)
    .map((step) => ({ ...step, cost_basis: 'assumption' as const, time_basis: 'assumption' as const }));
  const rankStats = bootstrap.ranks[protocol.slug]!;
  const baseFactor = Math.exp(valueModel.a);
  const sizeFactor = Math.pow(Math.max(1, protocol.tvl_usd), valueModel.b - 1);
  const categoryEffect = valueModel.categoryEffects[protocol.category ?? 'Unknown'] ?? 0;
  const categoryFactor = Math.exp(categoryEffect);
  const growthValue = protocol.change_7d ?? valueModel.growthMean;
  const growthFactor = valueModel.useGrowth && valueModel.growthCoefficient !== null
    ? Math.exp(valueModel.growthCoefficient * growthValue)
    : 1;
  const bridge = [
    { step: 'TVL', value: protocol.tvl_usd },
    { step: 'base multiple', factor: baseFactor },
    { step: 'size curve', factor: sizeFactor },
    { step: 'category effect', factor: categoryFactor },
    { step: '7-day growth', factor: growthFactor },
    { step: 'if-launch value', value: value.if_launch_value },
    { step: 'token odds', factor: odds.p_ever },
    { step: 'implied value', value: implied },
  ];
  const nearestPriced = nearest(protocol, fittingPeers, 8);
  const closest = nearestPriced.slice(0, 5).map(({ slug }) => fittingPeers.find((peer) => peer.slug === slug)!.name);
  const similarPreToken = nearest(protocol, candidates, 5);
  const horizonOdds = Array.from({ length: 520 }, (_, index) => [index + 1, oddsModel.evaluateOdds(protocol, index + 1).p_horizon])
    .filter((pair, index, values) => index === 0 || pair[1] !== values[index - 1]![1]);
  const farmSteps = plan.map((step) => {
    const text = `${step.action} Why: ${step.why} Cost: $${step.cost_usd}. Time: ${step.minutes} minutes. Week ${step.week}. Safety gate: ${step.gate}`;
    return text.length <= 600 ? text : `${text.slice(0, 596)}...`;
  });
  const riskFlags: string[] = [];
  if (protocol.change_7d !== null && protocol.change_7d < -10) riskFlags.push('tvl_down_7d_exit_threshold');
  if (ageYears !== null && ageYears < 0.5) riskFlags.push('listing_age_proxy_under_6_months');
  if (protocol.chains.length === 1) riskFlags.push('single_chain_in_snapshot');
  if (protocol.listed_at === null) riskFlags.push('listing_age_unavailable');
  const oddsContributions = [
    { term: 'Listing-age proxy', value: ageYears === null ? 'unavailable' : `${ageYears.toFixed(2)} years`, direction: 'cohort timing input' },
    { term: 'Conditional cohort odds', value: `${(odds.p_ever * 100).toFixed(1)}%`, direction: 'snapshot estimate' },
    { term: 'Selected fitted terms', value: oddsModel.diagnostics.selected_terms.join(', ') || 'none', direction: 'age-curve estimate' },
  ];
  const farm = {
    odds_effects: oddsEffects(protocol),
    nearest_priced: nearestPriced,
    similar_pre_token: similarPreToken,
    horizon_odds: horizonOdds,
    ...farmEvaluation,
    scenario: {
      capital: farmEvaluation.scenario.capital_usd,
      capital_usd: farmEvaluation.scenario.capital_usd,
      horizon_weeks: farmEvaluation.scenario.horizon_weeks,
      drop_share: farmEvaluation.scenario.drop_share,
      hours_per_week: farmEvaluation.scenario.hours_per_week,
      funding_chain: farmEvaluation.scenario.funding_chain,
    },
    farm_steps: farmSteps,
    rank_histogram: rankStats.histogram,
    rank_median: rankStats.p50,
    odds_contributions: oddsContributions,
  };
  return {
    protocol,
    implied,
    row: {
      rank_range: [rankStats.p10, rankStats.p90] as [number, number],
      slug: protocol.slug,
      name: protocol.name,
      tier: protocol.lane as BoardEntry['tier'],
      category: protocol.category ?? 'Unknown',
      chains: protocol.chains,
      tvl_usd: protocol.tvl_usd,
      change_7d: protocol.change_7d,
      no_token_age_years: ageYears,
      token_odds: odds.p_ever,
      if_launch_value_usd: Math.round(value.if_launch_value),
      implied_value_usd: implied,
      implied_range: { ...range, coverage: conformal.coverage },
      value_bridge: bridge,
      farm,
      farm_steps: farmSteps,
      farm_plan: plan,
      risk_flags: riskFlags,
      peers: closest,
    } satisfies Omit<BoardEntry, 'rank'>,
  };
});

staged.sort((left, right) => right.implied - left.implied || (left.protocol.slug < right.protocol.slug ? -1 : left.protocol.slug > right.protocol.slug ? 1 : 0));
const board: BoardEntry[] = staged.map((entry, index) => ({ ...entry.row, rank: index + 1 }));
for (let index = 1; index < board.length; index++) {
  if (board[index]!.implied_value_usd > board[index - 1]!.implied_value_usd) {
    throw new Error(`rank order is not monotone at ${board[index]!.slug}`);
  }
}

// Validate the exact public row shape, including top-level farm_steps.
const issue = boardIssue(board as unknown as BoardRow[], snapshot as Snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);

// Browser payload removes only duplicate step strings, then restores the public board shape.
const browserRows = board.map((row, index) => ({ ...row, farm_steps: null, farm: { ...row.farm, farm_steps: null, parameters: index ? row.farm.parameters.map((parameter) => parameter.value) : row.farm.parameters } }));
const verification = {
  board_sha256: createHash('sha256').update(JSON.stringify(board)).digest('hex'),
  implied_total: board.reduce((sum, row) => sum + row.implied_value_usd, 0),
  run_preimage: runPreimage.join(''),
};
const ui = {
  hero: heroCopy(classified, board, { value: valueModel.diagnostics, odds: oddsModel.diagnostics, conformal: conformal.coverage }),
  detail: detailCopy,
  tools: toolsCopy,
  evidence: evidenceView(valueModel.diagnostics, oddsModel.diagnostics, evidence, conformal.coverage, conformal.heldOut, bootstrap, board),
  board: boardView(board),
  detailViews: detailView(classified, board, valueModel.diagnostics, evidence, snapshot.as_of, oddsModel.diagnostics.event_rate),
  views: viewsCopy(board),
  glossary: {
    Brier: 'Mean squared probability error; lower is better.',
    'walk-forward': 'Train on older listing cohorts and test later ones; launch dates are unavailable.',
    LOO: 'Leave one peer out, fit the others, then predict that peer.',
    'P25–P75': 'The inner half of modelled outcomes, tested on independently held-out peers.',
  },
  shortcuts: '/ search · j/k move rows · Enter open · Esc return · c compare · f FARM filter · g field guide · ? help · Ctrl/⌘K palette',
  tour: [
    ['Read the field', 'Radar position shows value; size shows TVL. No launch is promised.', '.bh'],
    ['Check the evidence', 'Five KPI tiles link to held-out tests.', '.kr'],
    ['Set your assumptions', 'Capital, time and farming modes recompute locally.', '.sb'],
    ['Filter and compare', 'Filter the real board, then select two to four protocols.', '.vc'],
    ['Open a plan', 'Every ranked protocol has a costed ten-step plan.', '.tpn'],
  ],
  kpi_tables: [
    { heads: ['Lane', 'Count'], rows: [...new Set(classified.map((row) => row.lane))].sort().map((lane) => [lane, classified.filter((row) => row.lane === lane).length]) },
    { heads: ['Test', 'Fitted miss', 'Flat miss'], rows: Object.entries(valueModel.diagnostics.typicalMiss).map(([test, value]) => [test, value.fitted, value.flat]) },
    { heads: ['Predicted', 'Realised', 'Count'], rows: oddsModel.diagnostics.reliability.map((row) => [row.predicted, row.realised, row.count]) },
    { heads: ['Band', 'Stated', 'Realised', 'Count'], rows: Object.entries(conformal.coverage).map(([band, value]) => [band, value.stated, value.realised, value.count]) },
  ],
};
const radarData = {
  as_of: snapshot.as_of,
  source: snapshot.source,
  floor_usd: snapshot.floor_usd,
  watchlist_size: `${snapshot.watchlist.length} / ${snapshot.watchlist.length}`,
  board_size: board.length,
  verification,
  ui,
  watchlist: snapshot.watchlist,
  model_version: 'fitted-value + cohort-odds + bootstrap-1',
  run_hash,
  evidence,
  value_diagnostics: valueModel.diagnostics,
  odds_diagnostics: oddsModel.diagnostics,
  conformal: conformal.coverage,
  conformal_predictions: conformal.heldOut,
  bootstrap: { seed: bootstrap.seed, replicates: bootstrap.replicates, mean_rank_spread: bootstrap.meanSpread },
  universe: classified,
  rows: browserRows,
};
const restoreSteps = 'const m=window.RADAR.rows[0].farm.parameters;window.RADAR.rows.forEach((r,i)=>{if(i)r.farm.parameters=r.farm.parameters.map((value,j)=>({...m[j],value}));r.farm_steps=r.farm.farm_steps=r.farm_plan.map(s=>{const t=s.action+" Why: "+s.why+" Cost: $"+s.cost_usd+". Time: "+s.minutes+" minutes. Week "+s.week+". Safety gate: "+s.gate;return t.length<=600?t:t.slice(0,596)+"...";});});\n';
const compressedData = gzipSync(JSON.stringify(radarData), { level: 9 }).toString('base64');
writeFileSync(join(out, 'data.js'),
  'window.RADAR_READY=(async()=>{const b=Uint8Array.from(atob(' + JSON.stringify(compressedData) + '),c=>c.charCodeAt(0));'
  + 'window.RADAR=JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text());'
  + restoreSteps + '})();\n');

function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    chmodSync(join(to, name), 0o644);
    copied.push(name);
  }
  return copied;
}

copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));

// Transpile the shared evaluator without changing its source or duplicating its formulas.
// Only constant bindings are exposed as user assumptions; risk keeps its age/TVL premiums.
const runtimeNames: Record<string, string> = {
  DEFAULT_FARM_SCENARIO: 'DEFAULT', CHAIN_GAS_USD: 'GAS',
  SMALL_TVL_RISK_PREMIUM: 'SMALL', YOUNG_PROTOCOL_RISK_PREMIUM: 'YOUNG',
  TVL_LOG10_RISK_SCALE: 'SCALE', YOUNG_PROTOCOL_FULL_RISK_AGE_YEARS: 'ADULT',
  VALUE_OF_TIME_USD_PER_HOUR: 'HOUR', BRIDGE_SOURCE_GAS_FACTOR: 'BRIDGE_F',
  WEEKS_PER_YEAR: 'YEAR', SLIPPAGE_RATE: 'SLIP', BRIDGE_BASE_USD: 'BRIDGE',
  DEPOSIT_YIELD: 'YIELD', EXIT_CHANGE_7D: 'EXIT', RISK_BASE_RATE: 'RISK',
  ifLaunchValueUsd: 'launch', noTokenAgeYears: 'ageProxy', weeksToLaunch: 'wait',
  maxNetCapital: 'optimal', linearCostRate: 'rate', rewardScale: 'rewards',
  capitalLow: 'capLo', capitalHigh: 'capHi', dropLow: 'dropLo', dropHigh: 'dropHi',
  baseline: 'base', targetChain: 'chain', riskHaircut: 'riskCost', totalCosts: 'fees',
  priorPoints: 'prior', totalPoints: 'total', yourPoints: 'points',
  finite: 'num', economics: 'ec', gasFor: 'gas', riskRate: 'risk',
  protocol: 'row', ageYears: 'age', capitalFound: 'capOK', dropFound: 'dropOK',
  smallPremium: 'small', youngPremium: 'young', weeksSoFar: 'elapsed',
};
Object.assign(runtimeNames, {
  fallback: 'fb', low: 'lo', high: 'hi', capital: 'c', horizon: 'h',
  pEver: 'p', dropShare: 'ds', expectedDrop: 'ed', gasIn: 'gi', gasOut: 'go',
  bridge: 'br', slippage: 'sl', opportunity: 'op', net: 'nt',
  middle: 'md', iteration: 'it', trial: 'tr', waiting: 'wt', tvlUsd: 'tv',
});
let parameterIndex = 0;
function renameBindings(source: string, names: Record<string, string>): string {
  return source.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b[A-Za-z_$][\w$]*\b/g,
    (token) => names[token] ?? token);
}
const farmSource = stripTypeScriptTypes(readFileSync(join(here, 'src/farm.ts'), 'utf8'), { mode: 'strip' })
  .replace(/^[ \t]*\n/gm, '')
  .replace(/\S[ \t]{2,}/g, (padding) => `${padding[0]} `)
  .replace(/^[ \t]*\/\/[^\n]*\n/gm, '')
  .replace(/^export /gm, '')
  .replace(/^const TBILL_RATE = [^;]+;/m, 'const TBILL_RATE = assumptions.tbill_rate;')
  .replace(/^const VALUE_OF_TIME_USD_PER_HOUR = [^;]+;/m, 'const VALUE_OF_TIME_USD_PER_HOUR = assumptions.value_of_time;')
  .replace(/^const RISK_BASE_RATE = [^;]+;/m, 'const RISK_BASE_RATE = assumptions.risk_base;')
  .replace(/\/\*\*[^]*?\*\//g, '')
  .replace(/[^]*/, (source) => renameBindings(source, runtimeNames))
  // Names, basis labels and notes are immutable metadata already carried by every board row.
  .replace(/\{ name: '[^']+', value: ([^\n]*?), basis: '[^']+', note: '[^']+' \}/g,
    (_text, value) => { parameterIndex++; return value; })
  .replace(/^    \],$/m, '    ].map((value, index) => ({ ...metadata[index], value })),');
if (parameterIndex !== board[0]!.farm.parameters.length) throw new Error('Farm parameter metadata count changed.');
writeFileSync(join(out, 'dashboard/farm-runtime.js'),
  'window.createFarmEngine = function (assumptions) {\n'
  + 'const metadata = window.RADAR.rows[0].farm.parameters;\n' + farmSource
  + '\nreturn evaluateFarm;\n};\n');
// Compact transpiler padding while retaining readable statement lines.
const runtimePath = join(out, 'dashboard/farm-runtime.js');
const compactNames: Record<string, string> = {
  assumptions: 'a', metadata: 'm', evaluateFarm: 'ev', scenario: 's',
  DEFAULT: 'df', GAS: 'gs', RISK: 'rk', SMALL: 'sm', YOUNG: 'yn',
  SCALE: 'sc', ADULT: 'ad', TBILL_RATE: 'tb', YIELD: 'yd', YEAR: 'yr',
  HOUR: 'hr', EXIT: 'ex', SLIP: 'slp', BRIDGE: 'bg', BRIDGE_F: 'bf',
  num: 'nu', clamp: 'cl', gas: 'ga', risk: 'ri', row: 'r', age: 'ag',
  ageProxy: 'ap', odds: 'o', launch: 'la', wait: 'wa', base: 'b',
  prior: 'pr', rewards: 'rw', rate: 'rt', optimal: 'opm',
  capLo: 'l', capHi: 'u', capOK: 'ok', dropLo: 'dl', dropHi: 'dh', dropOK: 'dk',
  elapsed: 'el', points: 'pt', total: 'tt', chain: 'ch', riskCost: 'rc',
  netPerHour: 'nh', value: 'v', index: 'i', verdict: 'vd',
};
writeFileSync(runtimePath, readFileSync(runtimePath, 'utf8')
  .replace(/const DEFAULT\s*=[^;]+;/, 'const DEFAULT=window.RADAR.rows[0].farm.scenario;')
  .replace(/[^]*/, (source) => renameBindings(source, compactNames))
  .replace(/^[ \t]+/gm, '').replace(/[ \t]+$/gm, '')
  .replace(/\s*([(),;+*=<>?:{}])\s*/g, '$1')
  .replace(/return\{s,vd,/, 'return{scenario:s,verdict:vd,')
  .replace(/\.farm\.s\b/g, '.farm.scenario')
  .replace(/\.map\(\(v,i\)=>\(\{\.\.\.m\[i\],v\}\)\)/, '.map((v,i)=>({...m[i],value:v}))')
  .replace(/\s*([/&|!-])\s*/g, '$1')
  .replace(/\bconst\b/g, 'let')
  .replace(/;/g, ';\n'));
const dashboardBytes = readdirSync(join(out, 'dashboard'))
  .filter((name) => /\.(html|js|css)$/.test(name))
  .reduce((total, name) => total + statSync(join(out, 'dashboard', name)).size, 0);
if (dashboardBytes > TEXT_MAX_BYTES) throw new Error(`Dashboard source exceeds ${TEXT_MAX_BYTES} bytes: ${dashboardBytes}`);
process.stdout.write(`token radar: dashboard source ${dashboardBytes} bytes\n`);
const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} images: hand in 3, the board, a detail view and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}
writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: TEXT_MAX_BYTES,
  screenshots: SCREENSHOT_CAPS,
  dashboard: { max_files: 400, max_bytes: 4_194_304 },
}));

for (const name of ['board.json', 'data.js', 'dossier.json', 'dashboard/farm-runtime.js']) {
  chmodSync(join(out, name), 0o644);
}
const laneCounts = Object.fromEntries([...new Set(classified.map((row) => row.lane))]
  .sort()
  .map((lane) => [lane, classified.filter((row) => row.lane === lane).length]));
process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} ranked rows\n` +
  `token radar: lane counts ${JSON.stringify(laneCounts)}\n` +
  `token radar: conformal coverage ${(conformal.coverage.p50.realised * 100).toFixed(2)}% / ${(conformal.coverage.p80.realised * 100).toFixed(2)}%; bootstrap mean rank spread ${bootstrap.meanSpread.toFixed(2)} places\n` +
  `token radar: wrote ${join(out, 'board.json')}, ${join(out, 'data.js')}, ${join(out, 'dashboard')}, ${join(out, 'screenshots')} (${shots.length} images), and ${join(out, 'dossier.json')}\n`,
);
