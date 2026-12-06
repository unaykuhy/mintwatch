// Build the ranked token-radar board and its static dashboard from one sealed snapshot.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyProtocols } from './src/classify.ts';
import { bootstrapRankRanges } from './src/bootstrap.ts';
import { fitConformalModel } from './src/conformal.ts';
import { evaluateFarm, DEFAULT_FARM_SCENARIO } from './src/farm.ts';
import { generateFarmPlan, type FarmPlanStep } from './src/plan.ts';
import { fitOddsModel } from './src/odds-model.ts';
import { buildValueModel, predictIfLaunchValue } from './src/value-model.ts';
import { ageDays, boardIssue, parseSnapshot, type BoardRow, type Snapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

import { stripTypeScriptTypes } from 'node:module';
const here = fileURLToPath(new URL('.', import.meta.url));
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
const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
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
  const range = conformal.range(value.if_launch_value, odds.p_ever);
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
  const closest = fittingPeers
    .filter((peer) => peer.slug !== protocol.slug)
    .map((peer) => ({
      peer,
      distance: Math.abs(Math.log(Math.max(1, peer.tvl_usd)) - Math.log(Math.max(1, protocol.tvl_usd)))
        + (peer.category === protocol.category ? 0 : 1.5)
        + (peer.chains.some((chain) => protocol.chains.includes(chain)) ? 0 : 0.5),
    }))
    .sort((left, right) => left.distance - right.distance || (left.peer.slug < right.peer.slug ? -1 : 1))
    .slice(0, 5)
    .map(({ peer }) => peer.name);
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

// The starter gate checks rank order, implied value, and bounded text steps through its original row shape.
const gateRows = board.map((row) => ({
  rank: row.rank,
  slug: row.slug,
  implied_value_usd: row.implied_value_usd,
  farm_steps: row.farm.farm_steps,
})) as unknown as BoardRow[];
const issue = boardIssue(gateRows, snapshot as Snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);

const radarData = {
  as_of: snapshot.as_of,
  source: snapshot.source,
  floor_usd: snapshot.floor_usd,
  watchlist_size: `${snapshot.watchlist.length} / ${snapshot.watchlist.length}`,
  board_size: board.length,
  model_version: 'fitted-value + cohort-odds + bootstrap-1',
  value_diagnostics: valueModel.diagnostics,
  odds_diagnostics: oddsModel.diagnostics,
  conformal: conformal.coverage,
  bootstrap: { seed: bootstrap.seed, replicates: bootstrap.replicates, mean_rank_spread: bootstrap.meanSpread },
  universe: classified,
  rows: board,
};
writeFileSync(join(out, 'data.js'), `window.RADAR=${JSON.stringify(radarData)};\n`);

function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    copied.push(name);
  }
  return copied;
}

copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));

// Transpile the shared evaluator without changing its source or duplicating its formulas.
// Only constant bindings are exposed as user assumptions; risk keeps its age/TVL premiums.
const runtimeNames: Record<string, string> = {
  DEFAULT_FARM_SCENARIO: 'DEFAULT_SCENARIO', CHAIN_GAS_USD: 'GAS_USD',
  SMALL_TVL_RISK_PREMIUM: 'SMALL_RISK', YOUNG_PROTOCOL_RISK_PREMIUM: 'YOUNG_RISK',
  TVL_LOG10_RISK_SCALE: 'TVL_SCALE', YOUNG_PROTOCOL_FULL_RISK_AGE_YEARS: 'FULL_AGE',
  VALUE_OF_TIME_USD_PER_HOUR: 'HOURLY_VALUE', BRIDGE_SOURCE_GAS_FACTOR: 'BRIDGE_FACTOR',
  ifLaunchValueUsd: 'launchValue', noTokenAgeYears: 'listingAge', weeksToLaunch: 'waitWeeks',
  maxNetCapital: 'optimal', linearCostRate: 'costRate', rewardScale: 'rewards',
  capitalLow: 'capLo', capitalHigh: 'capHi', dropLow: 'dropLo', dropHigh: 'dropHi',
  baseline: 'base', targetChain: 'chain', riskHaircut: 'riskCost', totalCosts: 'fees',
  priorPoints: 'prior', totalPoints: 'allPoints', yourPoints: 'points',
};
const farmSource = stripTypeScriptTypes(readFileSync(join(here, 'src/farm.ts'), 'utf8'), { mode: 'strip' })
  // Remove empty type-erasure placeholders while retaining readable source formatting.
  .replace(/^[ \t]*\n/gm, '')
  .replace(/\S[ \t]{2,}/g, (padding) => `${padding[0]} `)
  .replace(/^[ \t]*\/\/[^\n]*\n/gm, '')
  .replace(/^export /gm, '')
  .replace(/^const TBILL_RATE = [^;]+;/m, 'const TBILL_RATE = assumptions.tbill_rate;')
  .replace(/^const VALUE_OF_TIME_USD_PER_HOUR = [^;]+;/m, 'const VALUE_OF_TIME_USD_PER_HOUR = assumptions.value_of_time;')
  .replace(/^const RISK_BASE_RATE = [^;]+;/m, 'const RISK_BASE_RATE = assumptions.risk_base;')
  .replace(/\/\*\*[^]*?\*\//g, '')
  .replace(new RegExp(`\\b(${Object.keys(runtimeNames).join('|')})\\b`, 'g'), (name) => runtimeNames[name]!);
writeFileSync(join(out, 'dashboard/farm-runtime.js'),
  '// Compiled from the unchanged src/farm.ts; formulas are shared with main.ts.\n'
  + 'window.createFarmEngine = function (assumptions) {\n' + farmSource
  + '\nreturn evaluateFarm;\n};\n');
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

const laneCounts = Object.fromEntries([...new Set(classified.map((row) => row.lane))]
  .sort()
  .map((lane) => [lane, classified.filter((row) => row.lane === lane).length]));
process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} ranked rows\n` +
  `token radar: lane counts ${JSON.stringify(laneCounts)}\n` +
  `token radar: conformal coverage ${(conformal.coverage.p50.realised * 100).toFixed(2)}% / ${(conformal.coverage.p80.realised * 100).toFixed(2)}%; bootstrap mean rank spread ${bootstrap.meanSpread.toFixed(2)} places\n` +
  `token radar: wrote ${join(out, 'board.json')}, ${join(out, 'data.js')}, ${join(out, 'dashboard')}, ${join(out, 'screenshots')} (${shots.length} images), and ${join(out, 'dossier.json')}\n`,
);
