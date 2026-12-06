// Snapshot-derived presentation data. Descriptors contain no handlers or executable browser source.
type Attributes = Record<string, string | number>;
type Node = [string, Attributes, (string | Node)[]];
const node = (tag: string, attrs: Attributes = {}, ...children: (string | Node)[]): Node => [tag, attrs, children];
const label = (tag: string, value: unknown, className = '') => node(tag, className ? { class: className } : {}, String(value));

function money(value: number): string {
  const absolute = Math.abs(value), sign = value < 0 ? '-$' : '$';
  for (const [divisor, suffix] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (absolute >= divisor) return sign + (absolute / divisor).toFixed(2) + suffix;
  }
  return sign + absolute.toFixed(0);
}
function hash(text: string): number {
  let value = 0;
  for (const character of text) value = (value * 31 + character.charCodeAt(0)) | 0;
  return Math.abs(value % 360);
}
function median(values: number[]): number {
  const sorted = values.toSorted((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

export default function boardView(board: any[]) {
  const bounds = [Math.log(Math.max(1, Math.min(...board.map(row => row.implied_range.p10)))), Math.log(Math.max(...board.map(row => row.implied_range.p90)))];
  const ageMaximum = Math.max(1, ...board.map(row => row.no_token_age_years ?? 0));
  const highestValue = Math.max(...board.map(row => row.implied_value_usd));
  const highestTVL = Math.max(...board.map(row => row.tvl_usd));
  const logLaunch = board.map(row => Math.log(Math.max(1, row.if_launch_value_usd)));
  const launchLow = Math.min(...logLaunch), launchHigh = Math.max(...logLaunch);
  const x = (odds: number) => 80 + 740 * odds;
  const y = (value: number) => 400 - 340 * (Math.log(Math.max(1, value)) - launchLow) / (launchHigh - launchLow || 1);
  const scale = (value: number, domain = bounds) => Math.max(0, Math.min(100, 100 * (Math.log(Math.max(1, value)) - domain[0]!) / (domain[1]! - domain[0]! || 1)));
  const rows: Record<string, Node[]> = {};
  const points: Record<string, { cx: number; cy: number; r: number }> = {};

  for (const row of board) {
    const initials = row.name.trim().split(/\s+/).map((word: string) => word[0]).slice(0, 2).join('');
    const avatar = node('span', {
      class: 'avatar', 'aria-hidden': 'true',
      style: `--hue:${hash(row.name)};border-color:hsl(${hash(row.category || 'Other')} 65% 65%)`,
    }, initials.length > 1 ? initials : row.name.slice(0, 2).toUpperCase());
    const [rankLow, rankHigh] = row.rank_range;
    const rankDomain = [0, Math.log(board.length)];
    const rankStrip = node('span', {
      class: 'candle', role: 'img',
      'aria-label': `Bootstrap ranks ${rankLow} to ${rankHigh}; median ${row.farm.rank_median}. Fixed odds; listing-age timing proxy.`,
    }, node('i', { style: `left:${scale(rankLow, rankDomain)}%;width:${scale(rankHigh, rankDomain) - scale(rankLow, rankDomain)}%` }),
    node('em', { style: `left:${scale(row.farm.rank_median, rankDomain)}%` }));
    const band = row.implied_range;
    const candle = node('span', {
      class: 'candle', role: 'img',
      'aria-label': `P10 ${money(band.p10)}, P25 ${money(band.p25)}, point estimate ${money(row.implied_value_usd)}, P75 ${money(band.p75)}, P90 ${money(band.p90)}. Shared logarithmic scale; fixed odds; listing-age timing proxy.`,
    }, node('i', { style: `left:${scale(band.p10)}%;width:${scale(band.p90) - scale(band.p10)}%` }),
    node('b', { style: `left:${scale(band.p25)}%;width:${scale(band.p75) - scale(band.p25)}%` }),
    node('em', { style: `left:${scale(row.implied_value_usd)}%` }));
    const odds = Math.round(row.token_odds * 100), age = row.no_token_age_years;
    const growth = row.change_7d;
    const growthText = growth == null ? '7d unavailable' : `${growth < 0 ? '↘' : '↗'} ${growth > 0 ? '+' : ''}${growth.toFixed(1)}% 7d`;
    const tvlChildren: (string | Node)[] = [money(row.tvl_usd), label('span', growthText, 'sub ' + (growth < 0 ? 'neg' : 'pos'))];
    if (Number.isFinite(row.change_1m)) tvlChildren.push(label('span', `${row.change_1m.toFixed(1)}% 1m`, 'sub'));
    rows[row.slug] = [
      node('td', { class: 'rk' }, label('b', row.rank), label('span', '#' + row.rank_range.join('–'), 'sub'), rankStrip),
      node('td', {}, node('label', {}, node('input', { type: 'checkbox', class: 'choose', 'aria-label': 'Compare ' + row.name, 'data-slug': row.slug }), avatar, label('b', row.name, 'pn')),
        node('div', { class: 'pm' }, label('span', row.tier, 'tc ' + row.tier), label('span', row.category || 'Unknown'),
          node('span', { title: row.chains.join(', ') }, (row.chains[0] || 'Chain unavailable') + (row.chains.length > 1 ? ' +' + (row.chains.length - 1) : '')))),
      node('td', { class: 'num' }, ...tvlChildren),
      node('td', { class: 'num' }, label('span', age == null ? 'Unknown' : age.toFixed(1) + ' yr'),
        ...(age == null ? [] : [node('meter', { min: 0, max: ageMaximum, value: age, style: 'display:block;width:80px;height:6px', 'aria-label': 'Listing age in years; timing proxy' }, String(age))])),
      node('td', {}, node('span', { role: 'img', 'aria-label': odds + '% token odds', style: `display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:conic-gradient(var(--a) ${odds}%,var(--b) 0)` },
        node('i', { style: 'width:16px;height:16px;border-radius:50%;background:var(--s)' })), label('span', odds + '%', 'num')),
      node('td', { class: 'num' }, money(row.if_launch_value_usd)),
      node('td', { class: 'num vl', style: `background:color-mix(in srgb,var(--a) ${Math.max(2, 12 * row.implied_value_usd / highestValue)}%,var(--s))` },
        label('b', money(row.implied_value_usd)), candle, label('span', money(band.p10) + '–' + money(band.p90), 'sub')),
    ];
    points[row.slug] = { cx: x(row.token_odds), cy: y(row.if_launch_value_usd), r: 3 + 12 * Math.sqrt(row.tvl_usd / highestTVL) };
  }
  const medianOdds = median(board.map(row => row.token_odds));
  const medianValue = median(board.map(row => row.if_launch_value_usd));
  const svg: [string, Attributes, string?][] = [
    ['title', {}, 'Token odds versus if-launch value'],
    ['desc', {}, 'Horizontal axis: snapshot token odds, percent. Vertical axis: if-launch value in dollars, logarithmic. Dashed median lines define four decision regions. Dot area represents TVL; color represents your verdict. The board table provides exact alternative values. Listing age is a timing proxy; no launch is guaranteed.'],
    ['path', { d: 'M80 60V400H820', fill: 'none', stroke: 'var(--m)' }],
    ['path', { d: `M${x(medianOdds)} 60V400M80 ${y(medianValue)}H820`, fill: 'none', stroke: 'var(--m)', 'stroke-dasharray': '5 5' }],
    ['text', { x: 450, y: 455, 'text-anchor': 'middle' }, 'Token odds (%)'],
    ['text', { x: 80, y: 24 }, 'If-launch value ($, log scale)'],
    ['text', { x: 90, y: 78 }, 'Long shots'],
    ['text', { x: 810, y: 78, 'text-anchor': 'end' }, 'Prime targets'],
    ['text', { x: 90, y: 390 }, 'Low priority'],
    ['text', { x: 810, y: 390, 'text-anchor': 'end' }, 'Small but likely'],
  ];
  for (const probability of [0, .25, .5, .75, 1]) {
    svg.push(['text', { x: x(probability), y: 425, 'text-anchor': 'middle' }, (100 * probability) + '%']);
  }
  for (let power = Math.ceil(launchLow / Math.LN10); power <= Math.floor(launchHigh / Math.LN10); power++) {
    const value = 10 ** power;
    svg.push(['text', { x: 72, y: y(value) + 5, 'text-anchor': 'end' }, money(value)]);
    svg.push(['path', { d: `M80 ${y(value)}H820`, stroke: 'var(--b)', fill: 'none', opacity: .5 }]);
  }
  return {
    headers: [['rank', 'Rank'], ['name', 'Protocol'], ['tvl', 'TVL · 7d'], ['age', 'No-token age'], ['odds', 'Token odds'], ['launch', 'If it launches'], ['value', 'Implied value · P10–P90'], ['net', 'Your farm'], ['', 'Break-even'], ['', 'Expand']],
    rows,
    quadrant: { nodes: svg, points },
  };
}
