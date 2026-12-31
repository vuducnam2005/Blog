import type { ArticleLook } from '../data/articles';

/**
 * One luminous drawing per article, each showing the idea the article explains.
 * Drawn at build time as plain SVG; colours come from the card (--a, --b, --hi).
 */

const list = (n: number) => Array.from({ length: n }, (_, i) => i);
const f = (n: number) => +n.toFixed(1);
/** Repeatable noise, so every build draws the same picture. */
const rnd = (i: number) => Math.abs((Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1);

const glow = (id: string, x: number, y: number, r: number, strength = 0.9) =>
  `<radialGradient id="${id}"><stop stop-color="var(--hi)" stop-opacity="${strength}"/><stop offset=".3" stop-color="var(--a)" stop-opacity="${strength * 0.55}"/><stop offset="1" stop-color="var(--a)" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;

/** Clean Architecture: outer layers carry the inner ones, the domain shines on top. */
const layers = () => {
  const steps = [
    { r: 196, y: 148 },
    { r: 146, y: 121 },
    { r: 98, y: 94 },
    { r: 52, y: 67 },
  ];
  const disc = ({ r, y }: (typeof steps)[number], i: number) => {
    const ry = r * 0.2;
    return `<path d="M${240 - r} ${y}v19a${r} ${f(ry)} 0 0 0 ${2 * r} 0v-19" fill="url(#lys)" stroke="var(--hi)" stroke-opacity=".28"/>
<ellipse cx="240" cy="${y}" rx="${r}" ry="${f(ry)}" fill="url(#ly${i % 2})" stroke="var(--hi)" stroke-opacity="${0.35 + i * 0.17}" stroke-width="1.6"/>`;
  };
  return `<defs><linearGradient id="ly0"><stop stop-color="var(--b)"/><stop offset="1" stop-color="var(--a)"/></linearGradient><linearGradient id="ly1"><stop stop-color="var(--c)"/><stop offset="1" stop-color="var(--a)"/></linearGradient><linearGradient id="lys"><stop stop-color="#2a1a8f"/><stop offset=".35" stop-color="var(--b)"/><stop offset="1" stop-color="#3a1583"/></linearGradient></defs>
${steps.map(disc).join('')}
${glow('lyg', 240, 46, 96)}
<circle cx="240" cy="44" r="17" fill="#fff"/>
<g class="live" fill="none" stroke="var(--hi)" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 9"><path d="M26 92C66 34 150 18 218 40"/><path d="M454 92C414 34 330 18 262 40"/></g>
<g fill="#fff"><circle cx="26" cy="92" r="5.5"/><circle cx="454" cy="92" r="5.5"/></g>`;
};

/** SHA-256 is 256 bits: a 32 by 8 grid of exactly that many cells, and the lit ones form a key. */
const bits = () => {
  const key = [
    '..####..............',
    '.######.............',
    '##....##............',
    '##....##############',
    '##....##############',
    '##....##.....##..##.',
    '.######......##..##.',
    '..####..............',
  ];
  const cell = (c: number, r: number) => `M${c * 15 + 2.5} ${r * 15 + 34}h10v10h-10z`;
  const lit: string[] = [];
  const dim: string[][] = [[], [], []];
  for (const i of list(256)) {
    const c = i % 32;
    const r = i >> 5;
    if (key[r]![c - 6] === '#') lit.push(cell(c, r));
    else dim[Math.floor(rnd(i) * 3)]!.push(cell(c, r));
  }
  const path = (d: string[], extra: string) => `<path d="${d.join('')}" stroke-linejoin="round" ${extra}/>`;
  return `${glow('btg', 178, 94, 150, 0.75)}
${dim.map((d, i) => path(d, `fill="var(--hi)" fill-opacity="${[0.07, 0.15, 0.27][i]}"`)).join('')}
${path(lit, 'fill="none" stroke="var(--a)" stroke-width="9" stroke-opacity=".38"')}
${path(lit, 'fill="#fff6dc" stroke="#fff6dc" stroke-width="2" class="beat"')}`;
};

/** A voice enters the lock as a smooth wave and leaves as blocks of cipher text. */
const voice = () => {
  const bar = (x: number, h: number) => `M${x} ${f(94 - h)}V${f(94 + h)}`;
  const spoken = list(20).map((i) => {
    const t = i / 19;
    return bar(8 + i * 10, 7 + 66 * Math.sin(Math.PI * t) ** 0.8 * (0.42 + 0.58 * Math.abs(Math.sin(i * 0.92 + 0.5))));
  });
  const cipher = list(20).map((i) => bar(282 + i * 10, 16 + Math.floor(rnd(i + 3) * 6) * 10));
  return `${glow('vog', 240, 94, 125)}
<path d="${spoken.join('')}" stroke="var(--hi)" stroke-width="5.4" stroke-linecap="round" class="beat"/>
<path d="${cipher.join('')}" stroke="var(--c)" stroke-width="6.4" stroke-dasharray="6.4 3.6"/>
<g transform="translate(0 -16)"><circle cx="240" cy="110" r="35" fill="#03121d" stroke="#fff" stroke-width="3"/>
<path d="M231 106v-8a9 9 0 0 1 18 0v8" fill="none" stroke="#fff" stroke-width="4"/><rect x="225" y="105" width="30" height="23" rx="5" fill="#fff"/><path d="M240 113v7" stroke="#03121d" stroke-width="4" stroke-linecap="round"/></g>`;
};

/** Spending so far, then the model's forecast opening like a fan. */
const forecast = () => {
  const spent = [44, 62, 50, 78, 66, 92, 80, 108, 98];
  const next = [116, 124, 136, 146, 158];
  const bars = (hs: number[], from: number, extra: string) =>
    hs.map((h, i) => `<rect x="${from + i * 34}" y="${220 - h * 0.92}" width="20" height="${h}" rx="5" ${extra}/>`).join('');
  return `<defs><linearGradient id="fcb" x2="0" y2="1"><stop stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)" stop-opacity=".25"/></linearGradient></defs>
${bars(spent, 10, 'fill="url(#fcb)" fill-opacity=".8"')}
${bars(next, 316, 'fill="var(--a)" fill-opacity=".12" stroke="var(--hi)" stroke-opacity=".55" stroke-width="1.4" stroke-dasharray="4 4"')}
<path d="M300 92C360 70 420 30 490-14V96C420 96 360 98 300 92Z" fill="var(--a)" fill-opacity=".2"/>
<path d="M300 92C360 74 420 48 490 14V68C420 82 360 94 300 92Z" fill="var(--a)" fill-opacity=".34"/>
<path d="M-6 158C40 118 62 152 104 124S168 128 204 104 262 104 300 92" fill="none" stroke="var(--a)" stroke-width="13" stroke-opacity=".32" stroke-linecap="round"/>
<path d="M-6 158C40 118 62 152 104 124S168 128 204 104 262 104 300 92" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/>
<path class="live" d="M300 92C360 80 420 62 490 38" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 9"/>
${glow('fcg', 300, 92, 58)}<circle cx="300" cy="92" r="9" fill="#fff"/>`;
};

/** A B-tree: the index walks one bright path instead of reading every row. */
const index = () => {
  const node = (x: number, y: number, w: number, on: boolean) =>
    `<rect x="${x - w / 2}" y="${y - 13}" width="${w}" height="26" rx="7" ${on ? 'fill="#fff"' : 'fill="var(--hi)" fill-opacity=".17" stroke="var(--hi)" stroke-opacity=".5" stroke-width="1.3"'}/>` +
    [1, 2].map((k) => `<path d="M${f(x - w / 2 + (w * k) / 3)} ${y - 7}v14" stroke="${on ? 'var(--a)' : 'var(--hi)'}" stroke-opacity="${on ? 1 : 0.45}" stroke-width="1.8"/>`).join('');
  const edge = (x1: number, y1: number, x2: number, y2: number) =>
    `M${x1} ${y1 + 13}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2 - 13}`;
  const mids = [80, 240, 400];
  const leaves = list(9).map((i) => 28 + i * 53);
  const faint = [...mids.map((x) => edge(240, 44, x, 108)), ...leaves.map((x, i) => edge(mids[Math.floor(i / 3)]!, 108, x, 174))];
  const hit = edge(240, 44, 400, 108) + edge(400, 108, leaves[6]!, 174);
  return `<path d="${faint.join('')}" fill="none" stroke="var(--hi)" stroke-opacity=".38" stroke-width="1.8"/>
<path d="${hit}" fill="none" stroke="var(--c)" stroke-width="12" stroke-opacity=".42" stroke-linecap="round"/>
<path d="${hit}" fill="none" stroke="#fff" stroke-width="4"/>
${glow('ixg', leaves[6]!, 174, 74)}
${node(240, 44, 84, true)}${mids.map((x, i) => node(x, 108, 72, i === 2)).join('')}${leaves.map((x, i) => node(x, 174, 44, i === 6)).join('')}`;
};

const draw: Record<ArticleLook, () => string> = { layers, bits, voice, forecast, index };

export const articleArt = (look: ArticleLook): string =>
  `<svg viewBox="0 0 480 220" preserveAspectRatio="xMidYMid slice" focusable="false">${draw[look]()}</svg>`;
