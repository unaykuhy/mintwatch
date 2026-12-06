type PlanProtocol = {
  name: string;
  category: string | null;
  chains: string[];
};

type PlanScenario = {
  capital_usd: number;
  horizon_weeks: number;
  funding_chain: string;
};

export type FarmPlanStep = {
  step: number;
  week: number;
  action: string;
  why: string;
  cost_usd: number;
  minutes: number;
  gate: string;
};

function routeFor(category: string, name: string, chain: string, capital: number) {
  const key = category.toLowerCase();
  if (/lending|cdp/.test(key)) {
    return {
      asset: 'a stablecoin supported by the listed market',
      why: 'A supplied balance is a direct interaction with the protocol category.',
      test: `Supply and withdraw a small test amount from the lending market at ${name} on ${chain}.`,
      allocate: `If the test clears, supply up to $${capital} to the lending market at ${name} on ${chain}.`,
    };
  }
  if (/dex|liquidity|index/.test(key)) {
    return {
      asset: 'the two assets used by the selected pool',
      why: 'A pool position tests the category-specific liquidity path.',
      test: `Add and remove a small test position in the selected pool at ${name} on ${chain}.`,
      allocate: `If the test clears, add up to $${capital} to the selected pool at ${name} on ${chain}.`,
    };
  }
  if (/staking|restaked/.test(key)) {
    return {
      asset: 'the native staking asset accepted by the listed route',
      why: 'The interaction follows the protocol staking or restaking category.',
      test: `Stake a small test amount through ${name} on ${chain} and check the unstaking route.`,
      allocate: `If the test clears and the lockup is acceptable, stake up to $${capital} through ${name} on ${chain}.`,
    };
  }
  if (/yield|vault|curator|allocator/.test(key)) {
    return {
      asset: 'the stablecoin or collateral accepted by the named vault',
      why: 'A vault deposit matches the protocol yield allocation role.',
      test: `Deposit a small test amount in a ${name} vault on ${chain}, then verify the exit path.`,
      allocate: `If the test clears, deposit up to $${capital} into the ${name} vault on ${chain}.`,
    };
  }
  if (/bridge/.test(key)) {
    return {
      asset: 'a small supported stablecoin amount',
      why: 'A minimal transfer verifies the protocol bridging path.',
      test: `Transfer a small test amount through ${name} to ${chain} and verify receipt at both ends.`,
      allocate: `If the route reconciles, use up to $${capital} through ${name} to ${chain}.`,
    };
  }
  if (/derivative/.test(key)) {
    return {
      asset: 'a small stablecoin margin balance',
      why: 'A low-risk margin test follows the derivatives category without assuming directional exposure.',
      test: `Fund and withdraw a small test margin balance at ${name} on ${chain} without opening a directional position.`,
      allocate: `If the test clears, fund up to $${capital} of margin at ${name} on ${chain}; keep exposure hedged.`,
    };
  }
  if (/rwa/.test(key)) {
    return {
      asset: 'the listed stablecoin or eligible collateral',
      why: 'Eligibility and asset restrictions are specific to this real-world-asset category.',
      test: `Verify eligibility and lockups, then test the minimum allowed ${name} position on ${chain}.`,
      allocate: `If eligible and the holding terms fit, allocate up to $${capital} to the named asset at ${name} on ${chain}.`,
    };
  }
  return {
    asset: 'a small supported stablecoin amount',
    why: `This first position validates the ${category} route recorded for ${name}.`,
    test: `Open a small supported position in ${name} on ${chain} and verify the exit path.`,
    allocate: `If the test clears, use up to $${capital} for the supported ${category} position at ${name} on ${chain}.`,
  };
}

export function generateFarmPlan(protocol: PlanProtocol, scenario: PlanScenario, noTokenAgeYears: number | null): FarmPlanStep[] {
  const category = protocol.category ?? 'Uncategorized';
  const chain = protocol.chains[0] ?? 'Unknown chain';
  const name = protocol.name;
  const capital = Math.round(Math.max(0, scenario.capital_usd));
  const endWeek = Math.max(1, Math.ceil(scenario.horizon_weeks));
  const gas = chain === 'Ethereum' ? 12 : chain === 'Unknown chain' ? 1.5 : 0.5;
  const bridge = scenario.funding_chain === chain ? 0 : 4;
  const route = routeFor(category, name, chain, capital);
  const ageNote = noTokenAgeYears === null
    ? 'Listing age is unavailable in this snapshot.'
    : `The snapshot shows ${noTokenAgeYears.toFixed(2)} years since listing.`;
  const makeStep = (step: number, week: number, action: string, why: string, cost: number, minutes: number, gate: string): FarmPlanStep => ({
    step,
    week,
    action,
    why,
    cost_usd: cost,
    minutes,
    gate,
  });

  return [
    makeStep(1, 0,
      `Create a separate wallet, preferably hardware, for the ${name} position and fund it with only the planned $${capital}.`,
      'A dedicated wallet limits the funds exposed to this protocol.', 0, 10,
      'Back up the recovery phrase offline; never share it.'),
    makeStep(2, 0,
      `Open ${name} from a source you independently verify and confirm its ${category} interface names ${chain}.`,
      'The snapshot identifies this name, category, and chain, but does not authenticate a URL.', 0, 10,
      'Do not proceed from an unsolicited message or an unverified URL.'),
    makeStep(3, 0,
      `Prepare ${route.asset} for the ${name} route on ${chain}.`,
      route.why, 0, 15,
      'Check the accepted asset and network on the protocol own verified interface.'),
    makeStep(4, 0,
      `Move funds from ${scenario.funding_chain} to ${chain} only if the chosen route requires a bridge.`,
      'The snapshot lists this destination; a bridge is optional when funds are already there.', bridge, 15,
      'Verify destination chain, token contract, and withdrawal route before signing.'),
    makeStep(5, 0,
      route.test,
      'A small transaction tests the protocol-specific route before full sizing.', gas * 2, 20,
      'Stop if withdrawal fails, costs are unclear, or the interface requests a seed phrase.'),
    makeStep(6, 1,
      route.allocate,
      `The ${category} position is the tracked action; exposure stays inside the scenario.`, gas, 20,
      'Recheck approvals and retain enough native asset for an exit.'),
    makeStep(7, 2,
      `Review ${name} TVL, your position, and official notices once this week.`,
      `${ageNote} Weekly checks keep the position aligned with the snapshot-based thesis.`, 0, 10,
      'Exit or reduce if TVL falls more than 10% in seven days or a security incident is reported.'),
    makeStep(8, Math.min(3, endWeek),
      `Set and review exit rules for ${name}: reduce or withdraw after a TVL fall above 10% in seven days, a security incident, or a verified token claim snapshot ending.`,
      'A written exit rule separates capital protection from an unverified future reward.', 0, 10,
      'Verify the event through the protocol official interface before acting; preserve an accessible withdrawal route.'),
    makeStep(9, Math.min(6, endWeek),
      `Log dates, amounts, fees, tax records, and transaction IDs for ${name}; repeat only its verified ${category} action if needed.`,
      'A dated record supports a later cost and eligibility review.', gas, 15,
      'Do not add capital only to chase an unverified points promise.'),
    makeStep(10, endWeek,
      `At week ${endWeek}, compare ${name} realised costs and return with the T-bill opportunity cost, then withdraw if the thesis no longer pays.`,
      'The horizon review makes the planned exit explicit.', gas, 20,
      'Confirm withdrawal completion and revoke unused approvals where supported.'),
  ];
}
