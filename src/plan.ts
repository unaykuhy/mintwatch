import type { SnapshotProtocol } from './classify.ts';
import type { FarmScenario } from './farm.ts';

export interface FarmPlanStep {
  step: number;
  week: number;
  action: string;
  why: string;
  cost_usd: number;
  minutes: number;
  gate: string;
}

function categoryAction(category: string, name: string, chain: string, capital: number): { asset: string; testAction: string; fullAction: string; reason: string } {
  const c = category.toLowerCase();
  if (c.includes('lend') || c.includes('borrow') || c.includes('cdp')) return {
    asset: 'a stablecoin supported by the listed market',
    testAction: 'Supply and withdraw a small test amount from the lending market at ' + name + ' on ' + chain + '.',
    fullAction: 'If the test clears, supply up to $' + Math.round(capital) + ' to the lending market at ' + name + ' on ' + chain + '.',
    reason: 'A supplied balance is a direct interaction with the protocol category.',
  };
  if (c.includes('dex') || c.includes('exchange') || c.includes('liquidity')) return {
    asset: 'the two assets used by the selected pool',
    testAction: 'Add and remove a small test position in the selected pool at ' + name + ' on ' + chain + '.',
    fullAction: 'If the test clears, add up to $' + Math.round(capital) + ' to the selected pool at ' + name + ' on ' + chain + '.',
    reason: 'A pool position tests the category-specific liquidity path.',
  };
  if (c.includes('restak') || c.includes('staking')) return {
    asset: 'the native staking asset accepted by the listed route',
    testAction: 'Stake a small test amount through ' + name + ' on ' + chain + ' and check the unstaking route.',
    fullAction: 'If the test clears and the lockup is acceptable, stake up to $' + Math.round(capital) + ' through ' + name + ' on ' + chain + '.',
    reason: 'The interaction follows the protocol staking or restaking category.',
  };
  if (c.includes('yield') || c.includes('vault') || c.includes('curator') || c.includes('allocator')) return {
    asset: 'the stablecoin or collateral accepted by the named vault',
    testAction: 'Deposit a small test amount in a ' + name + ' vault on ' + chain + ', then verify the exit path.',
    fullAction: 'If the test clears, deposit up to $' + Math.round(capital) + ' into the ' + name + ' vault on ' + chain + '.',
    reason: 'A vault deposit matches the protocol yield allocation role.',
  };
  if (c.includes('bridge')) return {
    asset: 'a small supported stablecoin amount',
    testAction: 'Transfer a small test amount through ' + name + ' to ' + chain + ' and verify receipt at both ends.',
    fullAction: 'If the route reconciles, use up to $' + Math.round(capital) + ' through ' + name + ' to ' + chain + '.',
    reason: 'A minimal transfer verifies the protocol bridging path.',
  };
  if (c.includes('perpetual') || c.includes('derivative')) return {
    asset: 'a small stablecoin margin balance',
    testAction: 'Fund and withdraw a small test margin balance at ' + name + ' on ' + chain + ' without opening a directional position.',
    fullAction: 'If the test clears, fund up to $' + Math.round(capital) + ' of margin at ' + name + ' on ' + chain + '; keep exposure hedged.',
    reason: 'A low-risk margin test follows the derivatives category without assuming directional exposure.',
  };
  if (c.includes('rwa') || c.includes('real world')) return {
    asset: 'the listed stablecoin or eligible collateral',
    testAction: 'Verify eligibility and lockups, then test the minimum allowed ' + name + ' position on ' + chain + '.',
    fullAction: 'If eligible and the holding terms fit, allocate up to $' + Math.round(capital) + ' to the named asset at ' + name + ' on ' + chain + '.',
    reason: 'Eligibility and asset restrictions are specific to this real-world-asset category.',
  };
  return {
    asset: 'a small supported stablecoin amount',
    testAction: 'Open a small supported position in ' + name + ' on ' + chain + ' and verify the exit path.',
    fullAction: 'If the test clears, use up to $' + Math.round(capital) + ' for the supported ' + category + ' position at ' + name + ' on ' + chain + '.',
    reason: 'This first position validates the ' + category + ' route recorded for ' + name + '.',
  };
}

/** Build a deterministic, protocol-specific ten-step plan from its snapshot category and chain. */
export function generateFarmPlan(
  protocol: SnapshotProtocol,
  scenario: FarmScenario,
  noTokenAgeYears: number | null,
): FarmPlanStep[] {
  const category = protocol.category ?? 'Uncategorized';
  const chain = protocol.chains[0] ?? 'Unknown chain';
  const capital = Math.max(0, scenario.capital_usd);
  const horizon = Math.max(1, Math.ceil(scenario.horizon_weeks));
  const strategy = categoryAction(category, protocol.name, chain, capital);
  const chainGas = chain === 'Ethereum' ? 12 : chain === 'Unknown chain' ? 1.5 : 0.5;
  const bridgeCost = scenario.funding_chain === chain ? 0 : 4;
  const ageNote = noTokenAgeYears === null ? 'Listing age is unavailable in this snapshot.' : 'The snapshot shows ' + noTokenAgeYears.toFixed(2) + ' years since listing.';
  const steps: Omit<FarmPlanStep, 'step'>[] = [
    { week: 0, action: 'Create a separate wallet, preferably hardware, for the ' + protocol.name + ' position and fund it with only the planned $' + Math.round(capital) + '.', why: 'A dedicated wallet limits the funds exposed to this protocol.', cost_usd: 0, minutes: 10, gate: 'Back up the recovery phrase offline; never share it.' },
    { week: 0, action: 'Open ' + protocol.name + ' from a source you independently verify and confirm its ' + category + ' interface names ' + chain + '.', why: 'The snapshot identifies this name, category, and chain, but does not authenticate a URL.', cost_usd: 0, minutes: 10, gate: 'Do not proceed from an unsolicited message or an unverified URL.' },
    { week: 0, action: 'Prepare ' + strategy.asset + ' for the ' + protocol.name + ' route on ' + chain + '.', why: strategy.reason, cost_usd: 0, minutes: 15, gate: 'Check the accepted asset and network on the protocol own verified interface.' },
    { week: 0, action: 'Move funds from ' + scenario.funding_chain + ' to ' + chain + ' only if the chosen route requires a bridge.', why: 'The snapshot lists this destination; a bridge is optional when funds are already there.', cost_usd: bridgeCost, minutes: 15, gate: 'Verify destination chain, token contract, and withdrawal route before signing.' },
    { week: 0, action: strategy.testAction, why: 'A small transaction tests the protocol-specific route before full sizing.', cost_usd: chainGas * 2, minutes: 20, gate: 'Stop if withdrawal fails, costs are unclear, or the interface requests a seed phrase.' },
    { week: 1, action: strategy.fullAction, why: 'The ' + category + ' position is the tracked action; exposure stays inside the scenario.', cost_usd: chainGas, minutes: 20, gate: 'Recheck approvals and retain enough native asset for an exit.' },
    { week: 2, action: 'Review ' + protocol.name + ' TVL, your position, and official notices once this week.', why: ageNote + ' Weekly checks keep the position aligned with the snapshot-based thesis.', cost_usd: 0, minutes: 10, gate: 'Exit or reduce if TVL falls more than 10% in seven days or a security incident is reported.' },
    { week: Math.min(3, horizon), action: 'Set and review exit rules for ' + protocol.name + ': reduce or withdraw after a TVL fall above 10% in seven days, a security incident, or a verified token claim snapshot ending.', why: 'A written exit rule separates capital protection from an unverified future reward.', cost_usd: 0, minutes: 10, gate: 'Verify the event through the protocol official interface before acting; preserve an accessible withdrawal route.' },
    { week: Math.min(6, horizon), action: 'Log dates, amounts, fees, tax records, and transaction IDs for ' + protocol.name + '; repeat only its verified ' + category + ' action if needed.', why: 'A dated record supports a later cost and eligibility review.', cost_usd: chainGas, minutes: 15, gate: 'Do not add capital only to chase an unverified points promise.' },
    { week: horizon, action: 'At week ' + horizon + ', compare ' + protocol.name + ' realised costs and return with the T-bill opportunity cost, then withdraw if the thesis no longer pays.', why: 'The horizon review makes the planned exit explicit.', cost_usd: chainGas, minutes: 20, gate: 'Confirm withdrawal completion and revoke unused approvals where supported.' },
  ];
  return steps.map((step, index) => ({ step: index + 1, ...step }));
}
