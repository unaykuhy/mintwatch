/** Precompute immutable SVG geometry for the eight evidence charts. */
type SvgNode = [string, Record<string, string | number>, string?];
interface EvidenceCard { title: string; desc: string; height: number; nodes: SvgNode[]; rows: any[] }

export default function evidenceView(V: any, O: any, Q: any, coverage: any, predictions: any[], bootstrap: any, rows: any[]): EvidenceCard[] {
  const cards: EvidenceCard[] = [];
  let nodes: SvgNode[] = [];
  const add = (tag: string, attributes: SvgNode[1], text?: string) => nodes.push([tag, attributes, text]);
  const line = (x: number, y: number, X: number, Y: number) => add('line', { x1: x, y1: y, x2: X, y2: Y, stroke: '#8fa99b' });
  const text = (x: number, y: number, value: any) => add('text', { x, y }, String(value));
  const point = (x: number, y: number) => add('circle', { cx: x, cy: y, r: 3, fill: '#14966b' });
  const finish = (title: string, desc: string, height: number, values: any[]) => {
    cards.push({ title, desc, height, nodes, rows: values });
    nodes = [];
  };
  const bars = (values: any[], legend: string) => {
    const max = Math.max(...values.flatMap(row => row.slice(1, 3)), 1);
    values.forEach(([name, first, second, kept], index) => {
      text(0, 34 * index + 21, name);
      [first, second].forEach((value, side) => add('rect', {
        x: 180, y: 34 * index + 13 + 10 * side, width: value / max * 300, height: 7,
        fill: kept ? ['#14966b', '#43bce3'][side] : 'none', stroke: ['#14966b', '#43bce3'][side],
      }));
    });
    const height = 34 * values.length + 24;
    text(0, height - 4, legend);
    return height;
  };
  const plot = (values: number[][], low: number, high: number, maximum: number, errorLines = false, ideal = false) => {
    const x = (value: number) => 40 + (value - low) / (high - low || 1) * 470;
    const y = (value: number) => 150 - value / (maximum || 1) * 135;
    line(40, 150, 510, 150); line(40, 15, 40, 150);
    if (ideal || errorLines) line(x(low), y(low), x(high), y(high));
    if (errorLines) for (const multiple of [2, 4]) for (const sign of [-1, 1]) {
      const shift = sign * Math.log(multiple);
      line(x(low), y(low + shift), x(high), y(high + shift));
    }
    for (const [a, b, c, d] of values) {
      if (c != null) line(x(a), y(c), x(a), y(d));
      point(x(a), y(b));
    }
    return 180;
  };
  let height = bars(Q.term_ladder.map((value: any) => [value.term, value.loo, value.walk_forward, value.kept]), 'Green: LOO; blue: walk-forward. Hollow: rejected.');
  finish('E1 · The fitted size curve beats a flat multiple', 'Typical multiplicative miss, lower is better. Extra terms must improve LOO and listing-cohort walk-forward tests.', height, Q.term_ladder);
  const placebo = V.placebo;
  height = bars([['Before', placebo.looBefore, placebo.walkForwardBefore, true], ['With noise', placebo.looAfter, placebo.walkForwardAfter, placebo.selected]], 'Green: LOO; blue: walk-forward. Hollow: rejected.');
  finish('E2 · Fixed-seed noise fails the selection rule', 'The placebo must improve both held-out tests to enter the model; it does not.', height, [placebo]);
  height = plot(O.reliability.map((value: any) => [value.predicted, value.realised]), 0, 1, 1, false, true);
  finish('E3 · Token odds beat the held-out base rate', `Predicted probability →; observed token status ↑. Diagonal = perfect reliability. Isotonic Brier ${O.isotonic_brier?.toFixed(4)}; ${O.isotonic_applied ? 'applied' : 'rejected'}. Listing-age proxy.`, height, [
    ...O.reliability,
    { test: '10-fold', model: O.ten_fold_brier, base: O.ten_fold_base_rate_brier },
    { test: 'Walk-forward', model: O.walk_forward_brier, base: O.walk_forward_base_rate_brier },
    { test: 'Held-out isotonic', model: O.isotonic_brier, applied: O.isotonic_applied },
  ]);
  const bands = Object.entries(coverage).map(([band, value]: [string, any]) => ({ band, ...value }));
  height = bars(bands.map(value => [value.band, value.stated, value.realised, true]), 'Green: stated; blue: independently realised.');
  const percent = (value: number) => (value * 100).toFixed(2) + '%';
  finish('E4 · Independent coverage tracks the stated ranges', bands.map(value => `${value.band}: ${percent(value.stated)} stated / ${percent(value.realised)} realised`).join('; ') + '. Jackknife+ tested in outer five-fold; fixed odds/terms. Listing-age proxy; no future guarantee.', height, [...bands, ...predictions]);
  const coefficients = Q.coefficients, limits = coefficients.flatMap((value: any) => [value.estimate - value.se, value.estimate + value.se]);
  const low = Math.min(0, ...limits), high = Math.max(...limits), x = (value: number) => 185 + (value - low) / (high - low || 1) * 330;
  line(x(0), 0, x(0), 20 * coefficients.length);
  coefficients.forEach((value: any, index: number) => {
    const y = 20 * index + 12;
    text(0, y + 3, value.term.replace('Category: ', ''));
    line(x(value.estimate - value.se), y, x(value.estimate + value.se), y);
    point(x(value.estimate), y);
  });
  finish('E5 · Coefficients carry bootstrap uncertainty', 'Coefficient estimate ±1 bootstrap standard error. Marginal intervals ignore covariance; category terms shrink toward zero.', 20 * coefficients.length + 24, coefficients);
  const heldOut = Q.predictions, pairs = heldOut.map((value: any) => [Math.log(value.predicted), Math.log(value.actual)]), maximum = Math.max(...pairs.flat());
  height = plot(pairs, 0, maximum, maximum, true);
  finish('E6 · Held-out peer errors remain material', 'Log predicted cap →; log actual cap ↑. Diagonal = exact; parallel lines = ×2/×4 errors. Every point is a leave-one-out prediction.', height, heldOut);
  const cohorts = Q.cohorts;
  height = plot(cohorts.map((value: any) => [+value.year, value.miss]), +cohorts[0].year, +cohorts.at(-1).year, Math.max(...cohorts.map((value: any) => value.miss)));
  finish('E7 · Error changes across listing cohorts', 'Listing year →; typical miss ↑. ' + Q.limitation, height, cohorts);
  height = plot(rows.map(row => [row.rank, row.farm.rank_median, ...row.rank_range]), 0, rows.length, rows.length);
  finish('E8 · Rankings move across value-model refits', `${bootstrap.replicates} refits; mean P90–P10 spread ${bootstrap.meanSpread.toFixed(2)} places. Point rank →; refit median/range ↑. Token odds fixed; listing-age timing proxy.`, height, rows.map(({ name, rank, rank_range: [p10, p90], farm }: any) => ({ name, rank, median: farm.rank_median, p10, p90 })));
  return cards;
}
