import type { SnapshotProtocol } from './classify.ts';
import type { OddsEvaluation } from './odds-model.ts';

export interface FarmScenario {
  capital_usd: number;
  horizon_weeks: number;
  drop_share: number;
  hours_per_week: number;
  funding_chain: string;
  share_mode?: 'simple' | 'time-weighted';
  odds_mode?: 'ever' | 'horizon';
  points_started_weeks?: number;
}

export const DEFAULT_FARM_SCENARIO: FarmScenario = {
  capital_usd: 5_000,
  horizon_weeks: 12,
  drop_share: 0.07,
  hours_per_week: 3,
  funding_chain: 'Ethereum',
};

export interface FarmParameter {
  name: string;
  value: number | string;
  basis: 'fitted' | 'assumption';
  note: string;
}

export interface FarmEvaluation {
  scenario: FarmScenario;
  verdict: 'FARM' | 'WATCH' | 'SKIP' | 'WAIT';
  expected_drop_usd: number;
  costs_usd: number;
  costs: { gas_in_usd: number; gas_out_usd: number; bridge_usd: number; slippage_usd: number };
  opportunity_usd: number;
  risk_haircut_usd: number;
  net_usd: number;
  hours: number;
  net_per_hour: number;
  share: number;
  break_even_capital_usd: number;
  break_even_capital_found: boolean;
  break_even_drop_share: number;
  break_even_drop_share_found: boolean;
  parameters: FarmParameter[];
}

// Assumption: chain costs are illustrative USD estimates, not live quotes.
const CHAIN_GAS_USD: Readonly<Record<string, number>> = {
  Ethereum: 12, Arbitrum: 0.35, Optimism: 0.35, Base: 0.25,
  Polygon: 0.15, BNB: 0.2, Avalanche: 0.3, Solana: 0.05,
  Plasma: 0.1, Monad: 0.1,
};
// Assumption: annual risk haircuts rise for younger and smaller protocols.
const RISK_BASE_RATE = 0.12;
// Assumption: smaller-TVL and younger-protocol annual risk premiums use fixed scales.
const SMALL_TVL_RISK_PREMIUM = 0.12;
const YOUNG_PROTOCOL_RISK_PREMIUM = 0.10;
const TVL_LOG10_RISK_SCALE = 10;
const YOUNG_PROTOCOL_FULL_RISK_AGE_YEARS = 3;
// Assumption: annual opportunity cost uses a 4.5% T-bill proxy and zero deposit yield.
const TBILL_RATE = 0.045;
const DEPOSIT_YIELD = 0;
// Assumption: a year contains 52.1429 weeks for age and opportunity-cost conversions.
const WEEKS_PER_YEAR = 52.1429;
// Assumption: $25/hour is the minimum value of the farmer's time.
const VALUE_OF_TIME_USD_PER_HOUR = 25;
// Assumption: change_7d is stored in percentage points, so below -10 triggers the exit rule.
const EXIT_CHANGE_7D = -10;
// Assumption: round-trip slippage is 0.15% of deployed capital.
const SLIPPAGE_RATE = 0.0015;
// Assumption: cross-chain bridge cost is a $4 base plus one quarter of source-chain gas.
const BRIDGE_BASE_USD = 4;
const BRIDGE_SOURCE_GAS_FACTOR = 0.25;

function finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function gasFor(chain: string): number {
  return CHAIN_GAS_USD[chain] ?? 1.5;
}

function riskRate(tvlUsd: number, ageYears: number): number {
  const smallPremium = SMALL_TVL_RISK_PREMIUM * (1 - clamp(Math.log10(Math.max(1, tvlUsd)) / TVL_LOG10_RISK_SCALE, 0, 1));
  const youngPremium = YOUNG_PROTOCOL_RISK_PREMIUM * (1 - clamp(ageYears / YOUNG_PROTOCOL_FULL_RISK_AGE_YEARS, 0, 1));
  return RISK_BASE_RATE + smallPremium + youngPremium;
}

interface ScenarioMath {
  expectedDrop: number;
  costs: FarmEvaluation['costs'];
  totalCosts: number;
  opportunity: number;
  riskHaircut: number;
  net: number;
  hours: number;
  netPerHour: number;
  share: number;
}

function economics(
  protocol: SnapshotProtocol,
  ageYears: number,
  weeksToLaunch: number,
  pEver: number,
  ifLaunchValueUsd: number,
  scenario: FarmScenario,
  dropShare: number,
): ScenarioMath {
  const capital = Math.max(0, finite(scenario.capital_usd, 0));
  const horizon = Math.max(0, finite(scenario.horizon_weeks, 0));
  const weeksSoFar = Math.max(0, finite(scenario.points_started_weeks ?? ageYears * WEEKS_PER_YEAR, ageYears * WEEKS_PER_YEAR));
  const yourPoints = capital * (scenario.share_mode === 'simple' ? 1 : horizon);
  const totalPoints = Math.max(1e-9, protocol.tvl_usd * (scenario.share_mode === 'simple' ? 1 : weeksSoFar + Math.max(0, weeksToLaunch)) + yourPoints);
  const share = clamp(yourPoints / totalPoints, 0, 1);
  const expectedDrop = Math.max(0, ifLaunchValueUsd) * clamp(dropShare, 0, 1) * share * clamp(pEver, 0, 1);
  const targetChain = protocol.chains[0] ?? 'Unknown';
  const gasIn = gasFor(targetChain);
  const gasOut = gasFor(targetChain);
  const bridge = scenario.funding_chain === targetChain ? 0 : BRIDGE_BASE_USD + gasFor(scenario.funding_chain) * BRIDGE_SOURCE_GAS_FACTOR;
  const slippage = capital * SLIPPAGE_RATE;
  const costs = { gas_in_usd: gasIn, gas_out_usd: gasOut, bridge_usd: bridge, slippage_usd: slippage };
  const totalCosts = gasIn + gasOut + bridge + slippage;
  const opportunity = capital * (TBILL_RATE - DEPOSIT_YIELD) * horizon / WEEKS_PER_YEAR;
  const riskHaircut = capital * riskRate(protocol.tvl_usd, ageYears) * horizon / 52;
  const net = expectedDrop - totalCosts - opportunity - riskHaircut;
  // Assumption: half an hour for setup plus the scenario's weekly time budget.
  const hours = 0.5 + Math.max(0, finite(scenario.hours_per_week, 0)) * horizon;
  return { expectedDrop, costs, totalCosts, opportunity, riskHaircut, net, hours, netPerHour: hours > 0 ? net / hours : 0, share };
}

/** Compute time-weighted points share and economics for any caller-selected scenario. */
export function evaluateFarm(
  protocol: SnapshotProtocol,
  noTokenAgeYears: number | null,
  odds: OddsEvaluation,
  ifLaunchValueUsd: number,
  scenario: FarmScenario = DEFAULT_FARM_SCENARIO,
): FarmEvaluation {
  const ageYears = noTokenAgeYears === null ? 1 : Math.max(0, finite(noTokenAgeYears, 1));
  const weeksToLaunch = Math.max(0, finite(odds.expected_weeks, 0));
  const pEver = clamp(finite(odds.p_ever, 0), 0, 1);
  const probability = scenario.odds_mode === 'horizon' ? clamp(finite(odds.p_horizon, 0), 0, 1) : pEver;
  const baseline = economics(protocol, ageYears, weeksToLaunch, probability, ifLaunchValueUsd, scenario, scenario.drop_share);

  // Reward is concave in capital; costs scale linearly beyond fixed transaction costs.
  const horizon = Math.max(0, finite(scenario.horizon_weeks, 0));
  const duration = scenario.share_mode === 'simple' ? 1 : horizon;
  const priorPoints = Math.max(0, protocol.tvl_usd) * (scenario.share_mode === 'simple' ? 1
    : Math.max(0, finite(scenario.points_started_weeks ?? ageYears * WEEKS_PER_YEAR, ageYears * WEEKS_PER_YEAR)) + weeksToLaunch);
  const rewardScale = Math.max(0, ifLaunchValueUsd)
    * clamp(scenario.drop_share, 0, 1) * probability * duration;
  const linearCostRate = SLIPPAGE_RATE
    + (TBILL_RATE - DEPOSIT_YIELD) * horizon / WEEKS_PER_YEAR
    + riskRate(protocol.tvl_usd, ageYears) * horizon / 52;
  const maxNetCapital = duration > 0 && priorPoints > 0 && linearCostRate > 0
    ? Math.max(0, (Math.sqrt(rewardScale * priorPoints / linearCostRate) - priorPoints) / duration)
    : 0;
  let capitalLow = 0;
  let capitalHigh = maxNetCapital;
  const capitalFound = maxNetCapital > 0
    && economics(protocol, ageYears, weeksToLaunch, probability, ifLaunchValueUsd,
      { ...scenario, capital_usd: maxNetCapital }, scenario.drop_share).net > 0;
  if (capitalFound) {
    for (let iteration = 0; iteration < 60; iteration++) {
      const middle = (capitalLow + capitalHigh) / 2;
      const trial = economics(protocol, ageYears, weeksToLaunch, probability, ifLaunchValueUsd,
        { ...scenario, capital_usd: middle }, scenario.drop_share);
      if (trial.net > 0) capitalHigh = middle;
      else capitalLow = middle;
    }
  }
  let dropLow = 0;
  let dropHigh = 1;
  const dropFound = economics(protocol, ageYears, weeksToLaunch, probability, ifLaunchValueUsd, scenario, 1).net > 0;
  if (dropFound) {
    for (let iteration = 0; iteration < 60; iteration++) {
      const middle = (dropLow + dropHigh) / 2;
      if (economics(protocol, ageYears, weeksToLaunch, probability, ifLaunchValueUsd, scenario, middle).net > 0) dropHigh = middle;
      else dropLow = middle;
    }
  }

  const waiting = protocol.change_7d !== null && protocol.change_7d < EXIT_CHANGE_7D;
  const verdict = waiting ? 'WAIT' : baseline.net <= 0 ? 'SKIP' : baseline.netPerHour >= VALUE_OF_TIME_USD_PER_HOUR ? 'FARM' : 'WATCH';
  return {
    scenario, verdict,
    expected_drop_usd: baseline.expectedDrop,
    costs_usd: baseline.totalCosts,
    costs: baseline.costs,
    opportunity_usd: baseline.opportunity,
    risk_haircut_usd: baseline.riskHaircut,
    net_usd: baseline.net,
    hours: baseline.hours,
    net_per_hour: baseline.netPerHour,
    share: baseline.share,
    break_even_capital_usd: capitalFound ? capitalHigh : 0,
    break_even_capital_found: capitalFound,
    break_even_drop_share: dropFound ? dropHigh : 1,
    break_even_drop_share_found: dropFound,
    parameters: [
      { name: 'scenario_capital_usd', value: scenario.capital_usd, basis: 'assumption', note: 'User-selected capital for this scenario.' },
      { name: 'scenario_horizon_weeks', value: scenario.horizon_weeks, basis: 'assumption', note: 'User-selected farming horizon.' },
      { name: 'scenario_drop_share', value: scenario.drop_share, basis: 'assumption', note: 'User-selected fraction of token value allocated to the drop.' },
      { name: 'scenario_hours_per_week', value: scenario.hours_per_week, basis: 'assumption', note: 'User-selected weekly time budget.' },
      { name: 'funding_chain', value: scenario.funding_chain, basis: 'assumption', note: 'Starting chain used to estimate whether a bridge is needed.' },
      { name: 'if_launch_value_usd', value: ifLaunchValueUsd, basis: 'fitted', note: 'Predicted by the held-out peer value model.' },
      { name: 'p_ever', value: pEver, basis: 'fitted', note: 'Conditional odds from the dated peer cohort.' },
      { name: 'p_horizon', value: clamp(finite(odds.p_horizon, 0), 0, 1), basis: 'fitted', note: 'Conditional cohort odds of a token event during the selected horizon.' },
      { name: 'weeks_to_launch', value: weeksToLaunch, basis: 'fitted', note: 'Expected weeks from the listing-age cohort; listing age proxies launch timing.' },
      { name: 'weeks_so_far', value: Math.max(0, finite(scenario.points_started_weeks ?? ageYears * WEEKS_PER_YEAR, ageYears * WEEKS_PER_YEAR)), basis: 'assumption', note: 'Points history defaults to protocol listing age; the user may override it.' },
      { name: 'weeks_per_year', value: WEEKS_PER_YEAR, basis: 'assumption', note: 'Conversion used for listing age and opportunity cost.' },
      { name: 'tvl_average_usd', value: protocol.tvl_usd, basis: 'assumption', note: 'Current TVL stands in for average TVL over the points window.' },
      { name: 'gas_in_usd', value: baseline.costs.gas_in_usd, basis: 'assumption', note: 'Illustrative chain gas estimate for opening the position.' },
      { name: 'gas_out_usd', value: baseline.costs.gas_out_usd, basis: 'assumption', note: 'Illustrative chain gas estimate for closing the position.' },
      { name: 'bridge_usd', value: baseline.costs.bridge_usd, basis: 'assumption', note: 'Illustrative bridge cost based on the funding and target chains.' },
      { name: 'tbill_rate_annual', value: TBILL_RATE, basis: 'assumption', note: 'Annual opportunity-cost proxy.' },
      { name: 'deposit_yield_annual', value: DEPOSIT_YIELD, basis: 'assumption', note: 'Deposit yield defaults to zero.' },
      { name: 'risk_rate_annual', value: riskRate(protocol.tvl_usd, ageYears), basis: 'assumption', note: 'Age- and TVL-adjusted risk haircut.' },
      { name: 'risk_base_rate_annual', value: RISK_BASE_RATE, basis: 'assumption', note: 'Base annual risk haircut before TVL and age premiums.' },
      { name: 'risk_small_tvl_premium_annual', value: SMALL_TVL_RISK_PREMIUM, basis: 'assumption', note: 'Maximum annual premium for small TVL.' },
      { name: 'risk_young_protocol_premium_annual', value: YOUNG_PROTOCOL_RISK_PREMIUM, basis: 'assumption', note: 'Maximum annual premium for young listing age.' },
      { name: 'risk_tvl_log10_scale', value: TVL_LOG10_RISK_SCALE, basis: 'assumption', note: 'TVL scale used to taper the small-protocol premium.' },
      { name: 'risk_full_age_years', value: YOUNG_PROTOCOL_FULL_RISK_AGE_YEARS, basis: 'assumption', note: 'Listing age at which young-protocol premium tapers to zero.' },
      { name: 'slippage_rate_round_trip', value: SLIPPAGE_RATE, basis: 'assumption', note: 'Round-trip slippage on deployed capital.' },
      { name: 'bridge_base_usd', value: BRIDGE_BASE_USD, basis: 'assumption', note: 'Base bridge cost before the source-chain gas component.' },
      { name: 'bridge_source_gas_factor', value: BRIDGE_SOURCE_GAS_FACTOR, basis: 'assumption', note: 'Share of source-chain gas added to bridge cost.' },
      { name: 'setup_hours', value: 0.5, basis: 'assumption', note: 'Fixed setup time added to weekly scenario time.' },
      { name: 'value_of_time_usd_per_hour', value: VALUE_OF_TIME_USD_PER_HOUR, basis: 'assumption', note: 'Minimum hourly return for a FARM verdict.' },
      { name: 'exit_change_7d_pct', value: EXIT_CHANGE_7D, basis: 'assumption', note: 'Seven-day TVL decline percentage that triggers WAIT.' },
      { name: 'missing_listing_age_years', value: 1, basis: 'assumption', note: 'Fallback listing age when unavailable in the snapshot.' },
      { name: 'share_mode', value: scenario.share_mode ?? 'time-weighted', basis: 'assumption', note: 'Simple share is capital divided by TVL plus capital; time-weighted share also includes points history.' },
      { name: 'odds_mode', value: scenario.odds_mode ?? 'ever', basis: 'assumption', note: 'Ever keeps points eligible after the farming horizon; horizon counts only token events within it.' },
    ],
  };
}
