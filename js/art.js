// Small hand-drawn SVG art: icons, shop items, furniture, buildings.
import { OWNER_DEFAULT, OWNER_DRESSES } from './data.js';
import { t } from './i18n.js';
import { season, weather } from './season.js';

const svg = (vb, body, cls = '') => `<svg viewBox="${vb}" class="${cls}" aria-hidden="true">${body}</svg>`;
const O = 'rgba(60,40,30,.35)';

export const ICONS = {
  map: svg('0 0 24 24', '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="2"/>'),
  star: svg('0 0 24 24', '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  bag: svg('0 0 24 24', '<path d="M5 8h14l-1 12H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8V6a3 3 0 016 0v2" fill="none" stroke="currentColor" stroke-width="2"/>'),
  bell: svg('0 0 24 24', '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 20a2 2 0 004 0" fill="none" stroke="currentColor" stroke-width="2"/>'),
  coin: svg('0 0 24 24', '<circle cx="12" cy="12" r="9" fill="#f6c453" stroke="#c99526" stroke-width="2"/><path d="M15 9.2a3.6 3.6 0 100 5.6M7.5 11h5M7.5 13h5" fill="none" stroke="#8a6414" stroke-width="1.8" stroke-linecap="round"/>'),
  heart: svg('0 0 24 24', '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill="currentColor"/>'),
  paw: svg('0 0 24 24', '<ellipse cx="12" cy="15.5" rx="4.5" ry="3.8" fill="currentColor"/><circle cx="6.5" cy="10.5" r="2" fill="currentColor"/><circle cx="17.5" cy="10.5" r="2" fill="currentColor"/><circle cx="9.5" cy="6.8" r="2" fill="currentColor"/><circle cx="14.5" cy="6.8" r="2" fill="currentColor"/>'),
  moon: svg('0 0 24 24', '<path d="M19 15A8 8 0 019 5a8 8 0 1010 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  check: svg('0 0 24 24', '<path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  lock: svg('0 0 24 24', '<rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2"/>'),
  back: svg('0 0 24 24', '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'),
  fwd: svg('0 0 24 24', '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'),
};

// ---- painting helpers ---------------------------------------------------------
// Every drawing gets its own gradient ids, so the same picture can appear twice on a page.
let N = 0;
const f1 = (n) => +n.toFixed(1);
const uid = () => `a${(++N).toString(36)}`;
const stops = (s) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
const LG = (id, s, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
const RG = (id, s, cx = 0.5, cy = 0.5, r = 0.5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
const S = `stroke="${O}" stroke-width="1.5"`;
const SHADOW = (id) => RG(id, [[0, '#3c2814', 0.3], [1, '#3c2814', 0]]);
const shade = (id, cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
const paint = (vb, build, cls = '') => { const u = uid(); return svg(vb, build((n) => `${u}${n}`), cls); };

// ---- shop items -----------------------------------------------------------
export function itemSVG(item) {
  if (item.kind === 'furniture') return FURNITURE[item.id]();
  const kind = item.kind === 'food' ? 'food' : item.id;
  return paint('0 0 80 80', (g) => {
    switch (kind) {
      case 'food': {
        const c = item.color;
        return `<defs>${LG(g('bag'), [[0, '#ffffff', 0.35], [0.5, '#ffffff', 0], [1, '#000000', 0.12]], 1, 0)}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 74, 30, 4)}
          <path d="M16 16 Q40 11 64 16 L68 72 Q40 76 12 72 Z" fill="${c}" ${S}/>
          <path d="M16 16 Q40 11 64 16 L68 72 Q40 76 12 72 Z" fill="url(#${g('bag')})"/>
          <path d="M16 16 L20 6 Q40 2 60 6 L64 16 Q40 11 16 16 Z" fill="#fff" opacity=".75" ${S}/>
          <path d="M24 6 v8 M30 5 v8 M36 4.5 v8 M42 4.5 v8 M48 5 v8 M54 5.5 v8" stroke="${O}" stroke-width="1"/>
          <rect x="21" y="27" width="38" height="28" rx="7" fill="#fffdf7" ${S}/>
          <ellipse cx="40" cy="37" rx="9" ry="7" fill="${c}"/>
          <circle cx="33" cy="30" r="3.4" fill="${c}"/><circle cx="40" cy="27.5" r="3.4" fill="${c}"/><circle cx="47" cy="30" r="3.4" fill="${c}"/>
          <text x="40" y="52" text-anchor="middle" font-size="6.5" font-weight="800" fill="#6b4a32" font-family="sans-serif">${t('CAT FOOD')}</text>
          <text x="40" y="66" text-anchor="middle" font-size="7.5" font-weight="800" fill="#fff" font-family="sans-serif">${t(item.ingredients[0]).toUpperCase()}</text>`;
      }
      case 'bed-cushion':
        return `<defs>${RG(g('o'), [[0, '#f8c4d3'], [0.7, '#e98aa6'], [1, '#c96585']], 0.45, 0.3, 0.7)}${RG(g('i'), [[0, '#fde3ea'], [1, '#f2aabf']], 0.5, 0.35, 0.6)}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 70, 36, 5)}
          <ellipse cx="40" cy="54" rx="34" ry="17" fill="url(#${g('o')})" ${S}/>
          <ellipse cx="40" cy="49" rx="23" ry="9" fill="url(#${g('i')})"/>
          <path d="M14 52 Q40 66 66 52" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>`;
      case 'bed-basket':
        return `<defs>${LG(g('w'), [[0, '#e0a868'], [1, '#a8723c']])}${LG(g('b'), [[0, '#bfe0f5'], [1, '#86b8dc']])}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 70, 36, 5)}
          <path d="M6 38 h68 l-7 28 Q40 72 13 66 Z" fill="url(#${g('w')})" ${S}/>
          <path d="M9 46 Q40 52 71 46 M11 54 Q40 60 69 54 M13 62 Q40 67 67 62" stroke="#8a5a2c" stroke-width="1.6" fill="none" opacity=".7"/>
          <path d="M18 40 l3 26 M30 41 l1 27 M42 41 v27 M54 41 l-1 27 M64 40 l-3 25" stroke="#8a5a2c" stroke-width="1.4" opacity=".55"/>
          <ellipse cx="40" cy="38" rx="35" ry="8" fill="#c48a4e" ${S}/>
          <path d="M10 38 Q24 28 40 33 Q56 28 70 38 Q56 44 40 42 Q24 44 10 38 Z" fill="url(#${g('b')})"/>
          <path d="M24 34 l4 4 M36 33 l4 4 M48 33 l4 4" stroke="#fff" stroke-width="1.6" opacity=".7"/>`;
      case 'bed-igloo':
        return `<defs>${RG(g('d'), [[0, '#b7dccb'], [0.7, '#86b9a4'], [1, '#5f9480']], 0.4, 0.3, 0.8)}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 70, 36, 5)}
          <path d="M6 68 C6 30 22 12 40 12 C58 12 74 30 74 68 Z" fill="url(#${g('d')})" ${S}/>
          <path d="M26 68 C26 50 32 40 40 40 C48 40 54 50 54 68 Z" fill="#33554a"/>
          <path d="M28 68 C30 58 50 58 52 68 Z" fill="#e9b3c2"/>
          <path d="M14 34 Q40 26 66 34 M9 50 Q40 42 71 50" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none"/>
          <circle cx="40" cy="12" r="5" fill="#f2c14e" ${S}/>`;
      case 'toy-yarn':
        return `<defs>${RG(g('y'), [[0, '#f58a7e'], [0.7, '#e2574c'], [1, '#b83c33']], 0.4, 0.35, 0.7)}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 68, 26, 4)}
          <path d="M56 56 C64 62 70 68 76 64" stroke="#e2574c" stroke-width="2.4" fill="none" stroke-linecap="round"/>
          <circle cx="38" cy="44" r="21" fill="url(#${g('y')})" ${S}/>
          <g stroke="#a8332b" stroke-width="1.6" fill="none" opacity=".75">
            <path d="M20 36 C30 40 46 40 56 32"/><path d="M18 46 C30 52 46 52 59 44"/><path d="M24 58 C30 46 38 32 42 24"/><path d="M32 63 C40 50 48 38 54 30"/></g>
          <path d="M26 30 Q34 24 44 26" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      case 'toy-mouse':
        return `<defs>${LG(g('m'), [[0, '#c4c0bc'], [1, '#8f8a86']])}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 38, 64, 28, 4)}
          <path d="M56 58 C66 60 70 50 76 54" stroke="#8b8784" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <path d="M12 56 C12 40 26 30 42 34 C56 37 60 50 56 60 L16 60 C13 60 12 58 12 56 Z" fill="url(#${g('m')})" ${S}/>
          <circle cx="24" cy="34" r="7" fill="#e9b8b8" ${S}/><circle cx="24" cy="34" r="3.5" fill="#f5d2d2"/>
          <circle cx="18" cy="46" r="2.2" fill="#222"/><circle cx="18.6" cy="45.3" r=".7" fill="#fff"/>
          <circle cx="11" cy="52" r="2.4" fill="#e98a9a"/>
          <path d="M28 40 Q38 36 48 40" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
      case 'toy-wand':
        return `<defs>${LG(g('s'), [[0, '#b07a4a'], [1, '#6e4a2c']], 1, 0)}</defs>
          <path d="M10 74 L46 26" stroke="url(#${g('s')})" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M46 26 C44 14 52 6 62 6 C60 16 54 22 46 26 Z" fill="#5cb8b2" ${S}/>
          <path d="M46 26 C54 18 66 18 72 24 C64 28 56 29 46 26 Z" fill="#f2c14e" ${S}/>
          <path d="M46 26 C50 34 47 42 40 46 C38 38 40 32 46 26 Z" fill="#e86f8c" ${S}/>
          <path d="M47 24 L60 9 M47 25 L69 23 M46 27 L41 43" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>`;
      case 'treats':
        return `<defs>${LG(g('j'), [[0, '#fbf2e2'], [1, '#e6d3b2']], 1, 0)}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 72, 24, 4)}
          <rect x="20" y="22" width="40" height="48" rx="9" fill="url(#${g('j')})" ${S}/>
          <rect x="18" y="13" width="44" height="12" rx="4" fill="#d77a61" ${S}/>
          <rect x="26" y="34" width="28" height="18" rx="4" fill="#fff" opacity=".85"/>
          <path d="M33 43 c0 -4 5 -6 7 -2 c2 -4 7 -2 7 2 c0 4 -7 7 -7 7 c0 0 -7 -3 -7 -7 Z" fill="#d77a61"/>
          <circle cx="30" cy="61" r="4" fill="#b5793f"/><circle cx="41" cy="59" r="4" fill="#a8693a"/><circle cx="51" cy="62" r="4" fill="#b5793f"/>
          <path d="M24 26 v38" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>`;
      case 'brush':
        return `<defs>${LG(g('b'), [[0, '#9cbbe0'], [1, '#5c7aa0']])}</defs>
          <path d="M52 40 h18" stroke="#4d6a90" stroke-width="8" stroke-linecap="round"/>
          <rect x="10" y="26" width="44" height="24" rx="10" fill="url(#${g('b')})" ${S}/>
          <path d="M16 50 v9 M22 50 v9 M28 50 v9 M34 50 v9 M40 50 v9 M46 50 v9" stroke="#3a3330" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M16 31 h30" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`;
      case 'harness':
        return `<ellipse cx="30" cy="40" rx="16" ry="20" fill="none" stroke="#d9534f" stroke-width="7"/>
          <ellipse cx="30" cy="40" rx="16" ry="20" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 4"/>
          <path d="M44 34 C58 26 66 38 72 52" stroke="#3a6ea5" stroke-width="4" fill="none" stroke-linecap="round"/>
          <circle cx="44" cy="34" r="4.5" fill="#d8d8d8" ${S}/>
          <rect x="66" y="50" width="10" height="14" rx="3" fill="#3a6ea5"/>`;
      case 'bed-donut':
        return `<defs>${RG(g('o'), [[0, '#fbe9d4'], [0.75, '#e9c49e'], [1, '#c99a6e']], 0.45, 0.3, 0.7)}${RG(g('i'), [[0, '#fff8ee'], [1, '#efd9bd']], 0.5, 0.4, 0.6)}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 70, 36, 5)}
          <path d="${Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return `${i ? 'L' : 'M'}${f1(40 + Math.cos(a) * (35 + (i % 2) * 2.5))} ${f1(50 + Math.sin(a) * (19 + (i % 2) * 1.5))}`; }).join(' ')} Z" fill="url(#${g('o')})" ${S}/>
          <ellipse cx="40" cy="47" rx="22" ry="9" fill="url(#${g('i')})"/>
          <path d="M14 46 q4 -3 8 0 M58 46 q4 -3 8 0 M30 62 q4 -3 8 0 M46 62 q4 -3 8 0" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      case 'toy-ball':
        return `<defs>${RG(g('b'), [[0, '#9fd8f5'], [0.7, '#4aa3d8'], [1, '#2f73a8']], 0.4, 0.35, 0.7)}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 70, 22, 4)}
          <circle cx="40" cy="46" r="20" fill="url(#${g('b')})" ${S}/>
          <circle cx="32" cy="40" r="4" fill="#1d4f78"/><circle cx="48" cy="40" r="4" fill="#1d4f78"/><circle cx="40" cy="54" r="4" fill="#1d4f78"/>
          <circle cx="40" cy="46" r="5" fill="#f2c14e" ${S}/>
          <path d="M28 32 Q34 27 42 28" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      case 'toy-fish':
        return `<defs>${LG(g('f'), [[0, '#9ad083'], [1, '#4f9d69']])}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 66, 28, 4)}
          <path d="M12 44 C20 28 46 26 58 40 L72 30 L70 56 L58 48 C46 62 20 60 12 44 Z" fill="url(#${g('f')})" ${S}/>
          <circle cx="22" cy="41" r="3" fill="#222"/><circle cx="22.8" cy="40.2" r="1" fill="#fff"/>
          <path d="M34 34 q4 10 0 20 M42 33 q4 11 0 22" stroke="#2f6b45" stroke-width="1.6" fill="none" opacity=".6"/>
          <path d="M44 22 c2 -6 8 -8 12 -6 c-2 5 -7 8 -12 6 Z" fill="#7cc06a"/><path d="M44 22 l-3 8" stroke="#4f9d69" stroke-width="1.5"/>`;
      case 'toy-laser':
        return `<defs>${LG(g('p'), [[0, '#8a8f99'], [0.5, '#e4e7ec'], [1, '#6a707a']], 0, 1)}${RG(g('d'), [[0, '#fff'], [0.3, '#ff4d4d'], [1, '#ff4d4d', 0]])}</defs>
          <rect x="10" y="44" width="46" height="12" rx="6" fill="url(#${g('p')})" ${S} transform="rotate(-25 33 50)"/>
          <rect x="24" y="44" width="8" height="5" rx="2" fill="#d9534f" transform="rotate(-25 33 50)"/>
          <path d="M55 38 L72 30" stroke="#ff4d4d" stroke-width="1.5" opacity=".6"/>
          <circle cx="70" cy="30" r="9" fill="url(#${g('d')})"/>`;
      case 'catnip':
        return `<defs>${LG(g('b'), [[0, '#d9efc4'], [1, '#9fcf7f']], 1, 0)}${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 72, 24, 4)}
          <path d="M20 22 Q40 16 60 22 L64 70 Q40 75 16 70 Z" fill="url(#${g('b')})" ${S}/>
          <path d="M20 22 Q40 28 60 22" stroke="${O}" stroke-width="1.5" fill="none"/>
          <path d="M30 18 l4 -8 l4 8 M44 18 l4 -8 l4 8" stroke="#6b4a32" stroke-width="2" fill="none"/>
          <path d="M40 60 C26 54 26 38 40 32 C54 38 54 54 40 60 Z" fill="#4f9d69"/><path d="M40 60 V34 M40 44 l-7 -4 M40 50 l7 -4" stroke="#2f6b45" stroke-width="1.6" fill="none"/>`;
      case 'collar':
        return `<defs>${SHADOW(g('sh'))}</defs>
          ${shade(g('sh'), 40, 70, 26, 4)}
          <ellipse cx="40" cy="38" rx="26" ry="20" fill="none" stroke="#a8322f" stroke-width="10"/>
          <ellipse cx="40" cy="38" rx="26" ry="20" fill="none" stroke="#d9534f" stroke-width="7"/>
          <rect x="58" y="28" width="9" height="8" rx="2" fill="#d8d8d8" ${S}/>
          <circle cx="40" cy="62" r="8" fill="#f2c14e" stroke="#b8862a" stroke-width="1.6"/><path d="M35 64 h10" stroke="#8a6414" stroke-width="1.6"/><circle cx="37" cy="59" r="2" fill="#fff" opacity=".7"/>`;
      default:
        return '<rect x="16" y="16" width="48" height="48" rx="8" fill="#ddd"/>';
    }
  });
}

// ---- furniture ------------------------------------------------------------
export const SOFA = paint('0 0 240 130', (g) => `
  <defs>
    ${LG(g('back'), [[0, '#8fb3d6'], [1, '#62869f']])}
    ${LG(g('seat'), [[0, '#a9c8e6'], [1, '#7a9ec0']])}
    ${LG(g('base'), [[0, '#6f93b6'], [1, '#4f7193']])}
    ${LG(g('arm'), [[0, '#6585a6'], [0.45, '#86a9cb'], [1, '#5b7c9e']], 1, 0)}
    ${LG(g('wood'), [[0, '#a0714a'], [1, '#5e3e24']], 1, 0)}
    ${LG(g('pil'), [[0, '#f3c463'], [1, '#d8962f']])}
    ${SHADOW(g('sh'))}
  </defs>
  ${shade(g('sh'), 120, 126, 122, 8)}
  <path d="M28 100 h9 l-3 26 h-4 Z M203 100 h9 l-2 26 h-4 Z" fill="url(#${g('wood')})"/>
  <rect x="24" y="10" width="192" height="64" rx="20" fill="url(#${g('back')})" ${S}/>
  <rect x="30" y="16" width="88" height="54" rx="15" fill="url(#${g('back')})" ${S}/>
  <rect x="122" y="16" width="88" height="54" rx="15" fill="url(#${g('back')})" ${S}/>
  <g fill="#557796"><circle cx="58" cy="36" r="2.2"/><circle cx="90" cy="36" r="2.2"/><circle cx="150" cy="36" r="2.2"/><circle cx="182" cy="36" r="2.2"/></g>
  <path d="M58 36 l-6 10 M58 36 l6 10 M90 36 l-6 10 M90 36 l6 10 M150 36 l-6 10 M150 36 l6 10 M182 36 l-6 10 M182 36 l6 10" stroke="#557796" stroke-width="1" opacity=".5"/>
  <path d="M38 22 Q74 16 110 22 M130 22 Q166 16 202 22" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="10" y="80" width="220" height="24" rx="10" fill="url(#${g('base')})" ${S}/>
  <rect x="32" y="58" width="90" height="28" rx="10" fill="url(#${g('seat')})" ${S}/>
  <rect x="118" y="58" width="90" height="28" rx="10" fill="url(#${g('seat')})" ${S}/>
  <path d="M40 62 H114 M126 62 H200" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>
  <g transform="rotate(-14 56 46)">
    <rect x="38" y="30" width="38" height="34" rx="9" fill="url(#${g('pil')})" ${S}/>
    <path d="M44 38 l26 18 M70 38 l-26 18" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
  </g>
  <rect x="0" y="40" width="40" height="66" rx="17" fill="url(#${g('arm')})" ${S}/>
  <rect x="200" y="40" width="40" height="66" rx="17" fill="url(#${g('arm')})" ${S}/>
  <path d="M8 48 Q20 42 32 48 M208 48 Q220 42 232 48" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M196 36 C214 34 238 36 240 44 L238 96 L230 92 L224 98 L216 92 L208 98 L202 92 L196 96 Z" fill="#e98a6c" ${S}/>
  <path d="M198 50 H238 M198 64 H238 M198 78 H238" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>
  <path d="M196 36 C214 34 238 36 240 44" stroke="#c96c50" stroke-width="2" fill="none"/>`);

export const PLANT = paint('0 0 80 140', (g) => {
  const leaf = (a, len, w, dark) => `<g transform="translate(40 92) rotate(${a})">
    <path d="M0 0 C${w} ${-len * 0.25} ${w * 0.9} ${-len * 0.8} 0 ${-len} C${-w * 0.9} ${-len * 0.8} ${-w} ${-len * 0.25} 0 0 Z" fill="url(#${g(dark ? 'l2' : 'l1')})" stroke="#3f7a3c" stroke-width="1.2"/>
    <path d="M0 -2 Q${w * 0.15} ${-len * 0.5} 0 ${-len + 4}" stroke="#d9efc9" stroke-opacity=".6" stroke-width="1.2" fill="none"/></g>`;
  return `<defs>
    ${LG(g('l1'), [[0, '#9ad083'], [1, '#4f9a49']])}${LG(g('l2'), [[0, '#78b866'], [1, '#3f7f3a']])}
    ${LG(g('pot'), [[0, '#c9784a'], [0.4, '#e8a070'], [1, '#b8653a']], 1, 0)}${SHADOW(g('sh'))}
  </defs>
  ${shade(g('sh'), 40, 135, 30, 5)}
  ${leaf(-62, 46, 12, true)}${leaf(58, 50, 12, true)}${leaf(-30, 66, 14)}${leaf(26, 70, 14)}${leaf(-8, 84, 13, true)}${leaf(8, 60, 12)}${leaf(-45, 40, 10)}
  <path d="M22 94 h36 l-6 40 H28 Z" fill="url(#${g('pot')})" ${S}/>
  <rect x="18" y="88" width="44" height="10" rx="3" fill="url(#${g('pot')})" ${S}/>
  <path d="M25 110 h30" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>
  <path d="M27 118 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4" stroke="#8f4a28" stroke-opacity=".5" stroke-width="1.5" fill="none"/>`;
});

export const SHELF = paint('0 0 140 20', (g) => `
  <defs>${LG(g('w'), [[0, '#c4925f'], [1, '#8b623d']])}</defs>
  <rect x="98" y="-24" width="9" height="26" rx="1.5" fill="#d9534f" ${S}/>
  <rect x="107" y="-29" width="8" height="31" rx="1.5" fill="#3a6ea5" ${S}/>
  <rect x="115" y="-21" width="10" height="23" rx="1.5" fill="#f2c14e" ${S}/>
  <rect x="127" y="-26" width="8" height="28" rx="1.5" fill="#5cb85c" ${S} transform="rotate(10 131 2)"/>
  <path d="M100 -18 h5 M109 -22 h4 M117 -15 h6" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>
  <path d="M10 2 h16 l-2 -11 h-12 Z" fill="#e8a070" ${S}/>
  <path d="M18 -9 c-6 -2 -8 -8 -6 -11 c4 2 6 6 6 11 Z M18 -9 c4 -3 9 -3 10 0 c-3 2 -6 2 -10 0 Z M18 -9 c0 -5 2 -10 4 -12 c1 4 0 9 -4 12 Z" fill="#6fae6a" stroke="#3f7a3c" stroke-width=".8"/>
  <rect x="0" y="2" width="140" height="10" rx="2.5" fill="url(#${g('w')})" ${S}/>
  <path d="M3 4.5 H137" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>
  <path d="M18 12 v8 h3 Q21 14 30 12 Z M122 12 v8 h-3 Q119 14 110 12 Z" fill="#6b4a32"/>`);

export const VASE = paint('0 0 50 70', (g) => `
  <defs>${LG(g('v'), [[0, '#4f9a96'], [0.35, '#7cc4be'], [1, '#3a7d78']], 1, 0)}</defs>
  <path d="M22 8 C20 -4 16 -14 12 -20 M26 8 C27 -6 30 -16 34 -22 M24 8 V-14" stroke="#4d8a4a" stroke-width="2" fill="none"/>
  <path d="M12 -20 c-5 -2 -6 -10 0 -12 c2 3 3 3 4 0 c5 3 3 11 -4 12 Z" fill="#e86f8c" ${S}/>
  <path d="M34 -22 c-5 -2 -6 -10 0 -12 c2 3 3 3 4 0 c5 3 3 11 -4 12 Z" fill="#f2c14e" ${S}/>
  <path d="M24 -14 c-5 -2 -6 -10 0 -12 c2 3 3 3 4 0 c5 3 3 11 -4 12 Z" fill="#e2574c" ${S}/>
  <path d="M17 4 h16 v8 c8 6 12 16 10 30 c-2 16 -8 24 -18 24 S9 58 7 42 C5 28 9 18 17 12 Z" fill="url(#${g('v')})" ${S}/>
  <rect x="15" y="2" width="20" height="5" rx="2" fill="#3a7d78" ${S}/>
  <path d="M8 34 h34" stroke="#f6ecd8" stroke-width="3"/>
  <g fill="#f6ecd8"><circle cx="14" cy="42" r="1.8"/><circle cx="21" cy="44" r="1.8"/><circle cx="29" cy="44" r="1.8"/><circle cx="36" cy="42" r="1.8"/></g>
  <path d="M14 20 C11 28 11 40 14 50" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none" stroke-linecap="round"/>`);

export const SHARDS = svg('0 0 90 30', `<path d="M8 26l10-14 8 14zM30 28l6-18 12 16zM56 27l12-10 6 12zM78 28l4-8 6 8z" fill="#5fa9a3" stroke="${O}" stroke-width="1.5"/><path d="M33 24l3-8 5 7z" fill="#f6ecd8"/><path d="M40 26c6-4 10-3 14 0" stroke="#4d8a4a" stroke-width="2.5" fill="none"/><path d="M52 22c-3-2-3-6 0-7c2 2 3 4 0 7z" fill="#e2574c"/>`);

// The view outside follows the season and the day's weather.
const VIEW = {
  spring: { hills: ['#a8d98f', '#86c473'], tree: ['#79b86a', '#8cc47a'] },
  summer: { hills: ['#9ccf8a', '#7cbb6b'], tree: ['#5f9f50', '#6fae5c'] },
  autumn: { hills: ['#d9c46e', '#c4a24c'], tree: ['#e8873a', '#f2a541'] },
  winter: { hills: ['#f4f8fb', '#e2ecf3'], tree: null },
};
export const windowSVG = (curtain = '#e98a6c', curtainDark = '#c96c50') => { const sn = season(), wx = weather(), v = VIEW[sn]; return paint('0 0 120 110', (g) => `
  <defs>
    ${LG(g('sky'), sn === 'winter' || wx !== 'clear' ? [[0, '#a9c3d8'], [1, '#e6eef4']] : [[0, '#7cc0ec'], [1, '#d6effb']])}
    ${LG(g('fr'), [[0, '#fbf7f0'], [1, '#e2d8c8']])}
    ${LG(g('cu'), [[0, curtainDark], [0.25, curtain], [0.5, curtainDark], [0.75, curtain], [1, curtainDark]], 1, 0)}
    ${RG(g('sun'), [[0, '#fff8c8'], [0.5, '#ffe98a', 0.9], [1, '#ffe98a', 0]])}
  </defs>
  <rect x="0" y="0" width="120" height="104" rx="4" fill="url(#${g('fr')})" ${S}/>
  <rect x="8" y="8" width="104" height="88" fill="url(#${g('sky')})"/>
  ${wx === 'clear' ? `<circle cx="88" cy="28" r="16" fill="url(#${g('sun')})"/>` : '<g fill="#dfe6ec"><circle cx="76" cy="24" r="9"/><circle cx="88" cy="20" r="11"/><circle cx="100" cy="25" r="8"/><rect x="70" y="24" width="38" height="9" rx="4.5"/></g>'}
  <g fill="#fff" opacity=".9"><circle cx="28" cy="28" r="7"/><circle cx="36" cy="25" r="9"/><circle cx="45" cy="29" r="6"/><rect x="24" y="28" width="26" height="7" rx="3.5"/></g>
  <path d="M8 70 C30 58 52 60 72 66 S102 62 112 58 V96 H8 Z" fill="${v.hills[0]}"/>
  <path d="M8 82 C34 72 66 76 112 70 V96 H8 Z" fill="${v.hills[1]}"/>
  ${v.tree ? `<rect x="80" y="54" width="3" height="14" fill="#7a5233"/><circle cx="81.5" cy="50" r="9" fill="${v.tree[0]}"/><circle cx="78" cy="53" r="5" fill="${v.tree[1]}"/>${sn === 'spring' ? `<g fill="${BLOSSOM}"><circle cx="78" cy="47" r="1.6"/><circle cx="85" cy="49" r="1.6"/><circle cx="81" cy="54" r="1.6"/><circle cx="76" cy="54" r="1.4"/></g>` : ''}`
    : '<path d="M81.5 68 V48 M81.5 56 l-6 -6 M81.5 53 l6 -7 M81.5 49 l-3 -5" stroke="#7a5233" stroke-width="1.8" stroke-linecap="round"/><path d="M75.5 49.6 l1.6 1.6 M87.5 45.6 l-1.6 1.8" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>'}
  ${wx === 'snow' ? `<g fill="#fff">${[[16, 14], [30, 44], [48, 20], [62, 40], [74, 12], [96, 46], [104, 16], [40, 60], [20, 58], [88, 64], [54, 74], [102, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join('')}</g>` : ''}
  ${wx === 'rain' ? `<path d="${[[14, 12], [28, 30], [44, 14], [58, 40], [70, 18], [86, 36], [100, 14], [36, 52], [94, 56], [20, 64], [66, 68], [106, 70]].map(([x, y]) => `M${x} ${y} l-2 6`).join(' ')}" stroke="#fff" stroke-opacity=".8" stroke-width="1" stroke-linecap="round"/>` : ''}
  <path d="M26 66 l8 -7 l8 7 v8 h-16 Z" fill="#f2e2c8"/><path d="M24 67 l10 -9 l10 9" stroke="#c8553d" stroke-width="3" fill="none"/>
  <path d="M14 96 L46 8 M30 96 L56 24" stroke="#fff" stroke-opacity=".22" stroke-width="7"/>
  <rect x="57" y="8" width="6" height="88" fill="url(#${g('fr')})"/>
  <rect x="8" y="49" width="104" height="5" fill="url(#${g('fr')})"/>
  <rect x="8" y="8" width="104" height="88" fill="none" stroke="${O}" stroke-width="1.5"/>
  <rect x="-6" y="100" width="132" height="9" rx="3" fill="url(#${g('fr')})" ${S}/>
  <path d="M90 100 l2 -10 h12 l2 10 Z" fill="#e8a070" ${S}/>
  <path d="M98 90 c-4 -6 -2 -12 2 -14 c2 4 1 10 -2 14 Z M98 90 c2 -5 7 -7 10 -5 c-2 4 -6 5 -10 5 Z" fill="#6fae6a"/>
  <rect x="-24" y="-14" width="168" height="4" rx="2" fill="#6b4a32"/>
  <circle cx="-24" cy="-12" r="4" fill="#6b4a32"/><circle cx="144" cy="-12" r="4" fill="#6b4a32"/>
  <path d="M-18 -11 C-16 30 -8 72 -20 118 L8 118 C12 76 4 50 14 -11 Z" fill="url(#${g('cu')})" ${S}/>
  <path d="M138 -11 C136 30 128 72 140 118 L112 118 C108 76 116 50 106 -11 Z" fill="url(#${g('cu')})" ${S}/>
  <path d="M-12 58 Q0 64 10 56 M132 58 Q120 64 110 56" stroke="#f2c14e" stroke-width="3.5" fill="none" stroke-linecap="round"/>`); };

export const WINDOW = { toString: () => windowSVG() };

export function bowlSVG(kind, level) {
  // level 0..1
  return paint('0 0 70 34', (g) => {
    const water = kind === 'water';
    const c1 = water ? '#6aa8dc' : '#ec7d6a';
    const c2 = water ? '#3f78b0' : '#c2523f';
    return `<defs>${LG(g('b'), [[0, c2], [0.35, c1], [1, c2]], 1, 0)}${LG(g('w'), [[0, '#9fd3f5'], [1, '#5ba7df']])}${SHADOW(g('sh'))}</defs>
      ${shade(g('sh'), 35, 31, 32, 4)}
      ${level > 0 ? (water
        ? `<ellipse cx="35" cy="${f1(15 - level * 2)}" rx="25" ry="5" fill="url(#${g('w')})"/><path d="M22 ${f1(14 - level * 2)} q6 -2 12 0" stroke="#fff" stroke-width="1.5" opacity=".8" fill="none"/>`
        : `<ellipse cx="35" cy="${f1(15 - level * 2)}" rx="24" ry="5" fill="#9a6232"/>
           <g fill="#b5793f" stroke="#7c4a20" stroke-width=".6">${[[22, 12], [28, 10], [34, 11], [40, 9.5], [46, 11.5], [31, 13], [43, 13], [37, 8.5]].slice(0, Math.ceil(level * 8)).map(([x, y]) => `<circle cx="${x}" cy="${f1(y - level * 2 + 2)}" r="2.8"/>`).join('')}</g>`) : ''}
      <path d="M6 14 h58 l-6 15 Q35 33 12 29 Z" fill="url(#${g('b')})" ${S}/>
      <ellipse cx="35" cy="14" rx="29" ry="3.5" fill="none" stroke="${c2}" stroke-width="2"/>
      <path d="M12 19 Q35 24 58 19" stroke="#fff" stroke-opacity=".4" stroke-width="2" fill="none"/>
      ${water
        ? '<path d="M35 18.5 c-2.5 3 -3.5 4.5 -3.5 6 a3.5 3.5 0 0 0 7 0 c0 -1.5 -1 -3 -3.5 -6 Z" fill="#fff" opacity=".9"/>'
        : '<g fill="#fff" opacity=".9"><ellipse cx="35" cy="25" rx="3.4" ry="2.6"/><circle cx="31" cy="21.3" r="1.3"/><circle cx="35" cy="20.3" r="1.3"/><circle cx="39" cy="21.3" r="1.3"/></g>'}`;
  });
}
// ---- kitchen & bedroom ------------------------------------------------------
export const COUNTER = paint('0 0 300 170', (g) => {
  const door = (x) => `<rect x="${x}" y="28" width="88" height="128" rx="5" fill="url(#${g('d')})" ${S}/>
    <rect x="${x + 9}" y="38" width="70" height="108" rx="4" fill="none" stroke="#b07a4a" stroke-width="2"/>
    <path d="M${x + 11} 40 h66" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`;
  return `<defs>
    ${LG(g('body'), [[0, '#d39b64'], [1, '#a8723f']])}
    ${LG(g('d'), [[0, '#ecbf8c'], [1, '#d29a63']])}
    ${LG(g('top'), [[0, '#fbf9f5'], [1, '#d9d1c4']])}
    ${LG(g('in'), [[0, '#24170f'], [1, '#4a3020']])}
    ${LG(g('m'), [[0, '#e8ecef'], [0.5, '#a9b6c0'], [1, '#dfe5ea']], 1, 0)}
    ${LG(g('k'), [[0, '#f07c68'], [1, '#c2523f']], 1, 0)}
    ${SHADOW(g('sh'))}
  </defs>
  ${shade(g('sh'), 150, 168, 156, 6)}
  <path d="M150 0 V-26 Q150 -36 162 -36 H170 Q178 -36 178 -28 V-22" stroke="url(#${g('m')})" stroke-width="5" fill="none" stroke-linecap="round"/>
  <rect x="144" y="-6" width="12" height="7" rx="2" fill="#a9b6c0"/>
  <path d="M24 0 C22 -14 26 -24 40 -24 C54 -24 58 -14 56 0 Z" fill="url(#${g('k')})" ${S}/>
  <path d="M32 -24 Q40 -32 48 -24" stroke="#5a3b22" stroke-width="3" fill="none"/>
  <path d="M56 -12 l10 -6" stroke="#c2523f" stroke-width="4" stroke-linecap="round"/>
  <path d="M30 -16 Q34 -20 38 -18" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none" stroke-linecap="round"/>
  <rect x="228" y="-22" width="18" height="22" rx="3" fill="#f6ecd8" ${S}/><rect x="226" y="-26" width="22" height="6" rx="2" fill="#8b5a2b"/>
  <rect x="252" y="-16" width="14" height="16" rx="3" fill="#f6ecd8" ${S}/><rect x="250" y="-20" width="18" height="5" rx="2" fill="#8b5a2b"/>
  <rect x="0" y="14" width="300" height="156" rx="3" fill="url(#${g('body')})" ${S}/>
  ${door(10)}${door(106)}
  <rect x="84" y="80" width="5" height="26" rx="2.5" fill="url(#${g('m')})"/><rect x="117" y="80" width="5" height="26" rx="2.5" fill="url(#${g('m')})"/>
  <rect x="202" y="28" width="88" height="128" rx="3" fill="url(#${g('in')})"/>
  <path d="M202 92 h88" stroke="#7a5233" stroke-width="5"/>
  <rect x="212" y="56" width="20" height="34" rx="3" fill="#e86f5c"/><rect x="212" y="62" width="20" height="10" fill="#fff" opacity=".8"/>
  <rect x="238" y="64" width="18" height="26" rx="3" fill="#8cc084"/><rect x="238" y="70" width="18" height="8" fill="#fff" opacity=".8"/>
  <path d="M262 90 V60 Q262 52 270 52 H276 Q284 52 284 60 V90 Z" fill="#f2c14e"/><rect x="264" y="48" width="18" height="6" rx="2" fill="#c98a1a"/>
  <rect x="214" y="124" width="30" height="30" rx="3" fill="#f08a7e"/><rect x="250" y="130" width="28" height="24" rx="3" fill="#f3e2c6"/>
  <path d="M206 34 v116" stroke="#fff" stroke-opacity=".08" stroke-width="6"/>
  <path d="M290 28 L304 22 V162 L290 156 Z" fill="url(#${g('d')})" ${S}/>
  <rect x="0" y="152" width="300" height="18" rx="2" fill="#7a5233" ${S}/>
  <rect x="-4" y="0" width="308" height="16" rx="3" fill="url(#${g('top')})" ${S}/>
  <path d="M30 6 q20 4 40 0 t40 2 M180 8 q30 -4 60 2" stroke="#c9c0b2" stroke-width="1" fill="none"/>
  <path d="M0 3 H300" stroke="#fff" stroke-width="1.5"/>`;
});

export const UPPER_CABINETS = paint('0 0 300 90', (g) => `
  <defs>${LG(g('d'), [[0, '#ecbf8c'], [1, '#d29a63']])}${LG(g('gl'), [[0, '#dff0f2'], [1, '#b8d6da']])}</defs>
  <rect x="-4" y="-6" width="308" height="8" rx="2" fill="#b07a4a" ${S}/>
  <rect x="0" y="0" width="146" height="86" rx="5" fill="url(#${g('d')})" ${S}/>
  <rect x="10" y="9" width="126" height="68" rx="3" fill="url(#${g('gl')})" stroke="#b07a4a" stroke-width="2"/>
  <path d="M10 43 h126" stroke="#b07a4a" stroke-width="3"/>
  <g ${S}><ellipse cx="30" cy="38" rx="11" ry="3" fill="#fff"/><ellipse cx="30" cy="35" rx="11" ry="3" fill="#fff"/><ellipse cx="30" cy="32" rx="11" ry="3" fill="#fff"/>
    <path d="M56 40 h14 v-12 h-14 Z" fill="#e86f5c"/><path d="M80 40 h14 v-12 h-14 Z" fill="#5b9bd5"/><path d="M104 40 h14 v-12 h-14 Z" fill="#f2c14e"/>
    <circle cx="36" cy="64" r="9" fill="#fff"/><circle cx="62" cy="64" r="9" fill="#fff"/><rect x="84" y="56" width="10" height="18" rx="2" fill="#8cc084"/><rect x="100" y="60" width="10" height="14" rx="2" fill="#f08a7e"/></g>
  <path d="M16 74 L40 12 M54 74 L70 32" stroke="#fff" stroke-opacity=".35" stroke-width="5"/>
  <rect x="154" y="0" width="146" height="86" rx="5" fill="url(#${g('d')})" ${S}/>
  <rect x="164" y="9" width="126" height="68" rx="3" fill="none" stroke="#b07a4a" stroke-width="2"/>
  <path d="M166 11 h122" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
  <rect x="138" y="58" width="4" height="20" rx="2" fill="#a9b6c0"/><rect x="158" y="58" width="4" height="20" rx="2" fill="#a9b6c0"/>
  <path d="M0 86 h300" stroke="#fff3c4" stroke-width="2" opacity=".8"/>`);

export const TABLE = paint('0 0 220 130', (g) => `
  <defs>${LG(g('t'), [[0, '#c99566'], [1, '#9c6b40']])}${LG(g('l'), [[0, '#9c6b40'], [0.5, '#7a5233'], [1, '#5e3e24']], 1, 0)}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 110, 128, 112, 6)}
  <path d="M18 14 h14 l-4 116 h-6 Z M188 14 h14 l-4 116 h-6 Z" fill="url(#${g('l')})"/>
  <rect x="12" y="14" width="196" height="14" rx="2" fill="#8b5a2b"/>
  <rect x="0" y="0" width="220" height="16" rx="5" fill="url(#${g('t')})" ${S}/>
  <path d="M6 4 H214" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
  <path d="M20 9 q30 3 60 0 t60 1 t60 -1" stroke="#7a5233" stroke-opacity=".3" stroke-width="1" fill="none"/>
  <path d="M148 -1 V-17 H170 V-1 Z" fill="#fff" ${S}/><path d="M170 -13 c9 0 9 9 0 9" stroke="${O}" stroke-width="2.5" fill="none"/>
  <path d="M152 -9 h14" stroke="#5b9bd5" stroke-width="3"/>
  <path d="M154 -22 q-3 -4 0 -8 t0 -8 M162 -22 q-3 -4 0 -8 t0 -8" stroke="#fff" stroke-opacity=".8" stroke-width="1.6" fill="none"/>
  <ellipse cx="70" cy="-3" rx="30" ry="5" fill="#fff" ${S}/>
  <path d="M54 -6 C56 -16 84 -16 86 -6 Z" fill="#e9b25e" ${S}/><path d="M62 -12 l2 4 M70 -14 v5 M78 -12 l-2 4" stroke="#b5793f" stroke-width="1.5"/>
  <path d="M112 -1 l4 -16 h8 l4 16 Z" fill="#f6ecd8" ${S}/>
  <path d="M120 -17 v-10" stroke="#4d8a4a" stroke-width="1.6"/><circle cx="120" cy="-29" r="4" fill="#e86f8c"/>`);

export const FRIDGE = paint('0 0 130 300', (g) => `
  <defs>${LG(g('f'), [[0, '#a7d5c4'], [0.3, '#cdebe0'], [1, '#8ec5b1']], 1, 0)}${LG(g('h'), [[0, '#f4f6f8'], [0.5, '#a9b6c0'], [1, '#e8ecef']], 1, 0)}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 65, 298, 66, 5)}
  <rect x="2" y="2" width="126" height="290" rx="22" fill="url(#${g('f')})" ${S}/>
  <path d="M4 104 h122" stroke="#6fa894" stroke-width="2.5"/>
  <path d="M14 20 V280" stroke="#fff" stroke-opacity=".45" stroke-width="6" stroke-linecap="round"/>
  <rect x="104" y="36" width="9" height="48" rx="4.5" fill="url(#${g('h')})" ${S}/>
  <rect x="104" y="122" width="9" height="74" rx="4.5" fill="url(#${g('h')})" ${S}/>
  <rect x="10" y="292" width="20" height="8" rx="2" fill="#6b7a80"/><rect x="100" y="292" width="20" height="8" rx="2" fill="#6b7a80"/>
  <g transform="rotate(-5 50 172)">
    <rect x="26" y="140" width="50" height="62" fill="#fffdf2" ${S}/>
    <circle cx="51" cy="168" r="11" fill="#f2a65a"/><path d="M42 160 l3 -9 l5 6 M60 160 l-3 -9 l-5 6" fill="#f2a65a"/>
    <circle cx="47" cy="166" r="1.6" fill="#333"/><circle cx="55" cy="166" r="1.6" fill="#333"/>
    <path d="M32 194 q19 -8 38 0" stroke="#8cc084" stroke-width="4" fill="none"/></g>
  <circle cx="51" cy="138" r="4" fill="#e2574c"/>
  <path d="M28 30 c0 -4 6 -6 8 -2 c2 -4 8 -2 8 2 c0 5 -8 9 -8 9 s-8 -4 -8 -9 Z" fill="#e86f8c" ${S}/>
  <circle cx="64" cy="34" r="6" fill="#5b9bd5" ${S}/>
  <path d="M36 60 l3 6 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 Z" fill="#f2c14e" ${S}/>`);

export const BIGBED = paint('0 0 340 170', (g) => `
  <defs>
    ${LG(g('hb'), [[0, '#d99a96'], [1, '#b06f6c']])}
    ${LG(g('fr'), [[0, '#a87a4f'], [1, '#6e4a2c']])}
    ${LG(g('q'), [[0, '#8fb3e0'], [1, '#5f86bd']])}
    ${LG(g('p'), [[0, '#ffffff'], [1, '#e4ded4']])}
    ${SHADOW(g('sh'))}
  </defs>
  ${shade(g('sh'), 175, 168, 172, 6)}
  <path d="M0 160 V22 Q0 4 18 4 H22 Q40 4 40 22 V160 Z" fill="url(#${g('hb')})" ${S}/>
  <g fill="#9a5c59"><circle cx="20" cy="36" r="2.4"/><circle cx="20" cy="64" r="2.4"/><circle cx="20" cy="92" r="2.4"/><circle cx="20" cy="120" r="2.4"/></g>
  <path d="M8 14 Q20 8 32 14" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="24" y="152" width="14" height="18" rx="2" fill="#5e3e24"/><rect x="316" y="152" width="14" height="18" rx="2" fill="#5e3e24"/>
  <rect x="22" y="118" width="314" height="36" rx="6" fill="url(#${g('fr')})" ${S}/>
  <path d="M28 124 H330" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
  <rect x="26" y="70" width="310" height="54" rx="12" fill="#fbf8f2" ${S}/>
  <ellipse cx="80" cy="70" rx="40" ry="17" fill="url(#${g('p')})" ${S}/>
  <ellipse cx="88" cy="76" rx="36" ry="13" fill="url(#${g('p')})" ${S}/>
  <path d="M112 62 H322 Q336 62 336 76 V122 Q336 128 330 128 H112 Z" fill="url(#${g('q')})" ${S}/>
  <path d="M112 62 C116 80 112 104 116 128" stroke="#4f74a8" stroke-width="2" fill="none"/>
  <path d="M112 62 H322 Q336 62 336 76 V82 H112 Z" fill="#fbf8f2" opacity=".9"/>
  <path d="M150 82 V128 M190 82 V128 M230 82 V128 M270 82 V128 M310 82 V128 M112 104 H336" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="3 3"/>
  <g fill="#f2c14e" opacity=".9"><circle cx="170" cy="93" r="3"/><circle cx="210" cy="115" r="3"/><circle cx="250" cy="93" r="3"/><circle cx="290" cy="115" r="3"/><circle cx="130" cy="115" r="3"/></g>`);

export const BOX = paint('0 0 130 100', (g) => `
  <defs>${LG(g('f'), [[0, '#e2b47a'], [1, '#c08b52']])}${LG(g('fl'), [[0, '#cf9c62'], [1, '#e6bc86']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 65, 99, 68, 5)}
  <path d="M8 24 L22 0 L64 8 L64 24 Z" fill="url(#${g('fl')})" ${S}/>
  <path d="M66 24 L66 8 L108 0 L122 24 Z" fill="url(#${g('fl')})" ${S}/>
  <rect x="6" y="18" width="118" height="10" fill="#6e4a2c"/>
  <rect x="2" y="22" width="126" height="78" rx="3" fill="url(#${g('f')})" ${S}/>
  <rect x="56" y="22" width="18" height="30" fill="#e8d6b4" opacity=".85"/>
  <path d="M2 30 h126" stroke="#a8743e" stroke-opacity=".5" stroke-width="1.5"/>
  <rect x="50" y="62" width="30" height="8" rx="4" fill="#8b5a2b"/>
  <path d="M18 80 v-12 m-4 4 l4 -5 l4 5 M30 80 v-12 m-4 4 l4 -5 l4 5" stroke="#8b5a2b" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M96 74 c0 -6 8 -8 10 -2 c2 -6 10 -4 10 2 c0 6 -10 10 -10 10 s-10 -4 -10 -10 Z" fill="none" stroke="#8b5a2b" stroke-width="2"/>
  <path d="M6 96 V34" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>`);

export const WARDROBE = paint('0 0 180 330', (g) => {
  const shirt = (x, c, len) => `<path d="M${x} 44 l-10 6 l-6 14 l7 3 l3 -6 v${len} h24 v${-len} l3 6 l7 -3 l-6 -14 l-10 -6 q-6 5 -12 0 Z" fill="${c}" ${S}/><path d="M${x + 6} 37 v7" stroke="#bbb" stroke-width="1.5"/>`;
  return `<defs>
    ${LG(g('w'), [[0, '#b07a4a'], [1, '#7a5233']])}${LG(g('d'), [[0, '#c48e5c'], [1, '#9c6b43']])}${LG(g('in'), [[0, '#20140c'], [1, '#3d2a1c']])}${SHADOW(g('sh'))}
  </defs>
  ${shade(g('sh'), 90, 328, 92, 5)}
  <rect x="10" y="316" width="16" height="14" rx="2" fill="#5e3e24"/><rect x="154" y="316" width="16" height="14" rx="2" fill="#5e3e24"/>
  <rect x="0" y="6" width="180" height="312" rx="5" fill="url(#${g('w')})" ${S}/>
  <rect x="-6" y="0" width="192" height="12" rx="3" fill="#6e4a2c" ${S}/>
  <rect x="8" y="16" width="80" height="294" rx="4" fill="url(#${g('d')})" ${S}/>
  <rect x="18" y="28" width="60" height="120" rx="4" fill="none" stroke="#8b5a2b" stroke-width="2.5"/>
  <rect x="18" y="160" width="60" height="136" rx="4" fill="none" stroke="#8b5a2b" stroke-width="2.5"/>
  <path d="M20 30 h56 M20 162 h56" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
  <circle cx="80" cy="160" r="5" fill="#e8c56a" ${S}/>
  <rect x="94" y="16" width="78" height="294" rx="3" fill="url(#${g('in')})"/>
  <path d="M98 38 h70" stroke="#a9b6c0" stroke-width="3" stroke-linecap="round"/>
  ${shirt(108, '#e86f5c', 46)}${shirt(130, '#7fa7d9', 60)}${shirt(150, '#f2c14e', 40)}
  <rect x="94" y="250" width="78" height="6" fill="#5a3b22"/>
  <path d="M104 268 h22 v10 h-26 Z M136 270 h22 v8 h-24 Z" fill="#c8553d"/>
  <path d="M172 16 L186 10 V316 L172 310 Z" fill="url(#${g('d')})" ${S}/>`;
});

export const frameSVG = (sky = ['#f7a86b', '#fbd4a0', '#fde8c4'], sea = '#5f8fc0') => paint('0 0 120 90', (g) => `
  <defs>${LG(g('gold'), [[0, '#f3d27a'], [0.5, '#c99a3a'], [1, '#f0cc6e']], 1, 1)}${LG(g('sky'), [[0, sky[0]], [0.6, sky[1]], [1, sky[2]]])}</defs>
  <rect x="0" y="0" width="120" height="90" rx="4" fill="url(#${g('gold')})" ${S}/>
  <rect x="9" y="9" width="102" height="72" fill="url(#${g('sky')})"/>
  <circle cx="60" cy="58" r="16" fill="#fff1c8" opacity=".9"/>
  <path d="M9 62 H111 V81 H9 Z" fill="${sea}"/><path d="M20 68 h20 M60 72 h30 M30 76 h18" stroke="#cfe3f5" stroke-width="2"/>
  <path d="M74 62 c0 -10 2 -16 6 -18 l1 -6 l4 4 l4 -4 l1 6 c4 2 5 8 5 18 Z M94 60 c6 0 8 -6 5 -10" fill="#3b2f2a"/>
  <rect x="9" y="9" width="102" height="72" fill="none" stroke="#8b623d" stroke-width="2"/>`);
export const FRAME = frameSVG();

// ---- decoration (not clickable) -----------------------------------------------
export const FLOOR_LAMP = paint('0 0 60 220', (g) => `
  <defs>${RG(g('glow'), [[0, '#fff3c4', 0.9], [1, '#fff3c4', 0]])}${LG(g('sh'), [[0, '#f8e6c0'], [1, '#e2c48c']])}${SHADOW(g('s'))}</defs>
  <circle cx="30" cy="40" r="56" fill="url(#${g('glow')})"/>
  ${shade(g('s'), 30, 218, 22, 3)}
  <path d="M29 60 V212" stroke="#4a3a30" stroke-width="3"/>
  <ellipse cx="30" cy="214" rx="16" ry="4" fill="#4a3a30"/>
  <path d="M12 60 L20 18 H40 L48 60 Z" fill="url(#${g('sh')})" ${S}/>
  <path d="M14 56 H46" stroke="#c9a46a" stroke-width="2"/>`);

export const WALL_CLOCK = paint('0 0 60 60', (g) => `
  <defs>${RG(g('f'), [[0, '#ffffff'], [1, '#efe6d8']])}</defs>
  <circle cx="30" cy="30" r="28" fill="#6e4a2c"/>
  <circle cx="30" cy="30" r="23" fill="url(#${g('f')})" ${S}/>
  <g stroke="#6e4a2c" stroke-width="2" stroke-linecap="round"><path d="M30 10 v4 M30 46 v4 M10 30 h4 M46 30 h4"/></g>
  <path d="M30 30 L30 17" stroke="#3b2f2a" stroke-width="2.5" stroke-linecap="round" class="clock-m"/>
  <path d="M30 30 L39 34" stroke="#3b2f2a" stroke-width="3" stroke-linecap="round" class="clock-h"/>
  <path d="M30 34 L30 13" stroke="#e2574c" stroke-width="1.2" stroke-linecap="round" class="clock-s"/>
  <circle cx="30" cy="30" r="2.2" fill="#e2574c"/>`);

export const PENDANT = paint('0 0 90 160', (g) => `
  <defs>${RG(g('glow'), [[0, '#fff3c4', 0.85], [1, '#fff3c4', 0]])}${LG(g('sh'), [[0, '#4f9a96'], [0.4, '#7cc4be'], [1, '#3a7d78']], 1, 0)}</defs>
  <path d="M45 0 V96" stroke="#3b2f2a" stroke-width="2"/>
  <ellipse cx="45" cy="130" rx="60" ry="40" fill="url(#${g('glow')})"/>
  <path d="M20 128 C20 106 32 94 45 94 C58 94 70 106 70 128 Z" fill="url(#${g('sh')})" ${S}/>
  <ellipse cx="45" cy="128" rx="25" ry="4" fill="#fff6cf"/>`);

export const STRING_LIGHTS = paint('0 0 420 60', (g) => {
  const pts = Array.from({ length: 13 }, (_, i) => { const x = 10 + i * 33; return [x, 6 + Math.sin((i / 12) * Math.PI) * 32]; });
  const colors = ['#f2c14e', '#e86f8c', '#7cc4be', '#f08a5c', '#a98ad6'];
  return `<defs>${RG(g('b'), [[0, '#fff', 0.9], [1, '#fff', 0]])}</defs>
    <path d="M0 6 Q210 70 420 6" stroke="#4a3a30" stroke-width="1.5" fill="none"/>
    ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${f1(y + 8)}" r="9" fill="${colors[i % 5]}" opacity=".25"/><path d="M${x - 3} ${f1(y)} h6 v3 h-6 Z" fill="#4a3a30"/><ellipse cx="${x}" cy="${f1(y + 8)}" rx="3.6" ry="5" fill="${colors[i % 5]}"/><circle cx="${x - 1}" cy="${f1(y + 6)}" r="1.4" fill="url(#${g('b')})"/>`).join('')}`;
});

// ---- people & buildings ---------------------------------------------------
export const VET = paint('0 0 120 200', (g) => `
  <defs>${LG(g('coat'), [[0, '#ffffff'], [1, '#dfe6ee']], 1, 0)}${RG(g('skin'), [[0, '#f7d6b8'], [1, '#e2ad86']], 0.45, 0.4, 0.6)}${LG(g('hair'), [[0, '#7a4e33'], [1, '#4a2e1c']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 60, 197, 46, 5)}
  <path d="M40 196 V150 h40 v46" fill="#4a6fa5"/>
  <path d="M38 196 h20 v-4 h-20 Z M62 196 h20 v-4 h-20 Z" fill="#3b2f2a"/>
  <path d="M20 182 V104 C20 80 38 68 60 68 S100 80 100 104 V182 Q60 190 20 182 Z" fill="url(#${g('coat')})" ${S}/>
  <path d="M60 70 L50 96 L60 120 L70 96 Z" fill="#8ec5d6"/>
  <path d="M60 70 V184" stroke="${O}" stroke-width="1.2"/>
  <path d="M50 70 L60 98 L44 92 Z M70 70 L60 98 L76 92 Z" fill="#fff" ${S}/>
  <rect x="68" y="128" width="20" height="20" rx="3" fill="#eef4fb" ${S}/><path d="M78 132 v12 M72 138 h12" stroke="#e05a5a" stroke-width="3.5"/>
  <path d="M30 140 q-6 22 4 38 M90 140 q6 22 -4 38" stroke="${O}" stroke-width="1.2" fill="none"/>
  <path d="M46 74 C38 104 44 122 60 122 S82 104 74 74" stroke="#3f5f8f" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <circle cx="60" cy="124" r="6.5" fill="#c8d6e8" stroke="#3f5f8f" stroke-width="2.5"/>
  <rect x="50" y="56" width="20" height="16" rx="6" fill="url(#${g('skin')})"/>
  <ellipse cx="60" cy="38" rx="26" ry="27" fill="url(#${g('skin')})" ${S}/>
  <ellipse cx="34" cy="42" rx="4" ry="6" fill="#e8b48e"/><ellipse cx="86" cy="42" rx="4" ry="6" fill="#e8b48e"/>
  <path d="M33 36 C30 12 46 6 60 6 C78 6 92 14 87 38 C84 26 76 20 66 22 C56 26 44 22 40 18 C38 24 36 30 33 36 Z" fill="url(#${g('hair')})"/>
  <circle cx="50" cy="40" r="7.5" fill="none" stroke="#3b2f2a" stroke-width="2"/><circle cx="70" cy="40" r="7.5" fill="none" stroke="#3b2f2a" stroke-width="2"/><path d="M57.5 40 h5" stroke="#3b2f2a" stroke-width="2"/>
  <circle cx="50" cy="41" r="2.6" fill="#2a1d17"/><circle cx="70" cy="41" r="2.6" fill="#2a1d17"/>
  <circle cx="51" cy="40" r=".9" fill="#fff"/><circle cx="71" cy="40" r=".9" fill="#fff"/>
  <ellipse cx="44" cy="52" rx="5" ry="3" fill="#f29a9a" opacity=".45"/><ellipse cx="76" cy="52" rx="5" ry="3" fill="#f29a9a" opacity=".45"/>
  <path d="M51 53 q9 7 18 0" stroke="#8a4b3a" stroke-width="2.5" fill="none" stroke-linecap="round"/>`);

export const BUILDINGS = {
  home: paint('0 0 120 110', (g) => `
    <defs>${LG(g('roof'), [[0, '#e0705a'], [1, '#a53f2b']])}${LG(g('wall'), [[0, '#fbf0dc'], [1, '#e6d2b0']])}${LG(g('win'), [[0, '#fff3c4'], [1, '#f6d77a']])}</defs>
    <rect x="82" y="14" width="12" height="24" fill="#a0522d" ${S}/>
    <g class="smoke" fill="#fff" opacity=".8"><circle cx="88" cy="8" r="4"/><circle cx="92" cy="2" r="3"/><circle cx="86" cy="-3" r="2.5"/></g>
    <path d="M22 50 h76 v54 H22 Z" fill="url(#${g('wall')})" ${S}/>
    <path d="M6 54 L60 10 L114 54 Z" fill="url(#${g('roof')})" ${S}/>
    <path d="M24 40 h72 M34 31 h52 M45 22 h30" stroke="#8f3322" stroke-opacity=".45" stroke-width="2"/>
    <path d="M4 56 L60 10 L116 56" fill="none" stroke="#8f3322" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="60" cy="36" r="6" fill="url(#${g('win')})" stroke="#8b623d" stroke-width="2"/>
    <rect x="50" y="70" width="20" height="34" rx="9" fill="#8b5a2b" ${S}/><circle cx="65" cy="88" r="1.6" fill="#f2c14e"/>
    <rect x="28" y="62" width="16" height="16" rx="2" fill="url(#${g('win')})" stroke="#8b623d" stroke-width="2.5"/>
    <rect x="76" y="62" width="16" height="16" rx="2" fill="url(#${g('win')})" stroke="#8b623d" stroke-width="2.5"/>
    <path d="M36 62 v16 M28 70 h16 M84 62 v16 M76 70 h16" stroke="#8b623d" stroke-width="1.5"/>
    <path d="M26 80 h20 M74 80 h20" stroke="#6fae6a" stroke-width="5" stroke-linecap="round"/>
    <g fill="#e86f8c"><circle cx="30" cy="78" r="2"/><circle cx="38" cy="78" r="2"/><circle cx="82" cy="78" r="2"/><circle cx="90" cy="78" r="2"/></g>
    <path d="M2 104 h116" stroke="#f4ead6" stroke-width="3"/>
    <path d="M6 96 v10 M14 96 v10 M22 96 v10 M98 96 v10 M106 96 v10 M114 96 v10 M4 99 h20 M96 99 h20" stroke="#fffaf0" stroke-width="2.5" stroke-linecap="round"/>`),
  vet: paint('0 0 120 110', (g) => `
    <defs>${LG(g('wall'), [[0, '#f4f8fc'], [1, '#d6e2ee']])}${LG(g('roof'), [[0, '#5aa2d8'], [1, '#2f6fa3']])}${LG(g('gl'), [[0, '#d6eefb'], [1, '#9cc7e6']])}</defs>
    <rect x="12" y="28" width="96" height="76" rx="3" fill="url(#${g('wall')})" ${S}/>
    <path d="M6 30 L16 14 H104 L114 30 Z" fill="url(#${g('roof')})" ${S}/>
    <circle cx="60" cy="50" r="15" fill="#fff" stroke="#e05a5a" stroke-width="3"/>
    <path d="M60 41 v18 M51 50 h18" stroke="#e05a5a" stroke-width="6" stroke-linecap="round"/>
    <rect x="20" y="42" width="20" height="18" rx="2" fill="url(#${g('gl')})" stroke="#2f6fa3" stroke-width="2"/>
    <rect x="80" y="42" width="20" height="18" rx="2" fill="url(#${g('gl')})" stroke="#2f6fa3" stroke-width="2"/>
    <path d="M18 70 h84 l-6 8 H24 Z" fill="#5aa2d8"/>
    <path d="M24 78 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0 q4 4 8 0" stroke="#fff" stroke-width="2" fill="none"/>
    <rect x="48" y="80" width="24" height="24" rx="2" fill="url(#${g('gl')})" stroke="#2f6fa3" stroke-width="2"/><path d="M60 80 v24" stroke="#2f6fa3" stroke-width="1.5"/>
    <path d="M24 92 c0 -2 3 -3 4 -1 c1 -2 4 -1 4 1 c0 2 -4 4 -4 4 s-4 -2 -4 -4 Z M88 92 c0 -2 3 -3 4 -1 c1 -2 4 -1 4 1 c0 2 -4 4 -4 4 s-4 -2 -4 -4 Z" fill="#e86f8c"/>
    <path d="M14 30 v72" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>`),
  // Painted each time it is read, so the sign follows the current language.
  get shop() {
    return paint('0 0 120 110', (g) => `
    <defs>${LG(g('wall'), [[0, '#fffaf0'], [1, '#efe2c8']])}${LG(g('gl'), [[0, '#e3f4fb'], [1, '#a9d3ea']])}</defs>
    <rect x="12" y="34" width="96" height="70" rx="3" fill="url(#${g('wall')})" ${S}/>
    <rect x="16" y="6" width="88" height="20" rx="5" fill="#3d7a3d" ${S}/>
    <text x="60" y="21" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="sans-serif" letter-spacing="1">${t('SHOP')}</text>
    <path d="M8 26 h104 l-4 16 H12 Z" fill="#5cb85c" ${S}/>
    <path d="M20 26 l-2 16 M36 26 l-1 16 M52 26 v16 M68 26 v16 M84 26 l1 16 M100 26 l2 16" stroke="#fff" stroke-width="7"/>
    <path d="M12 42 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0" fill="#5cb85c" stroke="#3d7a3d" stroke-width="1"/>
    <rect x="20" y="56" width="40" height="34" rx="2" fill="url(#${g('gl')})" stroke="#8b623d" stroke-width="2.5"/>
    <rect x="26" y="74" width="9" height="14" rx="1.5" fill="#f2c14e"/><rect x="37" y="70" width="9" height="18" rx="1.5" fill="#e86f5c"/><rect x="48" y="76" width="8" height="12" rx="1.5" fill="#8cc084"/>
    <path d="M24 86 L40 58" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>
    <rect x="68" y="56" width="30" height="48" rx="2" fill="url(#${g('gl')})" stroke="#3d7a3d" stroke-width="2.5"/>
    <path d="M83 56 v48" stroke="#3d7a3d" stroke-width="2"/><circle cx="80" cy="82" r="1.6" fill="#3d7a3d"/><circle cx="86" cy="82" r="1.6" fill="#3d7a3d"/>
    <path d="M12 104 h96" stroke="#c9b48e" stroke-width="2"/>`);
  },
  // The places around town you can visit. The windmill is a bakery now.
  bakery: paint('0 0 120 110', (g) => `
    <defs>${LG(g('w'), [[0, '#fbf1dc'], [1, '#e8d6b4']], 1, 0)}${LG(g('sw'), [[0, '#fff8ea'], [1, '#f1dfc2']])}${LG(g('gl'), [[0, '#fff3c4'], [1, '#f6d77a']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 62, 104, 56, 4)}
    <path d="M18 104 L27 40 H51 L60 104 Z" fill="url(#${g('w')})" ${S}/>
    <path d="M22 44 Q39 20 56 44 Z" fill="#c0504d" ${S}/>
    <circle cx="39" cy="58" r="4.4" fill="url(#${g('gl')})" stroke="#8b623d" stroke-width="1.4"/>
    <path d="M53 47 H69" stroke="#5a4636" stroke-width="1.8" stroke-linecap="round"/><path d="M63 47 v3 M69 47 v3" stroke="#5a4636" stroke-width="1"/>
    <g transform="translate(66 54)" fill="none" stroke="#b5651d" stroke-width="2.6" stroke-linecap="round"><path d="M-6 4 C-11 1 -10 -6 -4 -5 C0 -4 1 1 4 4 M6 4 C11 1 10 -6 4 -5 C0 -4 -1 1 -4 4"/></g>
    <g class="bk-blades">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 20} 39 34)"><rect x="37.8" y="4" width="2.4" height="30" fill="#8b623d"/><rect x="40.2" y="5" width="9" height="23" fill="#fbf8f2" stroke="#8b623d" stroke-width="1.1"/><path d="M40.2 11 h9 M40.2 17 h9 M40.2 23 h9" stroke="#c9b48e" stroke-width=".8"/></g>`).join('')}<circle cx="39" cy="34" r="3.2" fill="#8b623d"/></g>
    <rect x="52" y="64" width="62" height="40" rx="2" fill="url(#${g('sw')})" ${S}/>
    <path d="M48 58 h70 l-3 12 H51 Z" fill="#e0705a" ${S}/>
    <path d="M59 58 l-1 12 M71 58 v12 M83 58 v12 M95 58 v12 M107 58 l1 12" stroke="#fff" stroke-width="5"/>
    <path d="M51 70 ${'q4 5 8 0 '.repeat(8)}" fill="#e0705a" stroke="#b8503c" stroke-width="1"/>
    <rect x="57" y="78" width="30" height="20" rx="2" fill="url(#${g('gl')})" stroke="#8b623d" stroke-width="2"/>
    <path d="M58 88 h28" stroke="#8b623d" stroke-width="1.2"/>
    <ellipse cx="65" cy="85" rx="5.4" ry="3.2" fill="#d9954a" stroke="#9a5f2a" stroke-width=".8"/><ellipse cx="78" cy="85" rx="5.4" ry="3.2" fill="#c98540" stroke="#9a5f2a" stroke-width=".8"/>
    <path d="M62 94 Q67 88 72 94 Q67 92 62 94 Z M75 94 Q80 88 85 94 Q80 92 75 94 Z" fill="#e0a050" stroke="#9a5f2a" stroke-width=".8"/>
    <rect x="92" y="75" width="16" height="29" rx="7" fill="#8b5a2b" ${S}/><circle cx="104" cy="90" r="1.3" fill="#f2c14e"/>
    <path d="M14 104 h102" stroke="#c9b48e" stroke-width="2"/>`),
  // The playground: a tree, the swings and a bench. Follows the season.
  get park() {
    const sn = season();
    const grass = { spring: '#a9d98c', summer: '#8fcb74', autumn: '#cdc37c', winter: '#f4f8fb' }[sn];
    return paint('0 0 120 110', (g) => `
    <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 60, 103, 56, 5)}
    <path d="M4 102 Q6 80 36 78 Q60 72 86 78 Q114 80 116 102 Z" fill="${grass}" ${S}/>
    <path d="M34 102 Q48 92 62 92 Q78 92 92 102 Z" fill="#efe2c4" stroke="#d6c39b" stroke-width="1.2"/>
    ${nest(TREE(0, sn), -2, 18, 56)}
    ${nest(MAP_ART.swings, 50, 46, 68)}
    ${nest(MAP_ART.bench, 32, 70, 34)}`);
  },
  library: paint('0 0 120 110', (g) => `
    <defs>${LG(g('st'), [[0, '#f8f3e9'], [1, '#e3d8c4']])}${LG(g('rf'), [[0, '#8aa0c8'], [1, '#5a6f99']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 60, 104, 56, 4)}
    <rect x="18" y="46" width="84" height="48" fill="url(#${g('st')})" ${S}/>
    <path d="M8 48 L60 12 L112 48 Z" fill="url(#${g('rf')})" ${S}/>
    <path d="M24 44 L60 19 L96 44 Z" fill="#eef1f8" stroke="#5a6f99" stroke-width="1"/>
    <g transform="translate(60 37)"><path d="M-12 2 Q-6 -3 0 1 Q6 -3 12 2 V-6 Q6 -11 0 -7 Q-6 -11 -12 -6 Z" fill="#fff" stroke="#5a6f99" stroke-width="1.3"/><path d="M0 -7 V1" stroke="#5a6f99" stroke-width="1"/><path d="M-9 -4 q3 -2 6 0 M3 -4 q3 -2 6 0" stroke="#9aa9c6" stroke-width=".8" fill="none"/></g>
    <rect x="12" y="46" width="96" height="7" rx="1" fill="#f1e9da" ${S}/>
    ${[22, 36, 76, 90].map((x) => `<rect x="${x}" y="53" width="8" height="41" fill="#fbf8f2" stroke="rgba(60,40,30,.3)" stroke-width="1"/><path d="M${x + 2.6} 57 v34 M${x + 5.4} 57 v34" stroke="#e0d6c2" stroke-width=".9"/><rect x="${x - 1.5}" y="53" width="11" height="3" fill="#efe6d4" stroke="rgba(60,40,30,.3)" stroke-width=".8"/>`).join('')}
    <rect x="50" y="63" width="20" height="31" rx="10" fill="#5a6f99" ${S}/><path d="M60 63 v31" stroke="#3f5078" stroke-width="1.2"/><circle cx="57" cy="80" r="1" fill="#f2c14e"/><circle cx="63" cy="80" r="1" fill="#f2c14e"/>
    <path d="M10 94 h100 v5 H10 Z M4 99 h112 v5 H4 Z" fill="#ddd2bd" ${S}/>`),
  // The allotment: three beds, a shed and a scarecrow. Follows the season.
  get allotment() {
    const sn = season();
    const ground = { spring: '#a9d98c', summer: '#8fcb74', autumn: '#cdc37c', winter: '#f4f8fb' }[sn];
    const sprout = (x, y) => (sn === 'winter' ? `<path d="M${x - 4} ${y} q4 -4 8 0 Z" fill="#fbfdff" stroke="#c9d8e4" stroke-width=".6"/>`
      : `<path d="M${x} ${y} q-4 -5 -6 -3 M${x} ${y} q4 -5 6 -3 M${x} ${y} v-5" stroke="${sn === 'autumn' ? '#8a8a3a' : '#3f7f3a'}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
    return paint('0 0 120 110', (g) => `
    <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 60, 104, 56, 4)}
    <rect x="4" y="54" width="112" height="48" rx="8" fill="${ground}" ${S}/>
    <rect x="78" y="28" width="34" height="32" fill="#7fae6f" ${S}/><path d="M74 30 L95 13 L116 30 Z" fill="#a5552f" ${S}/>
    <rect x="89" y="38" width="12" height="22" rx="1" fill="#5a8a4e" stroke="#3f6a36" stroke-width="1"/><circle cx="98.6" cy="49" r=".9" fill="#f2c14e"/>
    <rect x="80" y="35" width="7" height="7" fill="#fff3c4" stroke="#3f6a36" stroke-width="1"/>
    ${sn === 'winter' ? '<path d="M74 30 L95 13 L116 30 L110 30 Q95 20 80 30 Z" fill="#fbfdff"/>' : ''}
    <path d="M22 74 V30 M10 42 H34" stroke="#8b623d" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M14 40 h16 l-2 17 h-12 Z" fill="#4f8fd6" stroke="#2f5f9a" stroke-width="1"/><rect x="17" y="47" width="5" height="5" fill="#f2a541"/>
    <circle cx="22" cy="31" r="6" fill="#f3d9a4" stroke="#b5925a" stroke-width="1"/>
    <path d="M12 28 h20 l-3 -2 l-2 -8 h-10 l-2 8 Z" fill="#c9a24a" stroke="#8b6a2a" stroke-width="1"/>
    <path d="M19.6 31 l1 1 M24.4 31 l-1 1 M20 34.6 q2 1 4 0" stroke="#5a4636" stroke-width=".9" fill="none"/>
    <path d="M10 42 l-3 2 M10 42 l-3 -1 M34 42 l3 2 M34 42 l3 -1" stroke="#e8c26a" stroke-width="1.2"/>
    <g transform="translate(58 50)"><path d="M2 6 h11 v9 h-11 Z" fill="#4f8fd6" stroke="#2f5f9a" stroke-width="1"/><path d="M13 9 l7 -6" stroke="#4f8fd6" stroke-width="2.2" stroke-linecap="round"/><path d="M4 6 q3.5 -6 7 0" stroke="#2f5f9a" stroke-width="1.2" fill="none"/></g>
    ${[10, 44, 78].map((x) => `<rect x="${x}" y="66" width="32" height="26" rx="3" fill="#8b5e3c" stroke="#6b4428" stroke-width="1.2"/>
      ${[x + 8, x + 16, x + 24].map((px) => sprout(px, 76) + sprout(px, 87)).join('')}`).join('')}
    <g fill="#fbf8f2" stroke="rgba(60,40,30,.3)" stroke-width=".7">${Array.from({ length: 17 }, (_, i) => `<path d="M${5 + i * 6.6} 106 v-9 l1.6 -2 l1.6 2 v9 Z"/>`).join('')}</g>
    <path d="M4 100 H116" stroke="#fbf8f2" stroke-width="1.6"/>`);
  },
};
// Put one drawing inside another, at (x, y) and w wide.
const nest = (art, x, y, w) => {
  const [, vb, body] = /^<svg viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>$/.exec(String(art).trim());
  const [mx, my, vw] = vb.split(/\s+/).map(Number);
  const k = w / vw;
  return `<g transform="translate(${r1(x - mx * k)} ${r1(y - my * k)}) scale(${+k.toFixed(4)})">${body}</g>`;
};

export const LEASH_PERSON = paint('0 0 60 120', (g) => `
  <defs>${RG(g('skin'), [[0, '#f7d6b8'], [1, '#e2ad86']], 0.45, 0.4, 0.6)}${LG(g('j'), [[0, '#f08a6c'], [1, '#c95c42']])}</defs>
  <g class="legs"><path d="M24 74 L20 114 h7 L30 80 Z" fill="#3a5f8f"/><path d="M36 74 L42 114 h-7 L30 80 Z" fill="#4a6fa5"/></g>
  <path d="M18 116 h10 v-3 h-10 Z M34 116 h10 v-3 h-10 Z" fill="#3b2f2a"/>
  <rect x="16" y="32" width="28" height="46" rx="11" fill="url(#${g('j')})" ${S}/>
  <path d="M42 46 L56 64" stroke="url(#${g('j')})" stroke-width="7" stroke-linecap="round"/><circle cx="56" cy="65" r="3.5" fill="url(#${g('skin')})"/>
  <circle cx="30" cy="18" r="12" fill="url(#${g('skin')})" ${S}/>
  <path d="M18 16 C18 4 42 2 42 14 C36 10 26 10 18 16 Z" fill="#5a3d2b"/>
  <circle cx="34" cy="19" r="1.6" fill="#2a1d17"/><path d="M32 24 q3 2 6 0" stroke="#8a4b3a" stroke-width="1.5" fill="none" stroke-linecap="round"/>`);

// Trees follow the season: blossom in spring, apples in summer, gold in autumn, bare and snowy in winter.
const CANOPY = {
  spring: [[0, '#b8e29c'], [0.6, '#79b86a'], [1, '#4f8f46']],
  summer: [[0, '#9ad083'], [0.6, '#5fa35a'], [1, '#3f7f3a']],
  autumn: [[0, '#f8d36a'], [0.55, '#e8933a'], [1, '#b8572a']],
};
const BLOSSOM = '#f9c9da';
export const TREE = (kind = 0, sn = season()) => paint('0 0 60 70', (g) => {
  if (kind === 1) {
    return `<defs>${LG(g('p'), [[0, '#5fa35a'], [1, '#2f6f3a']], 1, 0)}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 32, 66, 20, 4)}<rect x="27" y="52" width="6" height="14" fill="#7a5233"/>
    <path d="M30 2 L46 28 H38 L52 46 H40 L54 60 H6 L20 46 H8 L22 28 H14 Z" fill="url(#${g('p')})" ${S}/>
    ${sn === 'winter' ? '<g fill="#fbfdff"><path d="M30 2 L37.6 14.4 Q30 12 22.4 14.4 Z"/><path d="M14 28 H46 L44.2 30.6 Q30 28.8 15.8 30.6 Z"/><path d="M8 46 H52 L50 48.6 Q30 46.8 10 48.6 Z"/><path d="M6 60 H54 L52.6 62 Q30 60.6 7.4 62 Z"/></g>' : ''}`;
  }
  if (sn === 'winter') {
    return `<defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 32, 64, 22, 5)}<ellipse cx="31" cy="64" rx="20" ry="3.4" fill="#fbfdff"/>
    <path d="M27 64 L28.5 38 h3 L33 64 Z" fill="#7a5233"/>
    <path d="M30 44 L17 30 M30 41 L44 25 M30 39 V12 M22 35 L12 32 M38 32 L49 30 M24 28 l-5 -8 M37 24 l4 -8 M30 22 l-6 -7 M30 20 l6 -6" stroke="#7a5233" stroke-width="2.4" stroke-linecap="round" fill="none"/>
    <path d="M17 29 l3 3 M44 24.6 l-3.4 3.6 M12 31.4 l4.6 1 M49 29.4 l-4.4 .8 M19 19.6 l2.4 3.8 M41 15.6 l-1.8 4 M24 14.6 l3 3.4 M36 13.6 l-3 3 M30 11.6 v4" stroke="#fbfdff" stroke-width="2" stroke-linecap="round"/>`;
  }
  const fruit = sn === 'spring'
    ? `<g fill="${BLOSSOM}" stroke="#e79ab6" stroke-width=".5">${[[19, 30], [26, 16], [37, 22], [42, 33], [31, 37], [14, 37], [33, 10], [23, 25]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3"/>`).join('')}</g>`
    : sn === 'autumn' ? '<g fill="#e8933a"><ellipse cx="18" cy="65" rx="2.4" ry="1.2"/><ellipse cx="44" cy="64" rx="2.4" ry="1.2"/><ellipse cx="38" cy="66.4" rx="2" ry="1" fill="#c9572a"/></g>'
      : '<g fill="#e2574c" stroke="#a8302a" stroke-width=".5"><circle cx="19" cy="31" r="2.1"/><circle cx="38.6" cy="21.4" r="2.1"/><circle cx="32" cy="37.6" r="2.1"/><circle cx="45" cy="31" r="1.9"/><circle cx="25" cy="19" r="1.8"/></g>';
  return `<defs>${RG(g('c'), CANOPY[sn] || CANOPY.summer, 0.4, 0.35, 0.7)}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 32, 64, 22, 5)}<path d="M26.6 64.4 C28.4 57 28.6 49 28 40 H33 C32.4 49 32.6 57 35 64.4 Z" fill="#7a5233" stroke="rgba(60,40,20,.35)" stroke-width=".8"/>
    <path d="M30.4 47 L24.6 41.4 M31 45 L36.4 40.4" stroke="#7a5233" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M14 44.6 C6 43.6 3.6 34.6 8.8 29.4 C5.8 21.4 12 13.4 20 14.2 C22.2 6 34.2 2.8 40.2 9 C47.2 8 53.4 15 50.4 22.2 C56.4 26.4 56.2 37 49 41.2 C46 46.2 38.4 47.2 33.4 45 C28.2 48.2 19.2 48.4 14 44.6 Z" fill="url(#${g('c')})" ${S}/>
    <path d="M9.6 35.6 C14.4 41.6 22.4 43.4 30 41.6 C38 43.6 46.4 41.6 51.4 34.6 C52.2 40.6 47.6 44.6 41.8 45.6 C35.8 47.4 26 47.6 18.4 45.6 C12.4 44.4 9.2 40.2 9.6 35.6 Z" fill="rgba(20,60,25,.16)"/>
    <path d="M14.4 22.6 C16 17 21.6 14.4 26.6 15.8 M33.6 10.4 C37 9.6 40.4 10.6 42.4 13" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".28"/>
    <path d="M20 30 C22.6 28 26 28 28 30 M34 32 C36.6 30.2 40 30.4 42 32.4 M26 22 C28 20.6 30.6 20.6 32.4 22" stroke="rgba(20,60,25,.2)" stroke-width="1.2" fill="none" stroke-linecap="round"/>${fruit}`;
});

// Frozen in winter, with a few leaves floating on it in autumn.
export const POND = { toString: () => { const sn = season(); return paint('0 0 160 90', (g) => sn === 'winter' ? `
  <defs>${RG(g('w'), [[0, '#f4fafd'], [0.7, '#d4e7f2'], [1, '#b7d3e4']], 0.45, 0.4, 0.6)}</defs>
  <ellipse cx="80" cy="48" rx="76" ry="38" fill="#fbfdff" stroke="#dbe6ee" stroke-width="1.5"/>
  <ellipse cx="80" cy="45" rx="70" ry="33" fill="url(#${g('w')})"/>
  <path d="M40 40 l14 6 l10 -4 M96 54 l12 -6 l14 4 M70 30 l10 4" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <path d="M34 54 q24 -14 52 -6" stroke="#fff" stroke-opacity=".7" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M8 46 v-16 M13 44 v-20 M146 50 v-14 M151 48 v-18" stroke="#b49a6a" stroke-width="2.5" stroke-linecap="round"/>
  <ellipse cx="13" cy="24" rx="2.5" ry="6" fill="#8b5a2b"/><ellipse cx="151" cy="30" rx="2.5" ry="6" fill="#8b5a2b"/>` : `
  <defs>${RG(g('w'), [[0, '#bfe6f7'], [0.7, '#7cc0e4'], [1, '#5aa4d0']], 0.45, 0.4, 0.6)}</defs>
  <ellipse cx="80" cy="48" rx="76" ry="38" fill="#d8c59a"/>
  <ellipse cx="80" cy="45" rx="70" ry="33" fill="url(#${g('w')})"/>
  <path d="M40 40 q10 -4 20 0 M90 56 q10 -4 20 0 M70 30 q8 -3 16 0" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/>
  <ellipse cx="112" cy="36" rx="9" ry="5" fill="#6fae6a"/><path d="M112 36 l9 -2" stroke="#7cc0e4" stroke-width="2"/>
  ${sn === 'autumn' ? '<g fill="#e8933a"><ellipse cx="62" cy="50" rx="3" ry="1.5" transform="rotate(20 62 50)"/><ellipse cx="96" cy="40" rx="3" ry="1.5" fill="#d8642a"/><ellipse cx="38" cy="48" rx="2.6" ry="1.3" fill="#f2c14e"/></g>' : '<circle cx="114" cy="34" r="2.5" fill="#f6b8ca"/>'}
  <ellipse cx="50" cy="58" rx="7" ry="4" fill="#6fae6a"/>
  <path d="M8 46 v-16 M13 44 v-20 M146 50 v-14 M151 48 v-18" stroke="#4d8a4a" stroke-width="2.5" stroke-linecap="round"/>
  <ellipse cx="13" cy="24" rx="2.5" ry="6" fill="#8b5a2b"/><ellipse cx="151" cy="30" rx="2.5" ry="6" fill="#8b5a2b"/>`); } };

// Little extras around the map: neighbours, a windmill, a playground and things that move.
const COTTAGE = (roof, wall) => paint('0 0 60 58', (g) => `
  <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 30, 55, 26, 3.4)}
  <rect x="40" y="8" width="6" height="13" fill="#a0522d" ${S}/>
  <g class="smoke" fill="#fff" opacity=".8"><circle cx="43" cy="4" r="2.6"/><circle cx="46" cy="-1" r="2"/><circle cx="42" cy="-5" r="1.6"/></g>
  <rect x="10" y="25" width="40" height="29" rx="2" fill="${wall}" ${S}/>
  <path d="M4 27 L30 6 L56 27 Z" fill="${roof}" ${S}/><path d="M12 22 L30 8 L48 22" stroke="#fff" stroke-opacity=".25" stroke-width="1.4" fill="none"/>
  <rect x="25.5" y="37" width="9" height="17" rx="4" fill="#8b5a2b" ${S}/><circle cx="32.4" cy="46" r=".9" fill="#f2c14e"/>
  <g fill="#fff3c4" stroke="#8b623d" stroke-width="1.2"><rect x="14" y="32" width="8" height="8" rx="1"/><rect x="38" y="32" width="8" height="8" rx="1"/></g>
  <path d="M18 32 v8 M14 36 h8 M42 32 v8 M38 36 h8" stroke="#8b623d" stroke-width=".9"/>
  <rect x="13" y="40.4" width="10" height="2.6" rx="1" fill="#6fae6a"/><rect x="37" y="40.4" width="10" height="2.6" rx="1" fill="#6fae6a"/>
  <g fill="#f28bb6"><circle cx="15.5" cy="40.4" r="1.1"/><circle cx="19.5" cy="40" r="1.1"/><circle cx="40" cy="40.4" r="1.1"/><circle cx="44" cy="40" r="1.1"/></g>`);
export const MAP_ART = {
  cottageBlue: COTTAGE('#5b8fc9', '#fdf3e1'),
  cottageGreen: COTTAGE('#6a9f5a', '#fbe7d6'),
  windmill: paint('0 0 60 80', (g) => `
    <defs>${LG(g('w'), [[0, '#fbf1dc'], [1, '#e8d6b4']], 1, 0)}${SHADOW(g('sh'))}</defs>${shade(g('sh'), 30, 77, 18, 3)}
    <path d="M19.5 77 L24 34 H36 L40.5 77 Z" fill="url(#${g('w')})" ${S}/>
    <path d="M21.5 37 Q30 24 38.5 37 Z" fill="#c0504d" ${S}/>
    <rect x="26.5" y="63" width="7" height="14" rx="3.5" fill="#8b5a2b" ${S}/><circle cx="30" cy="50" r="3" fill="#fff3c4" stroke="#8b623d" stroke-width="1.2"/>
    <g class="mill-blades">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 30 32)"><rect x="29" y="7" width="2" height="25" fill="#8b623d"/><rect x="31" y="8" width="7" height="19" fill="#fbf8f2" stroke="#8b623d" stroke-width="1"/><path d="M31 13 h7 M31 18 h7 M31 23 h7" stroke="#d8c59a" stroke-width=".8"/></g>`).join('')}
    <circle cx="30" cy="32" r="2.6" fill="#8b623d"/></g>`),
  swings: paint('0 0 72 58', (g) => `
    <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 36, 55, 30, 3)}
    <rect x="20" y="49" width="32" height="7" rx="3.5" fill="#ecd394" stroke="#c9a65a" stroke-width="1"/>
    <g class="swing"><path d="M23 10 V42 M31 10 V42" stroke="#8b623d" stroke-width="1.2"/><rect x="21" y="41" width="12" height="3.4" rx="1.4" fill="#4f8fd6" stroke="#2f5f9a" stroke-width=".8"/></g>
    <g class="swing s2"><path d="M41 10 V42 M49 10 V42" stroke="#8b623d" stroke-width="1.2"/><rect x="39" y="41" width="12" height="3.4" rx="1.4" fill="#f2a541" stroke="#b8752a" stroke-width=".8"/></g>
    <path d="M7 55 L13 10 L19 55 M53 55 L59 10 L65 55" stroke="#c0504d" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M11 10 H61" stroke="#a5242a" stroke-width="3.6" stroke-linecap="round"/>`),
  bench: paint('0 0 66 54', (g) => `
    <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 28, 51, 24, 2.6)}
    <path d="M54 51 V12" stroke="#3b3b3b" stroke-width="2.6"/><path d="M49 12 h10 l-1.6 -7 h-6.8 Z" fill="#3b3b3b"/><rect x="51.4" y="5.6" width="5.2" height="5.6" fill="#fff3c4"/><circle cx="54" cy="8.4" r="8" fill="#fff3c4" opacity=".25"/>
    <path d="M10 39 v11 M40 39 v11" stroke="#3b3b3b" stroke-width="2.4"/>
    <g fill="#b07a4a" stroke="#7a5233" stroke-width="1"><rect x="5" y="23" width="40" height="3.6" rx="1"/><rect x="5" y="28.6" width="40" height="3.6" rx="1"/><rect x="4" y="35" width="42" height="4.2" rx="1"/></g>
    <path d="M7 26.6 v8.4 M43 26.6 v8.4" stroke="#3b3b3b" stroke-width="2"/>`),
  get garden() { const sn = season(); return paint('0 0 76 48', (g) => `
    <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 38, 45, 36, 3)}
    <rect x="4" y="10" width="68" height="30" rx="6" fill="#9b6b45" ${S}/>
    <path d="M9 19 H67 M9 27 H67 M9 35 H67" stroke="#7a5233" stroke-width="1.4" stroke-linecap="round"/>
    ${sn === 'winter' ? '<path d="M3 16 Q10 6 20 12 Q30 4 40 11 Q52 4 60 11 Q70 6 73 16 L72 30 H4 Z" fill="#fbfdff" stroke="#dbe6ee" stroke-width="1"/><g fill="#e0453a"><circle cx="24" cy="12.6" r="1.6"/><circle cx="52" cy="10.4" r="1.6"/></g>'
      : sn === 'spring' ? [12, 20, 28, 36, 44, 52, 60, 68].map((x, i) => `<path d="M${x} ${20 + (i % 3) * 7} q-3 -4 -5 -2 M${x} ${20 + (i % 3) * 7} q3 -4 5 -2 M${x} ${20 + (i % 3) * 7} v-3" stroke="#5fa35a" stroke-width="1.5" fill="none" stroke-linecap="round"/>`).join('')
        : sn === 'autumn' ? [14, 30, 46, 62].map((x, i) => `<ellipse cx="${x}" cy="${24 + (i % 2) * 6}" rx="6" ry="4.6" fill="#ec8a2e" stroke="#b5591a" stroke-width=".9"/><path d="M${x} ${20 + (i % 2) * 6} v-2.6" stroke="#4d8a4a" stroke-width="1.4"/><path d="M${x - 2.6} ${23 + (i % 2) * 6} q2.6 4 5.2 0" stroke="#b5591a" stroke-width=".7" fill="none"/>`).join('')
          : `
    ${[12, 21, 30, 39, 48, 57, 66].map((x) => `<path d="M${x} 18 l-2.4 -5 M${x} 18 v-6 M${x} 18 l2.4 -5" stroke="#4d8a4a" stroke-width="1.4" stroke-linecap="round"/><path d="M${x - 1.4} 18.4 h2.8 l-1.4 2 Z" fill="#f2a541"/>`).join('')}
    ${[14, 26, 38, 50, 62].map((x) => `<circle cx="${x}" cy="25.6" r="3.6" fill="#8bc47a" stroke="#4d8a4a" stroke-width=".9"/><circle cx="${x}" cy="25.6" r="1.6" fill="#c3e6a8"/>`).join('')}
    ${[18, 30, 42, 54].map((x) => `<circle cx="${x}" cy="33.6" r="2.6" fill="#e0453a" stroke="#a5242a" stroke-width=".7"/><path d="M${x} 31 l-1 -2.4 M${x} 31 l1.2 -2.4" stroke="#4d8a4a" stroke-width="1"/>`).join('')}`}
    <path d="M2 41 H74 M2 45.4 H74" stroke="#fbf8f2" stroke-width="1.6"/>
    <g fill="#fbf8f2" stroke="rgba(60,40,30,.3)" stroke-width=".7">${Array.from({ length: 12 }, (_, i) => `<path d="M${3 + i * 6.2} 48 v-9 l1.5 -2 l1.5 2 v9 Z"/>`).join('')}</g>`); },
  snowman: paint('0 0 40 50', (g) => `
    <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 20, 47, 16, 2.6)}
    <circle cx="20" cy="36" r="11" fill="#fbfdff" stroke="#c9d8e4" stroke-width="1.2"/>
    <circle cx="20" cy="18" r="8" fill="#fbfdff" stroke="#c9d8e4" stroke-width="1.2"/>
    <path d="M12 28 l-9 -6 M28 28 l9 -7" stroke="#7a4f26" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M13 23.4 Q20 27 27 23.4 l-1 3 Q20 29 14 26.4 Z" fill="#e0453a"/><path d="M24 25 l3 8 l3 -1 l-3 -7" fill="#c0392b"/>
    <path d="M12 11.6 h16 v-2 h-3 v-8 h-10 v8 h-3 Z" fill="#3a3550"/>
    <circle cx="17" cy="16.6" r="1.1" fill="#33302b"/><circle cx="23" cy="16.6" r="1.1" fill="#33302b"/>
    <path d="M20 18.4 l6 1.6 l-6 1 Z" fill="#f08a3c"/>
    <g fill="#33302b"><circle cx="20" cy="32" r="1.1"/><circle cx="20" cy="37" r="1.1"/><circle cx="20" cy="42" r="1.1"/></g>`),
  balloon: paint('0 0 40 58', (g) => `
    <path d="M20 2 C8 2 3 12 5 21 C7 29 14 33 16 38 H24 C26 33 33 29 35 21 C37 12 32 2 20 2 Z" fill="#e0453a" ${S}/>
    <path d="M20 2 C13 5 12 28 17 38 H23 C28 28 27 5 20 2 Z" fill="#f6d55c"/>
    <path d="M20 2 C10 4 7 16 9 24 C10 29 14 33 16 38 M20 2 C30 4 33 16 31 24 C30 29 26 33 24 38" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" fill="none"/>
    <path d="M16.5 38 L17 45 M23.5 38 L23 45" stroke="#8b623d" stroke-width="1"/>
    <circle cx="20" cy="43" r="2.3" fill="#f2c9a4"/><path d="M17.7 42.4 q2.3 -3 4.6 0" fill="#6b4226"/>
    <rect x="15" y="44.6" width="10" height="7.4" rx="1.5" fill="#b07a4a" stroke="#7a5233" stroke-width="1"/><path d="M15.4 48 h9.2" stroke="#7a5233" stroke-width=".8"/>`),
  car: paint('0 0 40 26', () => `
    <ellipse cx="20" cy="23.6" rx="17" ry="2" fill="rgba(40,30,20,.18)"/>
    <path d="M3 19 V13 Q3 11 5 11 H10 L15 5 H27 Q29 5 30.5 7 L34 11 H36 Q38 11 38 13 V19 Z" fill="#4f8fd6" ${S}/>
    <path d="M16 7 H21 V11 H12.4 Z M22.6 7 H27 L30.4 11 H22.6 Z" fill="#cfeaf7"/>
    <circle cx="18.5" cy="9.6" r="1.6" fill="#f2c9a4"/>
    <path d="M3 15 H38" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>
    <rect x="35.6" y="12.4" width="2.4" height="2" rx=".8" fill="#ffe27a"/><rect x="3" y="12.4" width="1.8" height="2" rx=".6" fill="#e0453a"/>
    <g fill="#2b2b38"><circle cx="11" cy="19.4" r="3.6"/><circle cx="31" cy="19.4" r="3.6"/></g><g fill="#c0c6cc"><circle cx="11" cy="19.4" r="1.4"/><circle cx="31" cy="19.4" r="1.4"/></g>`),
  cat: paint('0 0 36 40', (g) => `
    <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 18, 38, 12, 2.4)}
    <path class="map-tail" d="M24.5 35 C33 35 35 27 30.5 21" stroke="#e8954a" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    <path d="M9 37 C8 26 12 20 18 20 C24 20 28 26 27 37 Z" fill="#e8954a" ${S}/>
    <path d="M12 27 q2 1 3 3 M24 27 q-2 1 -3 3" stroke="#c46f2a" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    <g fill="#fbf3e6"><ellipse cx="14.5" cy="36.4" rx="2.6" ry="1.6"/><ellipse cx="21.5" cy="36.4" rx="2.6" ry="1.6"/><ellipse cx="18" cy="27" rx="3.6" ry="5"/></g>
    <path d="M10.6 12 L11.4 3 L17 8.6 Z M25.4 12 L24.6 3 L19 8.6 Z" fill="#e8954a" ${S}/><path d="M12.2 9.4 L12.6 5.6 L15 8 Z M23.8 9.4 L23.4 5.6 L21 8 Z" fill="#f6b6c4"/>
    <circle cx="18" cy="14.4" r="8.2" fill="#e8954a" ${S}/>
    <path d="M15 7.4 l.6 3 M18 6.6 v3 M21 7.4 l-.6 3" stroke="#c46f2a" stroke-width="1.1" stroke-linecap="round"/>
    <g class="map-cat-eyes" fill="#2a1d17"><ellipse cx="14.8" cy="14" rx="1.2" ry="1.5"/><ellipse cx="21.2" cy="14" rx="1.2" ry="1.5"/></g>
    <path d="M17 17 h2 l-1 1.2 Z" fill="#f08a9a"/><path d="M18 18.2 q-1.2 1.4 -2.4 .4 M18 18.2 q1.2 1.4 2.4 .4" stroke="#7a4a2a" stroke-width=".7" fill="none"/>
    <path d="M12.6 17 l-4.4 -.6 M12.6 18.4 l-4.2 .8 M23.4 17 l4.4 -.6 M23.4 18.4 l4.2 .8" stroke="#fff" stroke-width=".6" opacity=".8"/>`),
  butterfly: (c) => svg('0 0 20 16', `<g class="bf-wings" fill="${c}" stroke="rgba(60,40,30,.35)" stroke-width=".6"><ellipse cx="5.6" cy="6" rx="4.8" ry="4.2"/><ellipse cx="14.4" cy="6" rx="4.8" ry="4.2"/><ellipse cx="7" cy="11.4" rx="3.2" ry="2.8"/><ellipse cx="13" cy="11.4" rx="3.2" ry="2.8"/></g><g fill="#fff" opacity=".7"><circle cx="5" cy="5.4" r="1.2"/><circle cx="15" cy="5.4" r="1.2"/></g><rect x="9.2" y="3" width="1.6" height="11" rx=".8" fill="#3b2f2a"/><path d="M9.6 3.4 l-1.6 -2.6 M10.4 3.4 l1.6 -2.6" stroke="#3b2f2a" stroke-width=".6"/>`),
  birds: svg('0 0 50 22', `<g fill="none" stroke="#4a4a52" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${[[6, 10], [22, 4], [38, 13]].map(([x, y]) => `<path class="bird-wing" d="M${x} ${y} q3 -3.4 6 0 q3 -3.4 6 0"/>`).join('')}</g>`),
};

// Painted when turned into text, so the words follow the current language.
export const VET_POSTER = { toString: () => paint('0 0 90 120', (g) => `
  <defs>${LG(g('bg'), [[0, '#fff8ea'], [1, '#f6e6c8']])}</defs>
  <rect x="2" y="2" width="86" height="116" rx="3" fill="url(#${g('bg')})" ${S}/>
  <circle cx="45" cy="6" r="3" fill="#e2574c"/>
  <path d="M45 72 C20 56 18 34 32 28 C40 25 45 32 45 36 C45 32 50 25 58 28 C72 34 70 56 45 72 Z" fill="#f08a9a" ${S}/>
  <g fill="#fff"><ellipse cx="45" cy="52" rx="7" ry="5.5"/><circle cx="37" cy="44" r="2.8"/><circle cx="42" cy="40" r="2.8"/><circle cx="48" cy="40" r="2.8"/><circle cx="53" cy="44" r="2.8"/></g>
  <text x="45" y="90" text-anchor="middle" font-size="9" font-weight="800" fill="#6b4a32" font-family="sans-serif">${t('HEALTHY CATS')}</text>
  <text x="45" y="102" text-anchor="middle" font-size="9" font-weight="800" fill="#6b4a32" font-family="sans-serif">${t('ARE HAPPY CATS')}</text>`) };

export const VET_CABINET = paint('0 0 110 150', (g) => `
  <defs>${LG(g('c'), [[0, '#ffffff'], [1, '#d9e4ee']], 1, 0)}${LG(g('gl'), [[0, '#eaf6fb'], [1, '#c4e0ee']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 55, 148, 56, 4)}
  <rect x="2" y="2" width="106" height="144" rx="5" fill="url(#${g('c')})" ${S}/>
  <rect x="10" y="10" width="90" height="70" rx="3" fill="url(#${g('gl')})" stroke="#9fb4c8" stroke-width="2"/>
  <path d="M10 45 h90" stroke="#9fb4c8" stroke-width="2.5"/>
  <rect x="18" y="24" width="12" height="20" rx="2" fill="#f08a7e"/><rect x="34" y="28" width="10" height="16" rx="2" fill="#8cc084"/><rect x="48" y="20" width="14" height="24" rx="3" fill="#f2c14e"/><rect x="68" y="26" width="10" height="18" rx="2" fill="#7fa7d9"/>
  <rect x="20" y="58" width="22" height="20" rx="2" fill="#fff" ${S}/><path d="M31 61 v14 M24 68 h14" stroke="#e05a5a" stroke-width="3"/><rect x="50" y="62" width="12" height="16" rx="2" fill="#c9a5e0"/><rect x="66" y="56" width="12" height="22" rx="2" fill="#f08a7e"/>
  <path d="M14 76 L40 14" stroke="#fff" stroke-opacity=".55" stroke-width="5"/>
  <rect x="10" y="88" width="42" height="50" rx="3" fill="none" stroke="#9fb4c8" stroke-width="2"/><rect x="58" y="88" width="42" height="50" rx="3" fill="none" stroke="#9fb4c8" stroke-width="2"/>
  <rect x="44" y="106" width="4" height="14" rx="2" fill="#9fb4c8"/><rect x="62" y="106" width="4" height="14" rx="2" fill="#9fb4c8"/>`);


// ---- furniture from the shop (placed in the house) -----------------------------
export const FURNITURE = {
  'furn-post': () => paint('0 0 80 180', (g) => `
    <defs>${LG(g('rope'), [[0, '#c9a46a'], [0.5, '#ecd3a0'], [1, '#b08a52']], 1, 0)}${LG(g('c'), [[0, '#a0c4e0'], [1, '#6f97bd']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 40, 176, 38, 5)}
    <rect x="4" y="160" width="72" height="16" rx="5" fill="url(#${g('c')})" ${S}/>
    <rect x="29" y="30" width="22" height="132" fill="url(#${g('rope')})" ${S}/>
    <path d="${Array.from({ length: 22 }, (_, i) => `M29 ${36 + i * 6} L51 ${32 + i * 6}`).join(' ')}" stroke="#9a7440" stroke-width="1.2" opacity=".7"/>
    <rect x="8" y="18" width="64" height="14" rx="5" fill="url(#${g('c')})" ${S}/>
    <path d="M62 32 v26" stroke="#6b4a32" stroke-width="1.5"/>
    <g class="pompom"><circle cx="62" cy="62" r="7" fill="#e86f8c" ${S}/><circle cx="60" cy="60" r="2" fill="#fff" opacity=".6"/></g>
    <path d="M12 22 h40" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>`),
  'furn-tree': () => paint('0 0 160 290', (g) => `
    <defs>${LG(g('rope'), [[0, '#c9a46a'], [0.5, '#ecd3a0'], [1, '#b08a52']], 1, 0)}${LG(g('c'), [[0, '#d8c2e8'], [1, '#a98ad6']])}${LG(g('cube'), [[0, '#c4a8e0'], [1, '#8e6fbd']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 80, 286, 78, 6)}
    <rect x="34" y="40" width="16" height="230" fill="url(#${g('rope')})" ${S}/>
    <rect x="108" y="120" width="16" height="150" fill="url(#${g('rope')})" ${S}/>
    <path d="${Array.from({ length: 36 }, (_, i) => `M34 ${46 + i * 6} L50 ${43 + i * 6}`).join(' ')} ${Array.from({ length: 24 }, (_, i) => `M108 ${126 + i * 6} L124 ${123 + i * 6}`).join(' ')}" stroke="#9a7440" stroke-width="1" opacity=".6"/>
    <rect x="4" y="268" width="152" height="18" rx="6" fill="url(#${g('c')})" ${S}/>
    <rect x="60" y="200" width="66" height="54" rx="8" fill="url(#${g('cube')})" ${S}/>
    <ellipse cx="93" cy="230" rx="15" ry="14" fill="#5a3f7a"/>
    <rect x="82" y="112" width="74" height="14" rx="6" fill="url(#${g('c')})" ${S}/>
    <rect x="4" y="30" width="86" height="16" rx="7" fill="url(#${g('c')})" ${S}/>
    <path d="M6 30 q40 -14 82 0" stroke="#a98ad6" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M140 126 v30" stroke="#6b4a32" stroke-width="1.5"/><circle cx="140" cy="160" r="6" fill="#f2c14e" ${S}/>
    <path d="M10 34 h50 M88 116 h40" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>`),
  'furn-tank': (vb = '0 0 120 180') => paint(vb, (g) => `
    <defs>${LG(g('w'), [[0, '#bfe9f7'], [1, '#5fb3d6']])}${LG(g('wood'), [[0, '#b07a4a'], [1, '#7a5233']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 60, 176, 56, 5)}
    <rect x="12" y="100" width="96" height="74" rx="4" fill="url(#${g('wood')})" ${S}/>
    <rect x="20" y="110" width="36" height="56" rx="3" fill="none" stroke="#5c3b22" stroke-width="2"/><rect x="64" y="110" width="36" height="56" rx="3" fill="none" stroke="#5c3b22" stroke-width="2"/>
    <rect x="6" y="18" width="108" height="84" rx="5" fill="url(#${g('w')})" stroke="#6d8a99" stroke-width="3"/>
    <path d="M9 92 q20 -8 40 0 t40 0 t26 0 V99 H9 Z" fill="#e6cf9a"/>
    <path d="M24 94 c-4 -14 4 -22 0 -36 M30 94 c4 -12 -2 -20 3 -30 M92 94 c-3 -12 3 -18 0 -28" stroke="#4f9d69" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g class="fish f1"><path d="M46 46 c6 -7 18 -7 22 0 c-4 7 -16 7 -22 0 Z M68 46 l8 -6 v12 Z" fill="#f08a3c"/><circle cx="51" cy="45" r="1.5" fill="#222"/></g>
    <g class="fish f2"><path d="M70 70 c-5 -6 -15 -6 -19 0 c4 6 14 6 19 0 Z M51 70 l-7 -5 v10 Z" fill="#f2c14e"/><circle cx="66" cy="69" r="1.4" fill="#222"/></g>
    <g class="bubbles" fill="#fff" opacity=".8"><circle cx="34" cy="60" r="2.5"/><circle cx="37" cy="44" r="2"/><circle cx="33" cy="30" r="1.6"/></g>
    <rect x="2" y="12" width="116" height="10" rx="4" fill="#3d5a6a"/>
    <path d="M14 28 v60" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>`),
  'furn-tunnel': () => paint('0 0 180 80', (g) => `
    <defs>${LG(g('t'), [[0, '#8fd0c8'], [0.5, '#4fa79c'], [1, '#2f7a70']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 90, 76, 88, 5)}
    <path d="M22 8 H160 V74 H22 Z" fill="url(#${g('t')})" ${S}/>
    <path d="${Array.from({ length: 9 }, (_, i) => `M${38 + i * 14} 9 q-6 32 0 64`).join(' ')}" stroke="#2a6b62" stroke-width="2" fill="none" opacity=".55"/>
    <path d="M30 18 H150" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="160" cy="41" rx="15" ry="33" fill="#3f9488" ${S}/><ellipse cx="160" cy="41" rx="10" ry="26" fill="#1f4f48"/>
    <ellipse cx="22" cy="41" rx="15" ry="33" fill="#5fb8ad" ${S}/><ellipse cx="22" cy="41" rx="10" ry="26" fill="#1f4f48"/>`),
};

// ---- vet tools and medicine ----------------------------------------------------
export const TOOLS = {
  stetho: svg('0 0 60 60', `<path d="M16 6 v14 a14 14 0 0 0 28 0 V6" stroke="#3f5f8f" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 34 v8 a8 8 0 0 0 16 0 v-2" stroke="#3f5f8f" stroke-width="4" fill="none"/><circle cx="46" cy="38" r="7" fill="#c8d6e8" stroke="#3f5f8f" stroke-width="3"/><circle cx="16" cy="6" r="3" fill="#2a3f5f"/><circle cx="44" cy="6" r="3" fill="#2a3f5f"/>`),
  thermo: svg('0 0 60 60', `<rect x="24" y="4" width="12" height="44" rx="6" fill="#fff" stroke="${O}" stroke-width="1.5"/><rect x="26" y="12" width="8" height="14" rx="2" fill="#bfe6c6"/><text x="30" y="22" text-anchor="middle" font-size="6" font-weight="800" fill="#2f6b45" font-family="sans-serif">38°</text><path d="M30 48 v8" stroke="#9aa3ad" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="42" r="3" fill="#e05a5a"/>`),
  otoscope: svg('0 0 60 60', `<rect x="22" y="26" width="14" height="30" rx="6" fill="#4a6fa5" stroke="${O}" stroke-width="1.5"/><path d="M18 26 h22 l-6 -14 h-10 Z" fill="#dfe6ee" stroke="${O}" stroke-width="1.5"/><path d="M25 12 l4 -8 l4 8" fill="#9aa3ad"/><circle cx="29" cy="20" r="3" fill="#fff3a0"/>`),
  light: svg('0 0 60 60', `<path d="M38 18 L58 6 V34 Z" fill="#fff3a0" opacity=".7"/><rect x="6" y="14" width="34" height="10" rx="5" fill="#9aa3ad" stroke="${O}" stroke-width="1.5"/><rect x="34" y="12" width="8" height="14" rx="2" fill="#dfe6ee" stroke="${O}" stroke-width="1.5"/><rect x="12" y="16" width="6" height="6" rx="1.5" fill="#e05a5a"/>`),
  comb: svg('0 0 60 60', `<rect x="6" y="14" width="48" height="12" rx="4" fill="#e9b3c2" stroke="${O}" stroke-width="1.5"/><path d="${Array.from({ length: 11 }, (_, i) => `M${10 + i * 4} 26 v18`).join(' ')}" stroke="#c96585" stroke-width="2.2" stroke-linecap="round"/>`),
  hands: svg('0 0 60 60', `<path d="M18 54 V30 c0 -4 6 -4 6 0 V14 c0 -4 6 -4 6 0 v12 V10 c0 -4 6 -4 6 0 v16 V14 c0 -4 6 -4 6 0 v24 c0 10 -6 16 -14 16 Z" fill="#8ec5d6" stroke="#4a8aa0" stroke-width="2" stroke-linejoin="round"/><path d="M18 34 c-4 -6 -10 -2 -6 4 l8 10" fill="#8ec5d6" stroke="#4a8aa0" stroke-width="2"/>`),
  spoon: svg('0 0 60 60', `<path d="M8 52 L36 26" stroke="#b9c2cc" stroke-width="5" stroke-linecap="round"/><ellipse cx="42" cy="20" rx="12" ry="9" transform="rotate(-40 42 20)" fill="#dfe6ee" stroke="${O}" stroke-width="1.5"/><ellipse cx="42" cy="20" rx="8" ry="5.5" transform="rotate(-40 42 20)" fill="#e86f8c"/>`),
  pill: svg('0 0 60 60', `<g transform="rotate(-35 30 30)"><rect x="12" y="22" width="36" height="16" rx="8" fill="#fff" stroke="${O}" stroke-width="1.5"/><path d="M30 22 h10 a8 8 0 0 1 0 16 h-10 Z" fill="#4a90c8"/><path d="M18 26 h8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`),
  drops: svg('0 0 60 60', `<rect x="20" y="24" width="20" height="30" rx="5" fill="#bfe0f5" stroke="${O}" stroke-width="1.5"/><rect x="22" y="34" width="16" height="12" rx="2" fill="#fff"/><path d="M26 40 h8 M30 36 v8" stroke="#e05a5a" stroke-width="2"/><path d="M24 24 v-6 h12 v6" fill="#f2f2f2" stroke="${O}" stroke-width="1.5"/><path d="M28 18 l2 -12 l2 12 Z" fill="#9aa3ad"/>`),
  bandage: svg('0 0 60 60', `<ellipse cx="22" cy="30" rx="14" ry="18" fill="#fbfbf8" stroke="#c9c2b6" stroke-width="2"/><ellipse cx="22" cy="30" rx="5" ry="7" fill="#e6dfd2"/><path d="M22 12 H54 V48 H22" fill="#fbfbf8" stroke="#c9c2b6" stroke-width="2"/><path d="M30 22 h18 M30 30 h18 M30 38 h18" stroke="#e6dfd2" stroke-width="2"/>`),
  syringe: svg('0 0 60 60', `<g transform="rotate(-40 30 30)"><rect x="14" y="24" width="28" height="12" rx="2" fill="#eaf6fb" stroke="${O}" stroke-width="1.5"/><rect x="16" y="26" width="16" height="8" fill="#9ad083"/><path d="M42 30 h12" stroke="#9aa3ad" stroke-width="2"/><path d="M14 30 h-8 M6 24 v12" stroke="#7d8c99" stroke-width="3" stroke-linecap="round"/></g>`),
  clipper: svg('0 0 60 60', `<path d="M10 50 L38 20" stroke="#e8708a" stroke-width="7" stroke-linecap="round"/><path d="M18 54 L42 26" stroke="#c0504d" stroke-width="7" stroke-linecap="round"/><path d="M36 22 L50 8 L54 14 L42 28 Z" fill="#c0c6cc" stroke="${O}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="40" cy="24" r="3" fill="#7a828a"/>`),
  tweezers: svg('0 0 60 60', `<path d="M14 54 L44 10 M20 56 L46 14" stroke="#9aa3ad" stroke-width="3.6" stroke-linecap="round"/><path d="M14 54 Q12 58 20 56" stroke="#9aa3ad" stroke-width="3.6" fill="none"/><path d="M44 10 l2 4" stroke="#5a636c" stroke-width="2"/>`),
  toothbrush: svg('0 0 60 60', `<g transform="rotate(-40 30 30)"><rect x="4" y="27" width="34" height="7" rx="3.5" fill="#4f8fd6" stroke="${O}" stroke-width="1.2"/><rect x="36" y="25" width="18" height="10" rx="2" fill="#fff" stroke="${O}" stroke-width="1.2"/><path d="M39 25 v-6 M43 25 v-6 M47 25 v-6 M51 25 v-6" stroke="#9fd3f0" stroke-width="2.4" stroke-linecap="round"/></g>`),
  swab: svg('0 0 60 60', `<path d="M12 50 L46 14" stroke="#f4f1ea" stroke-width="3.6" stroke-linecap="round"/><path d="M12 50 L46 14" stroke="${O}" stroke-width=".8" opacity=".5"/><ellipse cx="47" cy="13" rx="6" ry="4" transform="rotate(-45 47 13)" fill="#fff" stroke="#c9c2b6" stroke-width="1.2"/><ellipse cx="11" cy="51" rx="6" ry="4" transform="rotate(-45 11 51)" fill="#fff" stroke="#c9c2b6" stroke-width="1.2"/>`),
  sponge: svg('0 0 60 60', `<rect x="10" y="20" width="40" height="26" rx="8" fill="#f6d55c" stroke="#c9a52a" stroke-width="2"/><g fill="#e0b93a"><circle cx="20" cy="30" r="2.5"/><circle cx="32" cy="36" r="2"/><circle cx="40" cy="28" r="2.5"/></g><g fill="#fff" stroke="#bfe0f5"><circle cx="14" cy="16" r="5"/><circle cx="24" cy="12" r="4"/><circle cx="44" cy="14" r="4.5"/></g>`),
};

// ---- training hand signals -----------------------------------------------------
const HANDBASE = (fill, dark) => `fill="${fill}" stroke="${dark}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
export const SIGNALS = {
  up: { label: 'Point up', color: '#4a90c8', svg: svg('0 0 48 48', `<path d="M18 44 V26 c-4 -2 -6 2 -4 6 l2 4 M18 26 V8 c0 -4 6 -4 6 0 v16 c0 -3 6 -3 6 0 v2 c0 -3 6 -3 6 0 v8 c0 6 -4 10 -10 10 h-4" ${HANDBASE('#f7d6b8', '#a8724e')}/><path d="M38 8 l4 6 h-8 Z" fill="#4a90c8"/>`) },
  down: { label: 'Point down', color: '#4f9d69', svg: svg('0 0 48 48', `<g transform="rotate(180 24 24)"><path d="M18 44 V26 c-4 -2 -6 2 -4 6 l2 4 M18 26 V8 c0 -4 6 -4 6 0 v16 c0 -3 6 -3 6 0 v2 c0 -3 6 -3 6 0 v8 c0 6 -4 10 -10 10 h-4" ${HANDBASE('#f7d6b8', '#a8724e')}/></g><path d="M10 40 l-4 -6 h8 Z" fill="#4f9d69"/>`) },
  circle: { label: 'Circle', color: '#8e6fbd', svg: svg('0 0 48 48', `<path d="M38 24 a14 14 0 1 1 -5 -10.7" stroke="#8e6fbd" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M36 6 l0 10 l-10 -2 Z" fill="#8e6fbd"/><circle cx="24" cy="24" r="5" fill="#f7d6b8" stroke="#a8724e" stroke-width="2"/>`) },
  palm: { label: 'Open hand', color: '#e8894a', svg: svg('0 0 48 48', `<path d="M14 42 c-4 -4 -8 -10 -8 -14 c0 -3 4 -4 6 -1 l3 4 V12 c0 -3 5 -3 5 0 v12 V8 c0 -3 5 -3 5 0 v16 V10 c0 -3 5 -3 5 0 v15 V16 c0 -3 5 -3 5 0 v16 c0 6 -4 12 -10 12 Z" ${HANDBASE('#f7d6b8', '#a8724e')}/>`) },
};

// ---- props used in animations ---------------------------------------------------
export const HAND = svg('0 0 80 60', `<path d="M4 38 C10 24 24 18 40 18 H64 c6 0 6 8 0 8 H48 h18 c6 0 6 8 0 8 H50 h14 c6 0 6 8 0 8 H50 h10 c5 0 5 7 0 7 H34 C20 49 10 46 4 44 Z" fill="#f7d6b8" stroke="#a8724e" stroke-width="2" stroke-linejoin="round"/><path d="M40 18 c-2 -8 4 -14 12 -12 l6 4" fill="#f7d6b8" stroke="#a8724e" stroke-width="2" stroke-linejoin="round"/>`);
export const BROOM = svg('0 0 60 120', `<path d="M30 4 V70" stroke="#a0703f" stroke-width="5" stroke-linecap="round"/><path d="M16 70 h28 l8 44 H8 Z" fill="#f2c14e" stroke="#c99526" stroke-width="2" stroke-linejoin="round"/><path d="M14 80 h32 M20 84 l-4 28 M30 84 v28 M40 84 l4 28" stroke="#c99526" stroke-width="1.6"/>`);
export const JUG = svg('0 0 70 80', `<path d="M14 18 h34 l4 54 a6 6 0 0 1 -6 6 H16 a6 6 0 0 1 -6 -6 Z" fill="#cfe9f7" fill-opacity=".85" stroke="#6aa6c8" stroke-width="2.5"/><path d="M12 40 h42 l2 32 a6 6 0 0 1 -6 6 H16 a6 6 0 0 1 -6 -6 Z" fill="#5aaee0" opacity=".75"/><path d="M48 26 c14 0 16 22 2 26" stroke="#6aa6c8" stroke-width="4" fill="none"/><path d="M14 18 l-8 -6 h12" fill="#cfe9f7" stroke="#6aa6c8" stroke-width="2.5" stroke-linejoin="round"/>`);
export const PUDDLE = svg('0 0 90 26', `<path d="M8 16 C4 8 20 4 30 7 C40 2 58 4 64 9 C78 6 88 12 82 18 C76 24 50 24 40 22 C26 25 12 23 8 16 Z" fill="#c9b36a" opacity=".9" stroke="#9a8640" stroke-width="1.5"/><g fill="#a8913f"><circle cx="30" cy="13" r="3"/><circle cx="52" cy="11" r="2.4"/><circle cx="66" cy="15" r="2.8"/></g><path d="M22 10 q8 -4 16 -1" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>`);
export const HOOP = svg('0 0 100 120', `<path d="M50 112 V96" stroke="#7d8c99" stroke-width="5"/><rect x="34" y="110" width="32" height="8" rx="3" fill="#7d8c99"/><circle cx="50" cy="52" r="42" fill="none" stroke="#e86f5c" stroke-width="9"/><circle cx="50" cy="52" r="42" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="14 14"/>`);
export const TREAT = svg('0 0 30 20', `<path d="M4 10 C8 2 18 2 22 8 L28 4 V16 L22 12 C18 18 8 18 4 10 Z" fill="#b5793f" stroke="#7a4f26" stroke-width="1.5"/><circle cx="9" cy="9" r="1.4" fill="#5a3415"/>`);
export const KIBBLE = (color) => svg('0 0 10 10', `<circle cx="5" cy="5" r="4" fill="${color}" stroke="rgba(60,40,30,.4)" stroke-width="1"/>`);
// The pet carrier is drawn in two layers so a cat can sit between them.
export const CARRIER = paint('0 0 140 110', (g) => `
  <defs>${LG(g('b'), [[0, '#9fcbe8'], [1, '#5f97c0']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 70, 106, 64, 5)}
  <path d="M46 16 q24 -18 48 0" stroke="#3d6a8f" stroke-width="7" fill="none" stroke-linecap="round"/>
  <rect x="8" y="16" width="124" height="88" rx="16" fill="url(#${g('b')})" stroke="${O}" stroke-width="2"/>
  <rect x="26" y="30" width="88" height="60" rx="10" fill="#1f3550"/>
  <path d="M14 22 h50" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>`);
export const CARRIER_BARS = svg('0 0 140 110', `<path d="M38 30 v60 M52 30 v60 M66 30 v60 M80 30 v60 M94 30 v60 M108 30 v60" stroke="#dfe6ee" stroke-width="3.5"/><rect x="26" y="30" width="88" height="60" rx="10" fill="none" stroke="#3d6a8f" stroke-width="3"/>`);

// Painted each time it is read, so the sign follows the current language.
Object.defineProperty(BUILDINGS, 'asylum', { enumerable: true, get: () => paint('0 0 120 110', (g) => `
  <defs>${LG(g('wall'), [[0, '#fde9dc'], [1, '#f0c9b0']])}${LG(g('roof'), [[0, '#a98ad6'], [1, '#6f52a0']])}${LG(g('win'), [[0, '#fff3c4'], [1, '#f6d77a']])}</defs>
  <rect x="10" y="38" width="100" height="66" rx="3" fill="url(#${g('wall')})" ${S}/>
  <path d="M2 42 L22 16 H98 L118 42 Z" fill="url(#${g('roof')})" ${S}/>
  <path d="M40 16 L36 6 L46 13 Z M80 16 L84 6 L74 13 Z" fill="#6f52a0"/>
  <rect x="30" y="20" width="60" height="16" rx="5" fill="#fff" ${S}/>
  <text x="60" y="32" text-anchor="middle" font-size="9" font-weight="800" fill="#6f52a0" font-family="sans-serif">${t('CATS')}</text>
  <rect x="48" y="70" width="24" height="34" rx="11" fill="#8b5a2b" ${S}/><circle cx="67" cy="88" r="1.6" fill="#f2c14e"/>
  <rect x="18" y="52" width="22" height="20" rx="3" fill="url(#${g('win')})" stroke="#8b623d" stroke-width="2"/>
  <rect x="80" y="52" width="22" height="20" rx="3" fill="url(#${g('win')})" stroke="#8b623d" stroke-width="2"/>
  <path d="M23 52 v20 M28 52 v20 M33 52 v20 M85 52 v20 M90 52 v20 M95 52 v20" stroke="#8b623d" stroke-width="1.4"/>
  <path d="M24 66 l3 -6 l3 6 Z M86 66 l3 -6 l3 6 Z" fill="#3b2f2a"/><circle cx="27" cy="68" r="3.5" fill="#3b2f2a"/><circle cx="89" cy="68" r="3.5" fill="#e8954a"/>
  <path d="M54 50 c0 -3 4 -4 6 -1 c2 -3 6 -2 6 1 c0 3 -6 6 -6 6 s-6 -3 -6 -6 Z" fill="#e86f8c"/>
  <path d="M2 104 h116" stroke="#c9b48e" stroke-width="2"/>`) });

// ---- the player ----------------------------------------------------------------
// A girl by default; every part comes from the player's look (see OWNER_OPTIONS).
// Layers, back to front: hood and back hair, back arm, legs and bottoms, torso, head,
// front hair, hat, front arm. Back hair always sits behind the body.
// Poses: stand, reach (arm forward), leash, wave, sneak (crouching forward).
// Views crop the drawing: full, head, top, bottom, shoes (used for editor thumbnails).
const OWNER_VIEWS = { full: '0 0 80 150', head: '8 -4 60 58', top: '6 40 66 66', bottom: '6 80 66 66', shoes: '12 108 54 38', upper: '-4 6 88 100' };
const hex2rgb = (c) => { const n = parseInt(String(c).replace('#', '').padEnd(6, '0').slice(0, 6), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (c, t) => { const to = t < 0 ? 0 : 255; const a = Math.abs(t); return `#${hex2rgb(c).map((v) => Math.round(v + (to - v) * a).toString(16).padStart(2, '0')).join('')}`; };
const isLight = (c) => { const [r, g, b] = hex2rgb(c); return r * 0.299 + g * 0.587 + b * 0.114 > 165; };
const r1 = (n) => Math.round(n * 10) / 10;
const FLIPX = (inner) => `<g transform="translate(76 0) scale(-1 1)">${inner}</g>`;

const HAIR = {
  pony: {
    back: '<path d="M27 16 C14 20 10 38 16 54 C19 46 22 33 30 24 Z"/>',
    front: '<path d="M24 27 C21 9 55 7 53 25 C48 18 40 15 33 18 C30 21 27 23 24 27 Z"/>',
    ties: [[27, 18, 3.2]],
  },
  long: {
    back: '<path d="M22 22 C17 40 18 60 22 68 Q38 72 54 68 C58 60 59 40 54 22 Z"/>',
    front: `<path d="M24 28 C21 9 55 7 53 26 C49 19 42 15 36 19 C32 23 28 25 24 28 Z"/>
      <path d="M24.5 23 C22.5 31 23 39 25.5 44 L28 44 C26.5 38 26.3 31 27.5 24 Z"/>${FLIPX('<path d="M24.5 23 C22.5 31 23 39 25.5 44 L28 44 C26.5 38 26.3 31 27.5 24 Z"/>')}`,
  },
  wavy: {
    back: '<path d="M22 22 C16 33 21 41 17 50 C14 58 20 64 21 70 Q38 75 55 70 C56 64 62 58 59 50 C55 41 60 33 54 22 Z"/>',
    front: `<path d="M24 28 C20 8 56 6 53 26 C50 20 46 16 40 18 C36 22 30 22 24 28 Z"/>
      <path d="M24.5 23 C21 30 26 34 22.5 40 C24 43 26 44 28 44 C25.5 40 28.5 34 27 25 Z"/>${FLIPX('<path d="M24.5 23 C21 30 26 34 22.5 40 C24 43 26 44 28 44 C25.5 40 28.5 34 27 25 Z"/>')}`,
  },
  bob: {
    back: '<path d="M23 22 C21 34 22 42 25 46 H51 C54 42 55 34 53 22 Z"/>',
    front: '<path d="M24 28 C21 9 55 7 53 27 C50 21 47 17 40 17 C34 17 28 21 24 28 Z"/>',
  },
  bangs: {
    back: '<path d="M23 21 C21 31 22 39 23 45 H53 C54 39 55 31 53 21 Z"/>',
    front: '<path d="M23.5 27 C21.5 8 54.5 8 52.5 27 L52 22.5 C46 21 30 21 24 22.5 Z"/>',
  },
  pixie: {
    back: '',
    front: '<path d="M24 27 C20 8 52 5 54 23 C51 18 45 17 41.5 21.5 C37 17.5 30 19 24 27 Z"/><path d="M24 22 C23 26 23.5 29 25 31 L26.5 25 Z"/>',
  },
  short: { back: '', front: '<path d="M25 24 C23 10 53 9 52 23 C46 18 34 17 25 24 Z"/>' },
  buzz: { back: '', front: '<path d="M25 22.5 C24 11 52 11 51 22.5 C45 18.5 31 18.5 25 22.5 Z" opacity=".55"/>' },
  buns: {
    back: '',
    top: '<circle cx="28" cy="11" r="7"/><circle cx="48.5" cy="11" r="7"/><path d="M24 9 q4 -3 8 0 M44.5 9 q4 -3 8 0" stroke="rgba(0,0,0,.18)" stroke-width="1" fill="none"/>',
    front: '<path d="M24 26 C22 10 54 10 52 26 C48 17 28 17 24 26 Z"/>',
  },
  topknot: {
    back: '',
    top: '<circle cx="38" cy="8.5" r="7.5"/>',
    front: '<path d="M24 26 C22 10 54 10 52 26 C48 17 28 17 24 26 Z"/>',
    band: '<rect x="33" y="13" width="10" height="3" rx="1.5"/>',
  },
  pigtails: {
    back: `<path d="M25 22 C14 22 9 34 11 47 C15 41 20 35 26 31 Z"/>${FLIPX('<path d="M25 22 C14 22 9 34 11 47 C15 41 20 35 26 31 Z"/>')}`,
    front: '<path d="M24 27 C21 9 55 9 52 27 C49 19 43 15 38 18 C33 15 27 19 24 27 Z"/>',
    ties: [[24.5, 25, 2.7], [51.5, 25, 2.7]],
  },
  braids: {
    back: (() => { const one = '<circle cx="24" cy="36" r="3.4"/><circle cx="21.6" cy="41.4" r="3.4"/><circle cx="19.8" cy="46.8" r="3.3"/><circle cx="18.8" cy="52.2" r="3.2"/><circle cx="18.4" cy="57.4" r="3"/><path d="M16.4 61.5 l2 5.5 l2 -5.5 Z"/>'; return one + FLIPX(one); })(),
    front: '<path d="M24 27 C21 9 55 9 52 27 C49 19 43 15 38 18 C33 15 27 19 24 27 Z"/>',
    ties: [[18.4, 61, 1.9], [57.6, 61, 1.9]],
  },
  curly: {
    back: '<circle cx="22.5" cy="22" r="5"/><circle cx="53.5" cy="22" r="5"/><circle cx="23.5" cy="31" r="6"/><circle cx="52.5" cy="31" r="6"/><circle cx="25" cy="40" r="5"/><circle cx="51" cy="40" r="5"/>',
    front: '<circle cx="28" cy="16" r="7"/><circle cx="38" cy="12" r="8"/><circle cx="48" cy="16" r="7"/><circle cx="25" cy="23" r="5"/><circle cx="51" cy="23" r="5"/>',
  },
  afro: {
    back: `<circle cx="38" cy="24" r="19"/>${Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<circle cx="${r1(38 + 19 * Math.cos(a))}" cy="${r1(24 + 18 * Math.sin(a))}" r="4.4"/>`; }).join('')}`,
    front: '<path d="M24 25 C23 13 53 13 52 25 C47 20 29 20 24 25 Z"/>',
  },
  spiky: { back: '', front: '<path d="M23.5 25 L22.5 14 L27 16 L27.5 7 L32 12 L34 3.5 L38 10 L42 3 L44.5 11 L49 6 L49.5 14 L54 13 L52.5 25 C47 19 30 19 23.5 25 Z"/>' },
  mohawk: {
    back: '',
    top: '<path d="M33.5 20 C31 11 33.5 4 38 1.5 C42.5 4 45 11 42.5 20 Z"/>',
    front: '<path d="M25 23 C24 12 52 12 51 23 C45 19 31 19 25 23 Z" opacity=".35"/>',
  },
  sidepony: {
    back: '<path d="M49 17 C63 19 67 37 61 58 C58 50 57 38 50 27 Z"/>',
    front: '<path d="M24 28 C21 9 55 7 53 25 C46 17 36 16 30 20 C27 22 25 25 24 28 Z"/>',
    ties: [[51, 19.5, 3.2]],
  },
  ringlets: {
    back: `<path d="M23 22 C19 40 20 56 23 64 Q38 69 53 64 C56 56 57 40 53 22 Z"/>${(() => { const one = [[22.5, 30, 4], [21, 38, 4], [20.5, 46, 4], [21, 54, 3.8], [22, 61.5, 3.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="rgba(0,0,0,.12)" stroke-width=".7"/>`).join(''); return one + FLIPX(one); })()}`,
    front: '<circle cx="28.5" cy="16.5" r="6"/><circle cx="35" cy="13" r="6.5"/><circle cx="42" cy="13" r="6.5"/><circle cx="48" cy="16.5" r="6"/><circle cx="25" cy="22.5" r="4.4"/><circle cx="51.5" cy="22.5" r="4.4"/>',
  },
  sweep: {
    back: '<path d="M24.4 25 C21.6 32 22 40 24 45 H40 C46 45 52 43 53.5 40 C55 33 54.6 29 52.6 25 Z"/>',
    front: '<path d="M24 31 C18 9 57 5 53 26 C51 21 47 18.5 42 19.5 C35 21 29 25 24 31 Z"/>',
  },
  quiff: {
    back: '',
    front: '<path d="M25 24 C23 15 27 6 37 4.5 C47 3 56 9 52 23 C49 17 44 15.5 38 16 C33 16.5 28 19 25 24 Z"/><path d="M32 7 C37 4 45 5 48 10" stroke="rgba(255,255,255,.28)" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  },
  puffs: {
    back: '',
    top: (() => { const puff = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="7.4"/>${Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return `<circle cx="${r1(cx + 7 * Math.cos(a))}" cy="${r1(cy + 7 * Math.sin(a))}" r="2.6"/>`; }).join('')}`; return puff(24.5, 10.5) + puff(51.5, 10.5); })(),
    front: '<path d="M24 26 C22 10 54 10 52 26 C48 17 28 17 24 26 Z"/>',
    band: '<rect x="26" y="15.6" width="6" height="3" rx="1.5" transform="rotate(35 29 17)"/><rect x="44" y="15.6" width="6" height="3" rx="1.5" transform="rotate(-35 47 17)"/>',
  },
  twintails: {
    back: `<path d="M27 13 C13 13 8 36 13 72 C17 60 21 40 31 22 Z"/>${FLIPX('<path d="M27 13 C13 13 8 36 13 72 C17 60 21 40 31 22 Z"/>')}`,
    front: '<path d="M24 27 C21 9 55 9 52 27 C49 19 43 15 38 18 C33 15 27 19 24 27 Z"/>',
    ties: [[26, 14.5, 3], [50, 14.5, 3]],
  },
  sidebraid: {
    back: '<path d="M24.4 25 C21.6 31 22 36 24 40 H52 C54 36 54.6 31 52.6 25 Z"/>',
    front: `<path d="M23.5 29 C20 8 56 6 53 25 C48 17 40 15 33 18 C28 21 25 25 23.5 29 Z"/>${[[24.6, 34, 3.6], [25.6, 39.6, 3.6], [26.4, 45.2, 3.5], [27, 50.8, 3.3], [27.4, 56.2, 3.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="rgba(0,0,0,.14)" stroke-width=".7"/>`).join('')}<path d="M25.6 59.5 l1.8 6 l1.8 -6 Z"/>`,
    ties: [[27.4, 59.6, 1.9]],
  },
  locs: {
    back: (() => { const one = [[19.5, 20, 44], [24, 22, 48], [28.5, 26, 42]].map(([x, y, h]) => `<rect x="${x}" y="${y}" width="5" height="${h}" rx="2.5" stroke="rgba(0,0,0,.15)" stroke-width=".8"/>`).join(''); return `<path d="M24 20 C22 30 22 50 24 62 H52 C54 50 54 30 52 20 Z"/>${one}${FLIPX(one)}`; })(),
    front: '<path d="M24 27 C21 9 55 9 52 27 C49 19 43 15 38 18 C33 15 27 19 24 27 Z"/><rect x="22" y="21" width="3.8" height="25" rx="1.9" stroke="rgba(0,0,0,.15)" stroke-width=".8"/><rect x="50.2" y="21" width="3.8" height="25" rx="1.9" stroke="rgba(0,0,0,.15)" stroke-width=".8"/>',
  },
};
const SLEEVE = { tee: 0.42, long: 1, tank: 0, puff: 0, shirt: 1, sailor: 0.42, hoodie: 1, sweater: 1, turtleneck: 1, cardigan: 1, jacket: 1, raincoat: 1, vest: 1, pirate: 1, smock: 1, chef: 1, labcoat: 1, pyjamas: 1, dress: 0, gown: 0, robe: 1, nightie: 1, onesie: 1 };
const CUFFS = new Set(['hoodie', 'turtleneck', 'sweater', 'shirt', 'cardigan', 'raincoat', 'pirate', 'chef', 'pyjamas', 'nightie', 'onesie']);
const PUFFS = new Set(['puff', 'dress', 'gown']);
const NO_MOTIF = new Set(['jacket', 'cardigan', 'raincoat', 'vest', 'pirate', 'labcoat', 'chef', 'pyjamas']);
const FILL_PATTERNS = new Set(['stripes', 'dots', 'checks', 'zigzag', 'leopard', 'splats', 'starry']);
const HAT_HIDES_TOP = new Set(['cap', 'beanie', 'sunhat', 'hardhat', 'beret', 'party', 'santa', 'witch', 'pirate', 'wizard', 'cowboy', 'chef', 'sailorhat', 'headscarf', 'nightcap']);
const SHIRT = '#fbf8f2', COAT = '#fbfbf8';
const PAINT = ['#e0453a', '#4f8fd6', '#f6d55c', '#5aae7a'];
const starPath = (cx, cy, R, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180; const d = i % 2 ? r : R; return `${r1(cx + d * Math.cos(a))} ${r1(cy + d * Math.sin(a))}`; }).join(' L')} Z`;

export function ownerSVG(look, pose = 'stand', view = 'full') {
  const L = { ...OWNER_DEFAULT, ...look };
  return paint(OWNER_VIEWS[view] || OWNER_VIEWS.full, (g) => {
    const { skin, hairColor: hc, top, bottomColor: bc, shoeColor: sc, accent: ac } = L;
    const OL = 'rgba(60,40,30,.32)';
    const sk = `fill="${skin}" stroke="rgba(90,50,30,.35)" stroke-width="1.1"`;
    const ol = `stroke="${OL}" stroke-width="1.1"`;
    const ts = SLEEVE[L.topStyle] != null ? L.topStyle : 'tee';
    const dress = OWNER_DRESSES.includes(ts);
    const bottom = dress ? ts : L.bottom;
    const light = isLight(top);
    const ink = light ? 'rgba(60,40,30,.2)' : 'rgba(255,255,255,.5)';
    const tf = FILL_PATTERNS.has(L.pattern) ? `url(#${g('pat')})` : `url(#${g('top')})`;
    const spot = light ? mix(top, -0.5) : mix(top, 0.45);
    const pat = {
      stripes: `<pattern id="${g('pat')}" patternUnits="userSpaceOnUse" width="8" height="6"><rect width="8" height="6" fill="${top}"/><rect y="3.4" width="8" height="2.6" fill="${ink}"/></pattern>`,
      dots: `<pattern id="${g('pat')}" patternUnits="userSpaceOnUse" width="7" height="7"><rect width="7" height="7" fill="${top}"/><circle cx="1.8" cy="1.8" r="1.2" fill="${ink}"/><circle cx="5.3" cy="5.3" r="1.2" fill="${ink}"/></pattern>`,
      checks: `<pattern id="${g('pat')}" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="${top}"/><rect width="8" height="4" fill="${ink}" opacity=".7"/><rect width="4" height="8" fill="${ink}" opacity=".7"/></pattern>`,
      zigzag: `<pattern id="${g('pat')}" patternUnits="userSpaceOnUse" width="8" height="6"><rect width="8" height="6" fill="${top}"/><path d="M0 4.2 L2 1.8 L4 4.2 L6 1.8 L8 4.2" stroke="${ink}" stroke-width="1.4" fill="none"/></pattern>`,
      splats: `<pattern id="${g('pat')}" patternUnits="userSpaceOnUse" width="14" height="12"><rect width="14" height="12" fill="${top}"/><path d="M3 1.4 q1.6 -.4 1.8 1.2 q1.4 .6 .2 1.6 q.2 1.6 -1.4 1.2 q-1.4 .8 -1.6 -.8 q-1.4 -1 .2 -1.6 Z" fill="${PAINT[0]}"/><circle cx="10" cy="8" r="2" fill="${PAINT[1]}"/><circle cx="12.2" cy="6" r=".6" fill="${PAINT[1]}"/><circle cx="11" cy="2.4" r="1.1" fill="${PAINT[2]}"/><circle cx="4.6" cy="9.4" r="1.4" fill="${PAINT[3]}"/><circle cx="6.4" cy="10.8" r=".5" fill="${PAINT[3]}"/></pattern>`,
      starry: `<pattern id="${g('pat')}" patternUnits="userSpaceOnUse" width="10" height="10"><rect width="10" height="10" fill="${top}"/><g fill="${light ? mix(top, -0.4) : '#f6d55c'}"><path d="${starPath(2.6, 2.8, 1.9, 0.8)}"/><path d="${starPath(7.6, 7.4, 1.4, 0.6)}"/><circle cx="8" cy="2" r=".45"/><circle cx="2.4" cy="8" r=".45"/></g></pattern>`,
      leopard: `<pattern id="${g('pat')}" patternUnits="userSpaceOnUse" width="10" height="9"><rect width="10" height="9" fill="${top}"/><g fill="${mix(top, light ? -0.12 : 0.12)}" stroke="${spot}" stroke-width=".9" stroke-dasharray="2.2 1.2"><ellipse cx="2.6" cy="2.4" rx="1.8" ry="1.4"/><ellipse cx="7.6" cy="6.8" rx="1.9" ry="1.4"/></g></pattern>`,
    }[L.pattern] || '';
    const acd = mix(ac, -0.25);
    const mc = ac.toLowerCase() === top.toLowerCase() ? (light ? '#3b2f2a' : '#ffffff') : ac;
    const motif = {
      heart: `<path d="M38.5 67.5 c-6 -4 -7.2 -7 -5.2 -9.6 c1.6 -2 4.2 -1.2 5.2 .7 c1 -1.9 3.6 -2.7 5.2 -.7 c2 2.6 .8 5.6 -5.2 9.6 Z" fill="${mc}"/>`,
      star: `<path d="M38.5 55.5 l1.9 4.2 4.5 .4 -3.4 3 1 4.5 -4 -2.4 -4 2.4 1 -4.5 -3.4 -3 4.5 -.4 Z" fill="${mc}"/>`,
      flower: `<g fill="${mc}">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${r1(38.5 + 3.2 * Math.cos((a - 90) * Math.PI / 180))}" cy="${r1(62 + 3.2 * Math.sin((a - 90) * Math.PI / 180))}" r="2.5"/>`).join('')}</g><circle cx="38.5" cy="62" r="1.8" fill="#ffd166" stroke="${OL}" stroke-width=".6"/>`,
      cat: `<g fill="${mc}"><path d="M33.5 59 l1 -5 l3 3 Z M43.5 59 l-1 -5 l-3 3 Z"/><ellipse cx="38.5" cy="61.5" rx="5.4" ry="4.6"/></g><g fill="${light ? '#fff' : '#3b2f2a'}"><circle cx="36.5" cy="61" r=".8"/><circle cx="40.5" cy="61" r=".8"/></g>`,
      paw: `<g fill="${mc}"><ellipse cx="38.5" cy="64.4" rx="3.6" ry="3"/><circle cx="34.2" cy="60.2" r="1.5"/><circle cx="36.9" cy="57.8" r="1.5"/><circle cx="40.1" cy="57.8" r="1.5"/><circle cx="42.8" cy="60.2" r="1.5"/></g>`,
      fish: `<path d="M32 62 C34.2 57.4 39.8 57.4 42.2 62 C39.8 66.6 34.2 66.6 32 62 Z M41.6 62 L46 58.4 V65.6 Z" fill="${mc}"/><circle cx="35.4" cy="61.2" r=".85" fill="${isLight(mc) ? '#3b2f2a' : '#fff'}"/>`,
      rainbow: `<g fill="none" stroke-width="1.9"><path d="M31 66 a7.5 7.5 0 0 1 15 0" stroke="#e0453a"/><path d="M32.9 66 a5.6 5.6 0 0 1 11.2 0" stroke="#f6d55c"/><path d="M34.8 66 a3.7 3.7 0 0 1 7.4 0" stroke="#4f8fd6"/></g><g fill="#fff" stroke="${OL}" stroke-width=".5"><circle cx="31.2" cy="66.4" r="1.9"/><circle cx="33.4" cy="66.9" r="1.4"/><circle cx="45.8" cy="66.4" r="1.9"/><circle cx="43.6" cy="66.9" r="1.4"/></g>`,
      moon: `<path d="M40 55.4 a6.6 6.6 0 1 0 6 9.4 a5.2 5.2 0 0 1 -6 -9.4 Z" fill="${mc}"/><path d="${starPath(44.6, 57.8, 2, 0.9)}" fill="${mc}"/>`,
      skull: `<path d="M33.4 66.4 l10.2 -4.4 M33.4 62 l10.2 4.4" stroke="${mc}" stroke-width="1.6" stroke-linecap="round"/><g fill="${mc}"><circle cx="33" cy="66.6" r="1.1"/><circle cx="33" cy="61.8" r="1.1"/><circle cx="44" cy="66.6" r="1.1"/><circle cx="44" cy="61.8" r="1.1"/><circle cx="38.5" cy="58" r="4.4"/><rect x="35.9" y="60" width="5.2" height="4.4" rx="1.2"/></g><g fill="${top}"><circle cx="36.8" cy="58.2" r="1.25"/><circle cx="40.2" cy="58.2" r="1.25"/><path d="M38.5 59.8 l-.7 1.3 h1.4 Z"/><path d="M37.4 63 v1.4 M38.5 63 v1.4 M39.6 63 v1.4" stroke="${top}" stroke-width=".6"/></g>`,
      anchor: `<g stroke="${mc}" stroke-width="1.6" fill="none" stroke-linecap="round"><circle cx="38.5" cy="55.6" r="1.6"/><path d="M38.5 57.2 V68 M35.2 59.8 h6.6 M33 63.4 Q33.4 68 38.5 68 Q43.6 68 44 63.4"/></g><path d="M31.6 64.6 l1.4 -2.4 l1.4 2.4 Z M42.6 64.6 l1.4 -2.4 l1.4 2.4 Z" fill="${mc}"/>`,
    }[L.pattern] || '';
    const line = (x1, y1, x2, y2, c, w) => `<path d="M${r1(x1)} ${r1(y1)} L${r1(x2)} ${r1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
    // Waistcoats show white shirt sleeves, and the doctor's coat is white whatever the top colour.
    const sf = { vest: SHIRT, labcoat: COAT }[ts] || tf;
    // An arm is a gentle curve from the shoulder, past the elbow, to the wrist: [x1, y1, elbow pull x, y, x2, y2].
    // The hand is a mitten with a thumb on the side facing the body; holding something, it is a fist.
    const curve = ([x1, y1, cx, cy, x2, y2]) => {
      const P = (k) => [(1 - k) ** 2 * x1 + 2 * (1 - k) * k * cx + k * k * x2, (1 - k) ** 2 * y1 + 2 * (1 - k) * k * cy + k * k * y2];
      const T = (k) => { const dx = (1 - k) * (cx - x1) + k * (x2 - cx), dy = (1 - k) * (cy - y1) + k * (y2 - cy), l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
      // The piece of the curve between a and b (its middle control point is the blossom of a and b).
      const seg = (a, b, c, w) => {
        const [ax, ay] = P(a), [bx, by] = P(b), m = (1 - a) * b + a * (1 - b);
        const qx = (1 - a) * (1 - b) * x1 + m * cx + a * b * x2, qy = (1 - a) * (1 - b) * y1 + m * cy + a * b * y2;
        return `<path d="M${r1(ax)} ${r1(ay)} Q${r1(qx)} ${r1(qy)} ${r1(bx)} ${r1(by)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
      };
      const [ux, uy] = T(1);
      return { P, T, seg, hand: [r1(x2 + ux * 3.2), r1(y2 + uy * 3.2)], ang: r1(Math.atan2(uy, ux) * 180 / Math.PI), ux, uy };
    };
    const mitten = (a) => {
      const { hand: [hx, hy], ang, ux, uy } = curve(a);
      // Thumb towards the middle of the body; on a hand held level, thumb up.
      const side = Math.abs(uy) < 0.35 ? (ux > 0 ? -1 : 1) : (-uy * (38.5 - hx) > 0 ? 1 : -1);
      return `<g transform="translate(${hx} ${hy}) rotate(${ang})"><ellipse cx=".4" cy="${side * 3.1}" rx="2.5" ry="1.45" transform="rotate(${side * 32} .4 ${side * 3.1})" ${sk}/>
        <path d="M-3.6 -3.1 C-.6 -4.5 4.2 -4.2 4.8 -.4 C5.3 3 2.6 4.1 -.2 4 C-2.4 3.9 -3.8 2.6 -3.9 .6 C-4 -1 -4 -2.4 -3.6 -3.1 Z" ${sk}/>
        <path d="M4.7 ${-side * 0.5} h-2.4" stroke="rgba(90,50,30,.28)" stroke-width=".6" stroke-linecap="round"/></g>`;
    };
    const fist = (hx, hy) => `<g transform="translate(${hx} ${hy})"><rect x="-4.1" y="-3.7" width="8.2" height="7.6" rx="3.3" ${sk}/><path d="M-3.2 -.6 q3.2 -1.8 6.4 -.2" stroke="rgba(90,50,30,.3)" stroke-width=".7" fill="none" stroke-linecap="round"/><path d="M1.4 1.6 v1.6 M-1 1.8 v1.4" stroke="rgba(90,50,30,.22)" stroke-width=".6" stroke-linecap="round"/></g>`;
    const arm = (a, holding = false) => {
      const f = SLEEVE[ts];
      const { P, T, seg } = curve(a);
      const puff = PUFFS.has(ts);
      const bell = ts === 'robe' ? (() => { const [ax, ay] = P(0.5), [bx, by] = P(1.02), [tx, ty] = T(0.8), px = -ty, py = tx; return `<path d="M${r1(ax + px * 4.6)} ${r1(ay + py * 4.6)} L${r1(bx + px * 7.6)} ${r1(by + py * 7.6)} L${r1(bx - px * 7.6)} ${r1(by - py * 7.6)} L${r1(ax - px * 4.6)} ${r1(ay - py * 4.6)} Z" fill="${tf}" ${ol}/><path d="M${r1(bx + px * 7.6)} ${r1(by + py * 7.6)} L${r1(bx - px * 7.6)} ${r1(by - py * 7.6)}" stroke="${ac}" stroke-width="1.8"/>`; })() : '';
      const [sx, sy] = P(0), [px13, py13] = P(0.13);
      return `<g>${seg(0, 1, OL, 7.6)}${seg(0, 1, skin, 6.2)}
        ${f ? seg(0, f, OL, 9.6) + seg(0, f, sf, 8.2) : ''}${bell}
        ${f === 1 && CUFFS.has(ts) ? seg(0.9, 1, { pirate: ac, pyjamas: ac, nightie: '#fbf8f2', onesie: mix(top, 0.3) }[ts] || mix(top, -0.15), 8.2) : ''}
        ${ts === 'smock' ? seg(0.86, 0.9, mix(top, -0.2), 8.2) : ''}
        ${puff ? `<circle cx="${r1(px13)}" cy="${r1(py13)}" r="6" fill="${tf}" ${ol}/>` : ''}
        ${ts === 'tank' ? `<circle cx="${r1(sx)}" cy="${r1(sy)}" r="3.6" fill="${skin}"/>` : ''}
        ${holding ? '' : mitten(a)}</g>`;
    };

    // shoes
    const foot = (cx) => {
      const so = 'stroke="rgba(40,25,15,.35)" stroke-width="1"';
      const dark = mix(sc, -0.35);
      switch (L.shoes) {
        case 'sneakers': return `<path d="M${cx - 6.5} 140 v-3.5 q0 -3.5 3.5 -3.5 h4.5 q5 0 5 5 v2 Z" fill="${sc}" ${so}/><rect x="${cx - 7}" y="139.5" width="14.5" height="3" rx="1.5" fill="#fbfaf6" ${so}/><path d="M${cx - 2.6} 134.6 l3 1.2 M${cx - 2.2} 136.6 l3 1.2" stroke="${isLight(sc) ? '#9a8a7a' : '#fff'}" stroke-width="1"/>`;
        case 'boots': return `<rect x="${cx - 4.8}" y="123" width="9.6" height="16" rx="2" fill="${sc}" ${so}/><path d="M${cx - 5.6} 142 v-4 h11 q2 0 2 2.2 v1.8 Z" fill="${sc}" ${so}/><rect x="${cx - 5.9}" y="141" width="13.4" height="1.9" rx=".9" fill="${dark}"/><path d="M${cx - 4.8} 126 h9.6" stroke="${dark}" stroke-width="1.4"/>`;
        case 'wellies': return `<rect x="${cx - 5.2}" y="113" width="10.4" height="26" rx="3" fill="${sc}" ${so}/><path d="M${cx - 5.8} 142 v-4 h11.2 q2 0 2 2.2 v1.8 Z" fill="${sc}" ${so}/><rect x="${cx - 6}" y="141" width="13.6" height="2" rx="1" fill="${dark}"/><path d="M${cx - 2.6} 116 v18" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>`;
        case 'sandals': return `<path d="M${cx - 5.5} 141.4 v-2.4 q0 -2.6 2.6 -2.6 h5.8 q3 0 3 3 v2 Z" ${sk}/><rect x="${cx - 6}" y="141" width="13" height="2" rx="1" fill="${sc}" ${so}/><path d="M${cx - 4.6} 138.4 h9.2 M${cx - 3.4} 135.2 h6.8" stroke="${sc}" stroke-width="1.7" stroke-linecap="round"/>`;
        case 'maryjanes': return `<rect x="${cx - 3.6}" y="130.5" width="7.2" height="7" rx="2" fill="#fbfaf6" ${so}/><path d="M${cx - 6} 142 v-2.6 q0 -3.4 3.4 -3.4 h6.2 q3.4 0 3.4 3.4 v2.6 Z" fill="${sc}" ${so}/><path d="M${cx - 3.8} 136.8 Q${cx} 132.6 ${cx + 3.8} 136.8" stroke="${sc}" stroke-width="1.5" fill="none"/><circle cx="${cx + 3.3}" cy="136" r=".9" fill="#e9d27a"/>`;
        case 'ballet': return `<path d="M${cx - 3} 136.4 L${cx + 2.6} 128.4 M${cx + 3} 136.4 L${cx - 2.6} 128.4" stroke="${mix(sc, 0.25)}" stroke-width="1.1" stroke-linecap="round"/><path d="M${cx - 5.6} 142 v-2.2 q0 -3.2 3.2 -3.2 h5.4 q3.4 0 3.4 3.2 v2.2 Z" fill="${sc}" ${so}/><path d="M${cx - 2} 137.4 q2 1.2 4 0" stroke="${dark}" stroke-width=".8" fill="none"/>`;
        case 'hightops': return `<path d="M${cx - 5} 140 V128.5 q0 -2 2 -2 h5.4 q2 0 2 2 V134 q5.2 .4 5.2 4.6 V140 Z" fill="${sc}" ${so}/><rect x="${cx - 6}" y="139.5" width="14.5" height="3" rx="1.5" fill="#fbfaf6" ${so}/><path d="M${cx - 0.4} 129.6 l2.6 1 M${cx - 0.4} 132 l2.6 1 M${cx - 0.4} 134.4 l2.6 1" stroke="${isLight(sc) ? '#9a8a7a' : '#fff'}" stroke-width="1"/><circle cx="${cx - 3}" cy="131.6" r="1.5" fill="#fbfaf6" stroke="${dark}" stroke-width=".5"/>`;
        case 'flipflops': return `<path d="M${cx - 5.5} 141 v-2.4 q0 -2.6 2.6 -2.6 h5.8 q3 0 3 3 v2 Z" ${sk}/><rect x="${cx - 6}" y="140.8" width="13" height="1.8" rx=".9" fill="${sc}" ${so}/><path d="M${cx - 3.6} 138.4 L${cx + 1.2} 136.6 L${cx + 4.4} 138.8" stroke="${sc}" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
        case 'skates': return `<path d="M${cx - 5} 139 V127 q0 -2 2 -2 h5.4 q2 0 2 2 V132.6 q5.2 .4 5.2 4.6 V139 Z" fill="${sc}" ${so}/><rect x="${cx - 6}" y="138.6" width="14" height="2" rx="1" fill="#c0c6cc" ${so}/><circle cx="${cx - 3}" cy="142.6" r="2.1" fill="${ac}" stroke="${dark}" stroke-width=".8"/><circle cx="${cx + 4.4}" cy="142.6" r="2.1" fill="${ac}" stroke="${dark}" stroke-width=".8"/><path d="M${cx - 0.6} 128.4 l2.6 1 M${cx - 0.6} 130.8 l2.6 1" stroke="${isLight(sc) ? '#9a8a7a' : '#fff'}" stroke-width="1"/><path d="M${cx + 7.4} 138 l1.4 1" stroke="#e0453a" stroke-width="1.8" stroke-linecap="round"/>`;
        case 'cowboy': return `<path d="M${cx - 5} 139 V122.6 l2.4 2.2 l2.4 -2.2 l2.4 2.2 l2.4 -2.2 V136 q5.6 .6 7.4 4.6 V142 H${cx - 5} Z" fill="${sc}" ${so}/><rect x="${cx - 6}" y="139.6" width="4.6" height="3.6" rx=".6" fill="${dark}"/><path d="M${cx - 2.4} 127 q2.4 3 0 6 M${cx + 2.4} 127 q-2.4 3 0 6" stroke="${mix(sc, isLight(sc) ? -0.3 : 0.4)}" stroke-width=".9" fill="none"/><path d="M${cx + 3} 140.4 h6" stroke="${dark}" stroke-width=".8"/>`;
        case 'pointy': return `<path d="M${cx - 6} 142 v-2.6 q0 -3.4 3.4 -3.4 h4 q3.6 0 5.4 1.8 q2 1.2 3.4 -2.6 q1.6 4.4 -1.6 6.8 Z" fill="${sc}" ${so}/><circle cx="${cx + 10.2}" cy="135.2" r="1.5" fill="${ac}" stroke="${acd}" stroke-width=".6"/><path d="M${cx - 2.6} 137.2 h4" stroke="${dark}" stroke-width="1" stroke-linecap="round"/>`;
        case 'clown': return `<ellipse cx="${cx + 2.6}" cy="139.4" rx="8.6" ry="4.4" fill="${sc}" ${so}/><ellipse cx="${cx + 4.6}" cy="138" rx="3.6" ry="1.8" fill="#fff" opacity=".35"/><path d="M${cx - 3.4} 136 q3 -2.2 6 0 M${cx - 3} 137.8 l2.6 -2.2 l2.6 2.2" stroke="${ac}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
        case 'barefoot': return `<path d="M${cx - 5.5} 142 v-2.6 q0 -3 3 -3 h5.4 q3.6 0 3.6 3 v2.6 Z" ${sk}/><path d="M${cx + 3.4} 139.8 v1.4 M${cx + 5} 139.9 v1.3 M${cx + 6.4} 140.3 v.9" stroke="rgba(90,50,30,.35)" stroke-width=".6" stroke-linecap="round"/>`;
        case 'slippers': return `<path d="M${cx - 4.4} 135.5 l.8 -3.4 l2.6 2.6 Z M${cx + 2.4} 135.3 l1.4 -3.2 l1.8 3 Z" fill="${sc}" ${so}/><path d="M${cx - 7} 142.4 v-3 q0 -5 5 -5 h4.5 q5 0 5 5 v3 Z" fill="${sc}" ${so}/><circle cx="${cx - 1.6}" cy="138.2" r=".7" fill="${dark}"/><circle cx="${cx + 2.4}" cy="138.2" r=".7" fill="${dark}"/><circle cx="${cx + 0.4}" cy="139.6" r=".6" fill="#f08a9a"/>`;
        default: return `<path d="M${cx - 6} 142 v-2.6 q0 -3.4 3.4 -3.4 h6.2 q3.4 0 3.4 3.4 v2.6 Z" fill="${sc}" ${so}/><path d="M${cx - 2.6} 137.2 h5.2" stroke="${dark}" stroke-width="1.2" stroke-linecap="round"/>`;
      }
    };

    // legs and bottoms (not rotated when sneaking)
    const skinLeg = (x, y) => { const h = 139 - y; return `<path d="M${x} ${y + 3} Q${x} ${y} ${x + 3.6} ${y} Q${x + 7.2} ${y} ${x + 7.2} ${y + 3} C${x + 7.4} ${r1(y + h * 0.42)} ${x + 6.5} ${r1(y + h * 0.72)} ${x + 6.2} 139 H${x + 1} C${x + 0.7} ${r1(y + h * 0.72)} ${x - 0.2} ${r1(y + h * 0.42)} ${x} ${y + 3} Z" ${sk}/>`; };
    const bcd = mix(bc, -0.1);
    const pants = {
      trousers: [`<path d="M28 84 h10 l-1 54 h-8 Z" fill="${bc}" ${ol}/>`, `<path d="M39 84 h10 l-1 54 h-8 Z" fill="${bcd}" ${ol}/>`],
      overalls: [`<path d="M28 84 h10 l-1 54 h-8 Z" fill="${bc}" ${ol}/>`, `<path d="M39 84 h10 l-1 54 h-8 Z" fill="${bcd}" ${ol}/>`],
      flares: [`<path d="M28.5 84 h9.5 l1.5 54 h-13.5 Z" fill="${bc}" ${ol}/>`, `<path d="M39 84 h9.5 l2.5 54 h-13.5 Z" fill="${bcd}" ${ol}/>`],
      leggings: [`<rect x="29.5" y="84" width="8" height="55" rx="3.5" fill="${bc}" ${ol}/>`, `<rect x="39.5" y="84" width="8" height="55" rx="3.5" fill="${bcd}" ${ol}/>`],
      cargo: [`<path d="M28 84 h10 l-1 54 h-8 Z" fill="${bc}" ${ol}/><rect x="28.6" y="102" width="5" height="8" rx="1" fill="${bcd}" ${ol}/><path d="M28.6 104.6 h5" stroke="rgba(0,0,0,.15)" stroke-width=".8"/>`, `<path d="M39 84 h10 l-1 54 h-8 Z" fill="${bcd}" ${ol}/><rect x="43.6" y="102" width="5" height="8" rx="1" fill="${mix(bc, -0.2)}" ${ol}/><path d="M43.6 104.6 h5" stroke="rgba(0,0,0,.15)" stroke-width=".8"/>`],
      joggers: [`<path d="M28 84 h10 l-1.6 49 h-6.8 Z" fill="${bc}" ${ol}/><rect x="29.4" y="131.6" width="7.4" height="4.6" rx="1.6" fill="${mix(bc, -0.2)}" ${ol}/><path d="M28.8 86 l1.6 45" stroke="#fbf8f2" stroke-width="1.3" opacity=".85"/>`, `<path d="M39 84 h10 l-1.6 49 h-6.8 Z" fill="${bcd}" ${ol}/><rect x="40.2" y="131.6" width="7.4" height="4.6" rx="1.6" fill="${mix(bc, -0.28)}" ${ol}/><path d="M48.2 86 l-1.6 45" stroke="#fbf8f2" stroke-width="1.3" opacity=".85"/>`],
      culottes: [`${skinLeg(30, 118)}<path d="M28 84 h10 l1.2 38 h-13.6 Z" fill="${bc}" ${ol}/>`, `${skinLeg(40, 118)}<path d="M39 84 h10 l2.4 38 h-13.6 Z" fill="${bcd}" ${ol}/>`],
      tights: [`<rect x="30" y="94" width="7" height="45" rx="3" fill="url(#${g('tights')})" ${ol}/>`, `<rect x="40" y="94" width="7" height="45" rx="3" fill="url(#${g('tights')})" ${ol}/>`],
      ragged: [`${skinLeg(30, 118)}<path d="M28 84 h10 l-.6 40 l-1.8 3.2 l-1.6 -2.6 l-1.8 3.4 l-1.6 -2.8 l-1.8 2.6 l-.8 -3.8 Z" fill="${bc}" ${ol}/><rect x="30.6" y="104" width="5" height="5" fill="${mix(bc, 0.3)}" ${ol}/><path d="M31.4 104.8 v3.4 M34.8 104.8 v3.4" stroke="rgba(0,0,0,.25)" stroke-width=".5" stroke-dasharray=".8 .6"/>`,
        `${skinLeg(40, 118)}<path d="M39 84 h10 l-.8 39 l-1.6 3.6 l-1.8 -3 l-1.6 3.2 l-1.8 -2.6 l-1.6 2.8 l-.8 -4 Z" fill="${bcd}" ${ol}/>`],
      pyjamas: [`<path d="M27.6 84 h10.4 l.4 50 h-11.6 Z" fill="url(#${g('pjb')})" ${ol}/><rect x="26.6" y="131" width="12" height="3.4" rx="1.2" fill="${ac}" ${ol}/>`,
        `<path d="M39 84 h10.4 l.8 50 h-11.6 Z" fill="url(#${g('pjb')})" ${ol}/><path d="M39 84 h10.4 l.8 50 h-11.6 Z" fill="rgba(0,0,0,.06)"/><rect x="38.4" y="131" width="12" height="3.4" rx="1.2" fill="${ac}" ${ol}/>`],
      onesie: [`<path d="M27.6 82 h10.6 l-.4 52 h-10 Z" fill="${tf}" ${ol}/><rect x="27.2" y="130.4" width="10.8" height="4" rx="1.6" fill="${mix(top, 0.3)}" ${ol}/>`,
        `<path d="M38.8 82 h10.6 l.2 52 h-10 Z" fill="${tf}" ${ol}/><path d="M38.8 82 h10.6 l.2 52 h-10 Z" fill="rgba(0,0,0,.06)"/><rect x="38.8" y="130.4" width="10.8" height="4" rx="1.6" fill="${mix(top, 0.3)}" ${ol}/>`],
      checked: [`<path d="M28 84 h10 l-1 54 h-8 Z" fill="url(#${g('chk')})" ${ol}/>`, `<path d="M39 84 h10 l-1 54 h-8 Z" fill="url(#${g('chk')})" ${ol}/><path d="M39 84 h10 l-1 54 h-8 Z" fill="rgba(0,0,0,.06)"/>`],
    }[bottom];
    const legTop = { skirt: 96, pleated: 96, tartan: 96, maxi: 122, tutu: 94, shorts: 96, dress: 104, gown: 130, robe: 132, nightie: 122 }[bottom] || 96;
    const [lg1, lg2] = pants || [skinLeg(30, legTop), skinLeg(40, legTop)];
    const legs = `<g class="legs"><g class="leg">${lg1}${foot(33.2)}</g><g class="leg">${lg2}${foot(43.8)}</g></g>`;
    const scallop = (xl, xr, y, n, d) => { let p = ''; const w = (xr - xl) / n; for (let i = 0; i < n; i++) { const x0 = xr - i * w; p += ` Q${r1(x0 - w / 2)} ${y + d} ${r1(x0 - w)} ${y}`; } return p; };
    const skirt = `<path d="M25 82 H52 L59 108 Q38.5 113 18 108 Z" fill="${bc}" ${ol}/><path d="M30 86 l-4 20 M38.5 86 v22 M47 86 l4 20" stroke="rgba(0,0,0,.12)" stroke-width="1.5"/>`;
    const tc = ac === '#ffffff' || ac.toLowerCase() === bc.toLowerCase() ? mix(bc, -0.3) : ac;
    const legPats = bottom === 'tights' ? `<pattern id="${g('tights')}" patternUnits="userSpaceOnUse" width="7" height="6"><rect width="7" height="6" fill="#fbf8f2"/><rect y="3" width="7" height="3" fill="${tc}"/></pattern>`
      : bottom === 'pyjamas' ? `<pattern id="${g('pjb')}" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="${bc}"/><g fill="${mix(bc, isLight(bc) ? -0.3 : 0.5)}"><path d="${starPath(2, 2, 1.4, 0.6)}"/><path d="M6.6 4.6 a1.6 1.6 0 1 0 1 2.8 a1.2 1.2 0 0 1 -1 -2.8 Z"/></g></pattern>`
      : bottom === 'checked' ? `<pattern id="${g('chk')}" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="${bc}"/><rect width="3" height="3" fill="${mix(bc, isLight(bc) ? -0.45 : 0.55)}"/><rect x="3" y="3" width="3" height="3" fill="${mix(bc, isLight(bc) ? -0.45 : 0.55)}"/></pattern>`
      : bottom === 'tartan' ? `<pattern id="${g('tartan')}" patternUnits="userSpaceOnUse" width="10" height="10"><rect width="10" height="10" fill="${bc}"/><rect x="3" width="4" height="10" fill="${mix(bc, -0.28)}" opacity=".7"/><rect y="3" width="10" height="4" fill="${mix(bc, -0.28)}" opacity=".7"/><path d="M0 5 H10 M5 0 V10" stroke="${isLight(bc) ? '#c0504d' : '#f6d55c'}" stroke-width=".7"/></pattern>` : '';
    const garment = {
      skirt,
      tights: skirt,
      pleated: `<path d="M25 82 H52 L57.5 105 H19.5 Z" fill="${bc}" ${ol}/><path d="M29.5 85 l-3.6 20 M34 85 l-1.8 20 M38.5 85 v20 M43 85 l1.8 20 M47.5 85 l3.6 20" stroke="rgba(0,0,0,.14)" stroke-width="1.3"/><rect x="25" y="82" width="27" height="3.2" fill="${bcd}" ${ol}/>`,
      tartan: `<path d="M25 82 H52 L59 108 Q38.5 113 18 108 Z" fill="url(#${g('tartan')})" ${ol}/><path d="M48.6 92.6 v9" stroke="#c9c9c9" stroke-width="1.2" stroke-linecap="round"/><circle cx="48.6" cy="91.6" r="1.1" fill="none" stroke="#c9c9c9" stroke-width=".8"/>`,
      maxi: `<path d="M25 82 H52 L61 133 Q38.5 138 16 133 Z" fill="${bc}" ${ol}/><path d="M31 86 l-5 44 M38.5 86 v47 M46 86 l5 44" stroke="rgba(0,0,0,.12)" stroke-width="1.5"/><path d="M17 130 Q38.5 135 60 130" stroke="${mix(bc, 0.3)}" stroke-width="1.6" fill="none"/>`,
      tutu: `<path d="M24 82 H53 L64 98${scallop(13, 64, 98, 6, 4)} Z" fill="${mix(bc, 0.35)}" ${ol}/><path d="M25 82 H52 L60 93${scallop(17, 60, 93, 5, 3.5)} Z" fill="${bc}" ${ol}/>`,
      shorts: `<path d="M26 82 h25 l1.5 20 h-12 l-2 -8 l-2 8 h-12 Z" fill="${bc}" ${ol}/>`,
    }[bottom] || '';

    // torso
    const torso = ts === 'tank'
      ? `<path d="M26 52 C26 47.2 28 45 30.8 45 H46.2 C49 45 51 47.2 51 52 C51 60 50.4 66 50.5 72 C50.6 77 51 80 51.1 83.2 Q51.2 86 48.6 86 H28.4 Q25.8 86 25.9 83.2 C26 80 26.4 77 26.5 72 C26.6 66 26 60 26 52 Z" fill="${tf}" ${ol}/><path d="M30 45 q8.5 10 17 0 Z" fill="${skin}"/>`
      : `<path d="M24 53 C24 47.4 27.6 44 32.6 44 H44.4 C49.4 44 53 47.4 53 53 C53 59 52 65 52.1 70 C52.2 75 52.8 79 52.9 83.2 Q53 86 50.3 86 H26.7 Q24 86 24.1 83.2 C24.2 79 24.8 75 24.9 70 C25 65 24 59 24 53 Z" fill="${ts === 'labcoat' ? COAT : tf}" ${ol}/>`;
    const neckline = {
      tee: `<path d="M33 44.6 q5.5 4.2 11 0" stroke="${mix(top, -0.2)}" stroke-width="1.6" fill="none"/>`,
      long: `<path d="M33 44.6 q5.5 4.2 11 0" stroke="${mix(top, -0.2)}" stroke-width="1.6" fill="none"/>`,
      puff: `<path d="M38.5 45 c-2 4 -7 4 -7.5 0 Z M38.5 45 c2 4 7 4 7.5 0 Z" fill="#fbf8f2" ${ol}/>`,
      hoodie: `<path d="M30 44.5 q8.5 9 17 0" stroke="${mix(top, -0.18)}" stroke-width="3" fill="none"/><path d="M35 49 l-.8 9 M42 49 l.8 9" stroke="#fbf8f2" stroke-width="1.2" stroke-linecap="round"/><circle cx="34.2" cy="58.4" r="1" fill="#fbf8f2"/><circle cx="42.8" cy="58.4" r="1" fill="#fbf8f2"/><path d="M30 71 h17 l3 11 h-23 Z" fill="rgba(0,0,0,.1)"/>`,
      turtleneck: `<rect x="32.5" y="37.5" width="12" height="9" rx="3" fill="${mix(top, -0.08)}" ${ol}/><path d="M35 38.5 v7 M38.5 38.5 v7 M42 38.5 v7" stroke="rgba(0,0,0,.12)" stroke-width="1"/>`,
      jacket: `<path d="M34.5 44.5 L38.5 86 L42.5 44.5 Z" fill="#fbf8f2"/><path d="M33.5 44.5 l5 12 l-7 -2.5 Z M43.5 44.5 l-5 12 l7 -2.5 Z" fill="${mix(top, -0.18)}"/><path d="M38.5 56 V86" stroke="${mix(top, -0.25)}" stroke-width="1"/><circle cx="36" cy="66" r="1.1" fill="${mix(top, -0.3)}"/><circle cx="36" cy="75" r="1.1" fill="${mix(top, -0.3)}"/>`,
      dress: `<path d="M33 44.6 q5.5 4.2 11 0" stroke="${mix(top, -0.2)}" stroke-width="1.6" fill="none"/><path d="M24.5 76 h28" stroke="${mix(top, -0.15)}" stroke-width="2.4"/>`,
      shirt: `<path d="M38.5 50.5 V86" stroke="${mix(top, -0.22)}" stroke-width="1"/>${[58, 66, 74, 82].map((y) => `<circle cx="38.5" cy="${y}" r="1" fill="${mix(top, -0.3)}"/>`).join('')}<path d="M32.6 43.6 L38.5 50.5 L31 51.5 Z M44.4 43.6 L38.5 50.5 L46 51.5 Z" fill="${light ? mix(top, -0.06) : mix(top, 0.4)}" ${ol}/>`,
      sailor: `<path d="M27 44.6 H33 L38.5 56 L44 44.6 H50 C51 50 50 53 48 54.5 L38.5 61 L29 54.5 C27 53 26 50 27 44.6 Z" fill="${light ? '#3a4f8f' : '#fbf8f2'}" ${ol}/><path d="M29.4 47 H32 L38.5 59 L45 47 H47.6" stroke="${light ? '#fbf8f2' : '#3a4f8f'}" stroke-width="1.1" fill="none"/><path d="M36 57.4 l2.5 3.6 l2.5 -3.6 Z M37.6 60.4 l-2 5 M39.4 60.4 l2 5" fill="${ac}" stroke="${ac}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/>`,
      sweater: `<path d="M26 52 l3 3 l3 -3 l3 3 l3 -3 l3 3 l3 -3 l3 3 l3 -3 M26 73 l3 3 l3 -3 l3 3 l3 -3 l3 3 l3 -3 l3 3 l3 -3" stroke="${mix(top, light ? -0.14 : 0.22)}" stroke-width="1.1" fill="none"/><path d="M31.6 44.4 q6.9 5.4 13.8 0" stroke="${mix(top, -0.18)}" stroke-width="3" fill="none"/><path d="M24.6 80.4 h27.8 M24.4 83 h28.2" stroke="${mix(top, -0.14)}" stroke-width="1.2"/>`,
      cardigan: `<path d="M33 44.5 Q38.5 49 44 44.5 L41.6 86 H35.4 Z" fill="${light ? mix(top, -0.35) : '#fbf8f2'}"/><path d="M33 44.5 L35.4 86 M44 44.5 L41.6 86" stroke="${mix(top, -0.25)}" stroke-width="1.2"/>${[56, 65, 74].map((y) => `<circle cx="${r1(32 + (y - 44.5) * 0.058)}" cy="${y}" r="1.1" fill="${mix(top, -0.35)}"/>`).join('')}<path d="M26.6 72 h5.6 v4.6 h-5.6 Z M44.8 72 h5.6 v4.6 h-5.6 Z" fill="${mix(top, -0.1)}" ${ol}/>`,
      raincoat: `<path d="M38.5 50 V104" stroke="${mix(top, -0.25)}" stroke-width="1.1"/>${[60, 70, 90].map((y) => `<rect x="34.4" y="${y}" width="2.8" height="1.3" rx=".6" fill="${mix(top, -0.4)}"/><rect x="39.8" y="${y}" width="2.8" height="1.3" rx=".6" fill="${mix(top, -0.4)}"/>`).join('')}<rect x="24.4" y="78" width="28.2" height="3.6" rx="1.2" fill="${mix(top, -0.15)}"/><path d="M31 43.6 L38.5 50 L36 54 L29.6 47 Z M46 43.6 L38.5 50 L41 54 L47.4 47 Z" fill="${mix(top, -0.1)}" ${ol}/>`,
      vest: `<path d="M33 44.4 L38.5 62 L44 44.4 Z" fill="${SHIRT}" ${ol}/><path d="M33.6 43.6 L38.5 49.4 L32.4 50.4 Z M43.4 43.6 L38.5 49.4 L44.6 50.4 Z" fill="${SHIRT}" ${ol}/><path d="M38.5 62 V86" stroke="${mix(top, -0.25)}" stroke-width="1"/>${[66, 72, 78].map((y) => `<circle cx="40.2" cy="${y}" r="1.1" fill="#e9d27a" stroke="rgba(0,0,0,.25)" stroke-width=".4"/>`).join('')}<path d="M27.4 66 h6 M43.6 66 h6" stroke="${mix(top, -0.25)}" stroke-width="1.2" stroke-linecap="round"/><path d="M24.4 82 L31 86 M52.6 82 L46 86" stroke="${mix(top, -0.2)}" stroke-width="1"/>`,
      pirate: `<path d="M34 44.5 L38.5 49 L43 44.5 L41.8 86 H35.2 Z" fill="${SHIRT}"/><path d="M38.5 49 q-1.6 2 0 4 q-1.6 2 0 4 q-1.6 2 0 4 q-1.6 2 0 4" stroke="rgba(60,40,30,.3)" stroke-width=".8" fill="none"/><path d="M34 44.5 L35.2 86 M43 44.5 L41.8 86" stroke="${mix(top, -0.3)}" stroke-width="1.2"/><path d="M33 44.5 l3 9 l-5.6 -1 Z M44 44.5 l-3 9 l5.6 -1 Z" fill="${mix(top, -0.2)}"/>${[58, 66, 74].map((y) => `<circle cx="32" cy="${y}" r="1.2" fill="#e9c24a" stroke="#a5842a" stroke-width=".4"/><circle cx="45" cy="${y}" r="1.2" fill="#e9c24a" stroke="#a5842a" stroke-width=".4"/>`).join('')}<rect x="24.4" y="76.6" width="28.2" height="4" fill="#3b2f2a"/><rect x="36.3" y="76" width="4.4" height="5.2" rx=".6" fill="none" stroke="#e9c24a" stroke-width="1"/>`,
      smock: `<path d="M33 44.6 q5.5 4.2 11 0" stroke="${mix(top, -0.2)}" stroke-width="1.6" fill="none"/><g transform="translate(38.5 48.4)"><path d="M0 0 L-6.4 -3.6 L-6 4 Z M0 0 L6.4 -3.6 L6 4 Z M-.6 .6 L-3 9 L-.6 8 Z M.6 .6 L3 9 L.6 8 Z" fill="${ac}" stroke="${acd}" stroke-width=".8" stroke-linejoin="round"/><circle r="1.8" fill="${ac}" stroke="${acd}" stroke-width=".8"/></g><path d="M30 60 q1.6 -.6 2 1 q1.2 .8 0 1.8 q-.4 1.4 -1.8 .6 q-1.6 0 -1.2 -1.4 q-.6 -1.4 1 -2 Z" fill="${PAINT[0]}"/><circle cx="46" cy="68" r="1.8" fill="${PAINT[1]}"/><circle cx="48" cy="66" r=".6" fill="${PAINT[1]}"/><circle cx="34" cy="74" r="1.3" fill="${PAINT[2]}"/><circle cx="44" cy="57.4" r="1" fill="${PAINT[3]}"/><rect x="42" y="74" width="7.4" height="6.6" rx="1" fill="${mix(top, -0.1)}" ${ol}/><path d="M44.6 74.4 l-1.6 -6" stroke="#c9894a" stroke-width="1.4" stroke-linecap="round"/><path d="M42.6 67.6 l.4 -2 l.8 1.8 Z" fill="${PAINT[1]}"/>`,
      chef: `<rect x="32.4" y="40.6" width="12.2" height="5.4" rx="2" fill="${mix(top, -0.06)}" ${ol}/><path d="M44.5 46 Q47 60 46.4 86" stroke="${mix(top, -0.2)}" stroke-width="1.1" fill="none"/>${[54, 62, 70, 78].map((y) => `<circle cx="34" cy="${y}" r="1.2" fill="${mix(top, -0.3)}"/><circle cx="43" cy="${y}" r="1.2" fill="${mix(top, -0.3)}"/>`).join('')}`,
      labcoat: `<path d="M33.4 44.4 L38.5 60 L43.6 44.4 Z" fill="${tf}"/><path d="M33.4 44.4 L38.5 60 L34 57 L30.6 46 Z M43.6 44.4 L38.5 60 L43 57 L46.4 46 Z" fill="${COAT}" ${ol}/><path d="M38.5 60 V86" stroke="rgba(60,40,30,.25)" stroke-width="1"/>${[66, 76].map((y) => `<circle cx="40.4" cy="${y}" r="1" fill="#c9ced3"/>`).join('')}<rect x="43.6" y="52" width="6.4" height="6.4" rx="1" fill="none" stroke="rgba(60,40,30,.25)" stroke-width=".8"/><path d="M45.4 52.6 V49.4" stroke="${ac === '#ffffff' ? '#4f8fd6' : ac}" stroke-width="1.4" stroke-linecap="round"/><path d="M26.6 72 h7 v6 h-7 Z M43.4 72 h7 v6 h-7 Z" fill="none" stroke="rgba(60,40,30,.25)" stroke-width=".8"/>`,
      pyjamas: `<path d="M38.5 53.6 V86" stroke="${mix(top, -0.22)}" stroke-width="1"/>${[58, 65, 72, 79].map((y) => `<circle cx="40.2" cy="${y}" r="1.2" fill="${ac}" stroke="${acd}" stroke-width=".4"/>`).join('')}<path d="M27.4 55 h7 v6.4 h-7 Z" fill="${tf}" ${ol}/><path d="M27.4 55 h7" stroke="${ac}" stroke-width="1.4"/><path d="M33.2 44.4 L38.5 53.6 L43.8 44.4 Z" fill="${mix(top, -0.12)}"/><path d="M33.2 44.4 L38.5 53.6 L33.4 52 L29.2 46.2 Z M43.8 44.4 L38.5 53.6 L43.6 52 L47.8 46.2 Z" fill="${tf}" stroke="${ac}" stroke-width="1.1" stroke-linejoin="round"/>`,
      nightie: `<path d="M32 44.4 q6.5 5 13 0" stroke="#fbf8f2" stroke-width="2.2" fill="none" stroke-linecap="round"/><g transform="translate(38.5 49)"><path d="M0 0 L-3.6 -2.2 L-3.6 2.2 Z M0 0 L3.6 -2.2 L3.6 2.2 Z" fill="${ac}" stroke="${acd}" stroke-width=".6" stroke-linejoin="round"/><circle r="1.1" fill="${ac}"/></g>`,
      onesie: `<path d="M38.5 44.6 V86" stroke="${mix(top, -0.25)}" stroke-width="1.1"/><rect x="37.6" y="46" width="1.8" height="3" rx=".6" fill="#c9ced3"/><path d="M31 60 Q38.5 56 46 60 Q47 74 38.5 80 Q30 74 31 60 Z" fill="${mix(top, 0.35)}" opacity=".85"/><path d="M33 44.6 q5.5 4.2 11 0" stroke="${mix(top, -0.2)}" stroke-width="1.6" fill="none"/>`,
      robe: `<path d="M32.4 44.4 L38.5 54 L44.6 44.4" stroke="${ac}" stroke-width="2" fill="none"/><path d="M38.5 54 V76" stroke="${mix(top, -0.2)}" stroke-width="1"/><path d="M24.6 75.6 Q38.5 79 52.4 75.6" stroke="${ac}" stroke-width="2" fill="none"/><path d="M46 77.6 l1 8 M48 77.2 l1.6 7" stroke="${ac}" stroke-width="1.3" stroke-linecap="round"/><circle cx="47" cy="86.2" r="1.3" fill="${ac}"/><circle cx="49.7" cy="84.6" r="1.3" fill="${ac}"/>`,
      gown: `<path d="M31 45.4 q3.75 3.6 7.5 0 q3.75 3.6 7.5 0" stroke="${mix(top, -0.2)}" stroke-width="1.6" fill="none"/><rect x="24.4" y="72.6" width="28.2" height="4.6" rx="1.6" fill="${ac}" stroke="${acd}" stroke-width=".7"/><g transform="translate(46 75)"><path d="M0 0 L-4.4 -3 L-4.4 3 Z M0 0 L4.4 -3 L4.4 3 Z" fill="${ac}" stroke="${acd}" stroke-width=".7" stroke-linejoin="round"/><circle r="1.5" fill="${ac}" stroke="${acd}" stroke-width=".7"/></g>`,
    }[ts] || '';
    const dressSkirt = {
      dress: `<path d="M25 76 H52 L62 112${scallop(15, 62, 112, 4, 3)} Z" fill="${tf}" ${ol}/><path d="M31 80 l-5 28 M38.5 80 v31 M46 80 l5 28" stroke="rgba(0,0,0,.1)" stroke-width="1.4"/>`,
      gown: `<path d="M25 76 H52 L66 136${scallop(11, 66, 136, 6, 3.4)} Z" fill="${tf}" ${ol}/><path d="M31 80 l-9 52 M38.5 80 v58 M46 80 l9 52" stroke="rgba(0,0,0,.1)" stroke-width="1.4"/><path d="M13 131 Q38.5 137 64 131" stroke="${mix(top, 0.35)}" stroke-width="1.8" fill="none"/>`,
      raincoat: `<path d="M24.5 76 H52.5 L56 105 Q38.5 107 21 105 Z" fill="${tf}" ${ol}/><path d="M27 92 h6 M44 92 h6" stroke="${mix(top, -0.25)}" stroke-width="1.2" stroke-linecap="round"/>`,
      pirate: `<path d="M24.5 76 H35.2 L33 108 Q26 109 19.6 106 Z M52.5 76 H41.8 L44 108 Q51 109 57.4 106 Z" fill="${tf}" ${ol}/><path d="M20 105.2 Q26.4 108 33 107 M44 107 Q50.6 108 57 105.2" stroke="${ac}" stroke-width="1.6" fill="none"/>`,
      smock: `<path d="M24.5 76 H52.5 L56 96 Q38.5 99 21 96 Z" fill="${tf}" ${ol}/><circle cx="28" cy="90" r="1.5" fill="${PAINT[2]}"/><circle cx="50" cy="93" r="1.1" fill="${PAINT[0]}"/>`,
      labcoat: `<path d="M24.5 76 H52.5 L54.6 110 H22.4 Z" fill="${COAT}" ${ol}/><path d="M38.5 78 V110" stroke="rgba(60,40,30,.25)" stroke-width="1"/><path d="M25.6 106 H51.4" stroke="rgba(60,40,30,.12)" stroke-width="1"/>`,
      nightie: `<path d="M24.5 76 H52.5 L59 118 Q38.5 122 18 118 Z" fill="${tf}" ${ol}/><path d="M18 118 Q38.5 122 59 118 L60.4 123${scallop(16.6, 60.4, 123, 7, 2.6)} Z" fill="#fbf8f2" ${ol}/><path d="M31 80 l-4 36 M38.5 80 v40 M46 80 l4 36" stroke="rgba(0,0,0,.08)" stroke-width="1.3"/>`,
      robe: `<path d="M24.5 76 H52.5 L60 136 Q38.5 140 17 136 Z" fill="${tf}" ${ol}/><path d="M38.5 78 V138" stroke="rgba(0,0,0,.1)" stroke-width="1.4"/><path d="M17.6 134 Q38.5 138.6 59.4 134" stroke="${ac}" stroke-width="2.2" fill="none"/>`,
    }[ts] || '';
    const showMotif = motif && !NO_MOTIF.has(ts) && bottom !== 'overalls';
    const bib = bottom === 'overalls' && !['raincoat', 'labcoat', 'pirate'].includes(ts)
      ? `<path d="M30 61 h17 v25 h-17 Z" fill="${bc}" ${ol}/><path d="M31 62 L28.5 45.5 M46 62 L48.5 45.5" stroke="${bc}" stroke-width="3" stroke-linecap="round"/><circle cx="31.6" cy="63.6" r="1.2" fill="#e9d27a"/><circle cx="45.4" cy="63.6" r="1.2" fill="#e9d27a"/><rect x="34" y="68" width="9" height="7" rx="1.5" fill="${bcd}"/>`
      : '';
    const hood = ts === 'hoodie' ? `<path d="M23.5 42 C21 26 56 26 53.5 42 L50 50 H27 Z" fill="${tf}" ${ol}/>`
      : ts === 'onesie' ? `<path d="M23 44 C19 30 58 30 54 44 L50 50 H27 Z" fill="${tf}" ${ol}/><path d="M22.6 37 L19.6 27.4 L28 32 Z M54.4 37 L57.4 27.4 L49 32 Z" fill="${tf}" ${ol} stroke-linejoin="round"/><path d="M22.8 34.4 L21.6 30 L25.2 32 Z M54.2 34.4 L55.4 30 L51.8 32 Z" fill="#f6b6c4"/>${L.back === 'none' ? `<path d="M46 84 C58 92 66 86 66 76 C66 70 69 66 72 68" stroke="${mix(top, -0.3)}" stroke-width="5.4" fill="none" stroke-linecap="round"/><path d="M46 84 C58 92 66 86 66 76 C66 70 69 66 72 68" stroke="${top}" stroke-width="3.8" fill="none" stroke-linecap="round"/>` : ''}` : '';

    // head and face
    const hair = HAIR[L.hair] || HAIR.pony;
    const hideTop = HAT_HIDES_TOP.has(L.hat);
    const face = L.face;
    const eye = (cx) => `<circle cx="${cx}" cy="28" r="1.9" fill="#2a1d17"/><circle cx="${cx + 0.6}" cy="27.3" r=".55" fill="#fff"/>`;
    const lid = (cx, d) => `<path d="M${cx - 2.2} 28 q2.2 ${d} 4.4 0" stroke="#2a1d17" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
    const eyes = {
      sleepy: lid(33, 1.8) + lid(44, 1.8),
      wink: eye(33) + lid(44, -2),
      surprised: '<circle cx="33" cy="28" r="2.4" fill="#2a1d17"/><circle cx="44" cy="28" r="2.4" fill="#2a1d17"/><circle cx="33.8" cy="27.2" r=".75" fill="#fff"/><circle cx="44.8" cy="27.2" r=".75" fill="#fff"/>',
    }[face] || eye(33) + eye(44);
    const brow = { surprised: 'M30.6 22.4 q2.4 -1.8 4.8 0 M41.6 22.4 q2.4 -1.8 4.8 0', smirk: 'M30.6 24 q2.4 -1.3 4.8 0 M41.6 23 q2.4 -1.9 4.8 -.4', sleepy: 'M30.6 24.4 q2.4 -.8 4.8 0 M41.6 24.4 q2.4 -.8 4.8 0' }[face] || 'M30.6 24 q2.4 -1.3 4.8 0 M41.6 24 q2.4 -1.3 4.8 0';
    const brows = `<path d="${brow}" stroke="${mix(hc, -0.2)}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
    const blush = face === 'rosy' || face === 'clown'
      ? '<circle cx="30" cy="33" r="3.4" fill="#f07a7a" opacity=".6"/><circle cx="47" cy="33" r="3.4" fill="#f07a7a" opacity=".6"/>'
      : '<circle cx="30" cy="33" r="2.6" fill="#f08a8a" opacity=".45"/><circle cx="47" cy="33" r="2.6" fill="#f08a8a" opacity=".45"/>';
    const smile = '<path d="M35 34 q3.5 3 7 0" stroke="#8a4b3a" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    const mouth = {
      grin: '<path d="M34 33.4 q4.5 5.6 9 0 Z" fill="#8a3b33"/><path d="M36 35.6 q2.5 1.6 5 0 q-2.5 -1.4 -5 0 Z" fill="#f08a8a"/>',
      tongue: `${smile}<path d="M37 35.5 q1.5 3.8 3 0 Z" fill="#f07a8a" stroke="#8a4b3a" stroke-width=".6"/>`,
      smirk: '<path d="M35.4 35.2 q3.6 1.6 7 -1.8" stroke="#8a4b3a" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
      surprised: '<ellipse cx="38.5" cy="35.3" rx="1.8" ry="2.3" fill="#8a3b33"/>',
      sleepy: '<path d="M36.4 34.6 q2.1 1.6 4.2 0" stroke="#8a4b3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
      whiskers: '<path d="M36 33.8 q1.25 1.6 2.5 0 q1.25 1.6 2.5 0" stroke="#8a4b3a" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
      moustache: `<path d="M35.6 36 q2.9 2 5.8 0" stroke="#8a4b3a" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M38.5 32.6 c-1.4 -1.4 -4.2 -1.4 -5.4 .2 c-.8 1 -2 1 -2.6 0 c.4 2.4 3.4 3.4 5.6 1.8 c1 -.7 1.8 -.8 2.4 -1.2 c.6 .4 1.4 .5 2.4 1.2 c2.2 1.6 5.2 .6 5.6 -1.8 c-.6 1 -1.8 1 -2.6 0 c-1.2 -1.6 -4 -1.6 -5.4 -.2 Z" fill="${mix(hc, -0.15)}"/>`,
      clown: '<path d="M33 33 q5.5 6.4 11 0 Z" fill="#8a3b33"/><path d="M35.6 35.4 q2.9 1.8 5.8 0 q-2.9 -1.4 -5.8 0 Z" fill="#f08a8a"/><path d="M32 33.4 q6.5 8 13 0" stroke="#e0453a" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>',
    }[face] || smile;
    const extra = {
      freckles: '<g fill="#b9774f" opacity=".75"><circle cx="29.4" cy="31.4" r=".55"/><circle cx="31" cy="33" r=".55"/><circle cx="32.4" cy="31.5" r=".55"/><circle cx="46.6" cy="31.4" r=".55"/><circle cx="45" cy="33" r=".55"/><circle cx="43.6" cy="31.5" r=".55"/></g>',
      beard: `<path d="M24.8 28.6 C24.6 40 30.6 47.6 38.5 47.6 C46.4 47.6 52.4 40 52.2 28.6 C50.6 33.6 47 35.4 43.6 34.8 Q38.5 38.4 33.4 34.8 C30 35.4 26.4 33.6 24.8 28.6 Z" fill="${mix(hc, -0.1)}" stroke="rgba(60,40,30,.25)" stroke-width=".7"/><path d="M32.6 33.6 q3 -1.8 5.9 -.4 q2.9 -1.4 5.9 .4 q-2.8 1.2 -5.9 .6 q-3.1 .6 -5.9 -.6 Z" fill="${mix(hc, -0.2)}"/><path d="M30 39 q1 2 .4 4 M47 39 q-1 2 -.4 4 M38.5 42 v3" stroke="${mix(hc, -0.3)}" stroke-width=".6" fill="none" opacity=".6"/>`,
      clown: '<circle cx="38.5" cy="31.4" r="3" fill="#e0453a" stroke="#a5242a" stroke-width=".7"/><circle cx="37.6" cy="30.4" r=".9" fill="#fff" opacity=".75"/><path d="M33 22.6 l0 2.4 M44 22.6 l0 2.4" stroke="#4f8fd6" stroke-width="1.2" stroke-linecap="round"/>',
      lashes: '<path d="M31.3 27.2 l-1.9 -1 M31.7 26.2 l-1.1 -1.6 M45.7 27.2 l1.9 -1 M45.3 26.2 l1.1 -1.6" stroke="#2a1d17" stroke-width=".9" stroke-linecap="round"/>',
      whiskers: '<path d="M30.2 32 l-5 -1.2 M30.2 33.5 h-5.4 M30.2 35 l-5 1.2 M46.8 32 l5 -1.2 M46.8 33.5 h5.4 M46.8 35 l5 1.2" stroke="#3b2f2a" stroke-width=".7" stroke-linecap="round" opacity=".75"/><path d="M37.1 30.9 h2.8 l-1.4 1.7 Z" fill="#f08a9a"/>',
    }[face] || '';
    const lens = (fn) => fn(33, -1) + fn(44, 1);
    const fr = mix(ac, -0.3);
    const glasses = {
      round: '<g fill="rgba(255,255,255,.25)" stroke="#3b2f2a" stroke-width="1.3"><circle cx="33" cy="28" r="4.3"/><circle cx="44" cy="28" r="4.3"/></g><path d="M37.3 27.6 h2.4 M28.7 27 l-4 -1 M48.3 27 l4 -1" stroke="#3b2f2a" stroke-width="1.2"/>',
      square: '<g fill="rgba(255,255,255,.25)" stroke="#2f3a4a" stroke-width="1.3"><rect x="28.4" y="24.6" width="9.2" height="7" rx="1.6"/><rect x="39.4" y="24.6" width="9.2" height="7" rx="1.6"/></g><path d="M37.6 27.4 h1.8 M28.4 27 l-4 -1 M48.6 27 l4 -1" stroke="#2f3a4a" stroke-width="1.2"/>',
      sunglasses: '<g fill="#2b2b38" stroke="#1d1d26" stroke-width="1"><path d="M28 25 h10 v3 q0 4.5 -5 4.5 q-5 0 -5 -4.5 Z"/><path d="M39 25 h10 v3 q0 4.5 -5 4.5 q-5 0 -5 -4.5 Z"/></g><path d="M38 26 h1 M28 26 l-4 -1 M49 26 l4 -1" stroke="#1d1d26" stroke-width="1.3"/><path d="M30 27 l2.4 -1.2 M41 27 l2.4 -1.2" stroke="#fff" stroke-opacity=".6" stroke-width="1" stroke-linecap="round"/>',
      hearts: `<g fill="${ac === '#ffffff' ? '#f28bb6' : ac}" stroke="rgba(40,25,15,.45)" stroke-width=".9"><path d="M33 32.5 c-4.5 -3 -6 -5.4 -4.4 -7.4 c1.3 -1.6 3.4 -1 4.4 .5 c1 -1.5 3.1 -2.1 4.4 -.5 c1.6 2 .1 4.4 -4.4 7.4 Z"/><path d="M44 32.5 c-4.5 -3 -6 -5.4 -4.4 -7.4 c1.3 -1.6 3.4 -1 4.4 .5 c1 -1.5 3.1 -2.1 4.4 -.5 c1.6 2 .1 4.4 -4.4 7.4 Z"/></g><path d="M37.4 26.4 h2.2 M28.6 26.4 l-4 -1 M48.4 26.4 l4 -1" stroke="#3b2f2a" stroke-width="1.1"/>`,
      cateye: `<g fill="rgba(255,255,255,.25)" stroke="${fr}" stroke-width="1.5" stroke-linejoin="round">${lens((cx, d) => `<path d="M${cx - 4.6} 25 H${cx + 4.6} Q${cx + 4.8} 31.4 ${cx} 31.4 Q${cx - 4.8} 31.4 ${cx - 4.6} 25 Z"/><path d="M${cx + d * 4.6} 25 l${d * 2.6} -2.4 l${-d * 0.4} 3.8 Z" fill="${fr}"/>`)}</g><path d="M37.6 26.2 h1.8 M28.4 26.6 l-4 -1 M48.6 26.6 l4 -1" stroke="${fr}" stroke-width="1.2"/>`,
      aviators: `<g fill="rgba(110,85,55,.78)" stroke="#c9a24a" stroke-width="1.1">${lens((cx, d) => `<path d="M${cx - 4.8} 25 H${cx + 4.8} Q${cx + 5 + d * 0.6} 32.6 ${cx + d * 0.8} 32.6 Q${cx - 5 + d * 0.6} 32.6 ${cx - 4.8} 25 Z"/>`)}</g><path d="M37.8 25.4 h1.4 M37.4 27.2 q1.1 -.9 2.2 0 M28.2 25.6 l-4 -1 M48.8 25.6 l4 -1" stroke="#c9a24a" stroke-width="1" fill="none"/><path d="M30 27 l2.4 -1.2 M41 27 l2.4 -1.2" stroke="#fff" stroke-opacity=".6" stroke-width="1" stroke-linecap="round"/>`,
      stars: `<g fill="${ac === '#ffffff' ? '#f6c94a' : ac}" stroke="rgba(40,25,15,.45)" stroke-width=".9" stroke-linejoin="round">${lens((cx) => `<path d="${starPath(cx, 28.4, 5.6, 2.8)}"/>`)}</g><path d="M37.8 27.2 h1.4 M28.2 26.8 l-4 -1 M48.8 26.8 l4 -1" stroke="#3b2f2a" stroke-width="1.1"/>`,
      goggles: `<path d="M23.4 27.8 H28.6 M48.4 27.8 H52.6" stroke="${ac}" stroke-width="2.4"/><g fill="rgba(160,215,240,.55)" stroke="${mix(ac, -0.15)}" stroke-width="1.9">${lens((cx) => `<ellipse cx="${cx}" cy="28" rx="4.4" ry="3.6"/>`)}</g><path d="M37.4 27.6 h2.2" stroke="${mix(ac, -0.15)}" stroke-width="1.6"/><path d="M30.8 26.6 l1.6 -.9 M41.8 26.6 l1.6 -.9" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`,
      monocle: '<circle cx="44" cy="28" r="4.6" fill="rgba(255,255,255,.25)" stroke="#c9a24a" stroke-width="1.3"/><path d="M48.2 30 q2.6 6 -1.4 12" stroke="#c9a24a" stroke-width=".8" fill="none" stroke-dasharray="1.4 .8"/>',
      sleepmask: `<path d="M24.4 26.6 H28 M49 26.6 H52.6" stroke="${ac === '#ffffff' ? '#c8b6e2' : ac}" stroke-width="1.8"/><path d="M27.6 24 Q33 21.6 38.5 24.6 Q44 21.6 49.4 24 Q51.6 28.8 47.8 31.8 Q43 33 38.5 30.4 Q34 33 29.2 31.8 Q25.4 28.8 27.6 24 Z" fill="${ac === '#ffffff' ? '#c8b6e2' : ac}" stroke="${ac === '#ffffff' ? '#9a86b8' : acd}" stroke-width=".9"/><g stroke="${isLight(ac) ? '#3b2f2a' : '#fff'}" stroke-width="1" fill="none" stroke-linecap="round"><path d="M30.6 27.6 q2.4 2 4.8 0 M41.6 27.6 q2.4 2 4.8 0 M31.6 28.8 l-.8 1.4 M33 29.3 v1.5 M34.4 28.8 l.8 1.4 M42.6 28.8 l-.8 1.4 M44 29.3 v1.5 M45.4 28.8 l.8 1.4"/></g>`,
      patch: '<path d="M41 25.4 Q33 18.6 24.2 20.4 M47.6 27 L52.2 26" stroke="#1d1d26" stroke-width="1.1" fill="none"/><ellipse cx="44" cy="28.4" rx="4.4" ry="3.9" fill="#2b2b38" stroke="#15151c" stroke-width=".8"/>',
      mask: `<path fill-rule="evenodd" d="M25.2 25.4 Q38.5 20.6 51.8 25.4 Q52.4 31.6 46.6 32.8 Q42 33 38.5 30 Q35 33 30.4 32.8 Q24.6 31.6 25.2 25.4 Z M30.3 28 a2.7 2.3 0 1 0 5.4 0 a2.7 2.3 0 1 0 -5.4 0 Z M41.3 28 a2.7 2.3 0 1 0 5.4 0 a2.7 2.3 0 1 0 -5.4 0 Z" fill="${ac === '#ffffff' ? '#3b3b3b' : ac}" stroke="rgba(40,25,15,.4)" stroke-width=".8"/><path d="M25.4 26.4 l-4 -2.6 M25.4 27.6 l-4 1.6" stroke="${ac === '#ffffff' ? '#3b3b3b' : ac}" stroke-width="1.6" stroke-linecap="round"/>`,
    }[L.glasses] || '';
    const hat = {
      bow: `<g transform="translate(47 13.5) rotate(18)"><path d="M0 0 L-7 -5 L-7 5 Z M0 0 L7 -5 L7 5 Z" fill="${ac}" stroke="${acd}" stroke-width=".9" stroke-linejoin="round"/><circle r="2.2" fill="${ac}" stroke="${acd}" stroke-width=".9"/></g>`,
      headband: `<path d="M24.6 24 C24 9 52 9 51.4 24" stroke="${ac}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M24.6 24 C24 9 52 9 51.4 24" stroke="${acd}" stroke-width=".8" fill="none" opacity=".5"/>`,
      flower: `<g fill="${ac}" stroke="${acd}" stroke-width=".7">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${r1(48 + 3.1 * Math.cos(a * Math.PI / 180))}" cy="${r1(15 + 3.1 * Math.sin(a * Math.PI / 180))}" r="2.6"/>`).join('')}</g><circle cx="48" cy="15" r="1.9" fill="#ffd166" stroke="#d9a33a" stroke-width=".6"/>`,
      clips: `<g fill="${ac}" stroke="${acd}" stroke-width=".7"><rect x="26.5" y="17" width="7" height="2.4" rx="1.2" transform="rotate(-28 30 18)"/><rect x="29.5" y="13.4" width="7" height="2.4" rx="1.2" transform="rotate(-18 33 14.6)"/></g>`,
      catears: `<path d="M24.6 22 C24 8 52 8 51.4 22" stroke="${ac}" stroke-width="2.4" fill="none" stroke-linecap="round"/><g fill="${ac}" stroke="${acd}" stroke-width=".8" stroke-linejoin="round"><path d="M25.5 15.5 L27 3.5 L34 10.5 Z"/><path d="M50.5 15.5 L49 3.5 L42 10.5 Z"/></g><path d="M27.4 12.6 L28.1 6.6 L31.6 10.2 Z M48.6 12.6 L47.9 6.6 L44.4 10.2 Z" fill="#f6b6c4"/>`,
      cap: `<path d="M23 22 C23 6 53 6 53 22 Z" fill="${ac}" stroke="${acd}" stroke-width="1"/><path d="M38 7.5 V22 M30 9.5 q-3 6 -2 12.5 M46 9.5 q3 6 2 12.5" stroke="${acd}" stroke-width=".8" fill="none" opacity=".6"/><path d="M45 20 C53 16.5 62 17.5 66 21.5 C58 23 51 23 45 22.5 Z" fill="${mix(ac, -0.1)}" stroke="${acd}" stroke-width="1"/><circle cx="38" cy="7.6" r="1.6" fill="${acd}"/>`,
      beanie: `<path d="M22.5 23 C22 4 54 4 53.5 23 Z" fill="${ac}" stroke="${acd}" stroke-width="1"/><path d="M30 8 v14 M34 6 v16 M38 5.4 v16.6 M42 6 v16 M46 8 v14" stroke="${acd}" stroke-width=".7" opacity=".45"/><rect x="21.5" y="18" width="33" height="6.4" rx="3.2" fill="${mix(ac, -0.12)}" stroke="${acd}" stroke-width="1"/><circle cx="38" cy="4.4" r="4" fill="${mix(ac, 0.45)}" stroke="${acd}" stroke-width=".8"/>`,
      sunhat: `<ellipse cx="38" cy="19.5" rx="26" ry="4.6" fill="#ecd394" stroke="#c9a65a" stroke-width="1"/><path d="M27 19 C27 5.5 49 5.5 49 19 Z" fill="#ecd394" stroke="#c9a65a" stroke-width="1"/><path d="M27.2 15 H48.8 V18.6 H27.2 Z" fill="${ac}"/><path d="M47 16 l6 5 l-1 -6 Z" fill="${ac}" stroke="${acd}" stroke-width=".6"/>`,
      hardhat: `<path d="M23 21 C23 5 53 5 53 21 Z" fill="#f6c94a" stroke="#c9961e" stroke-width="1"/><path d="M38 6 V20" stroke="#c9961e" stroke-width="2.4"/><rect x="19" y="19" width="38" height="5" rx="2.5" fill="#f2b830" stroke="#c9961e" stroke-width="1"/>`,
      crown: `<path d="M27.5 14.5 L27 4 L32.2 9 L38 2 L43.8 9 L49 4 L48.5 14.5 Z" fill="#f2c94c" stroke="#b8902a" stroke-width="1" stroke-linejoin="round"/><circle cx="38" cy="11" r="1.6" fill="${ac === '#ffd166' ? '#e0453a' : ac}"/><circle cx="31.5" cy="12" r="1.1" fill="#fff"/><circle cx="44.5" cy="12" r="1.1" fill="#fff"/>`,
      tiara: `<path d="M28 15.6 L29.6 9.6 L33 13 L38 5.8 L43 13 L46.4 9.6 L48 15.6 Q38 12.6 28 15.6 Z" fill="#e3e7ee" stroke="#9aa3ad" stroke-width=".9" stroke-linejoin="round"/><circle cx="38" cy="11" r="1.8" fill="${isLight(ac) && ac !== '#ffd166' ? '#4f8fd6' : ac}" stroke="#9aa3ad" stroke-width=".5"/><circle cx="29.6" cy="9.6" r=".9" fill="#fff"/><circle cx="46.4" cy="9.6" r=".9" fill="#fff"/><circle cx="38" cy="5.8" r=".9" fill="#fff"/>`,
      flowercrown: `<path d="M24.6 22 C24 9 52 9 51.4 22" stroke="#5aae7a" stroke-width="1.6" fill="none"/>${[[25.2, 19.6], [27.4, 14.4], [31.6, 11], [38, 9.8], [44.4, 11], [48.6, 14.4], [50.8, 19.6]].map(([x, y], i) => `<g fill="${[ac, '#fbfaf6', '#f6b8ca'][i % 3]}" stroke="rgba(60,40,30,.3)" stroke-width=".5">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${r1(x + 1.7 * Math.cos(a * Math.PI / 180))}" cy="${r1(y + 1.7 * Math.sin(a * Math.PI / 180))}" r="1.5"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="1" fill="#f6c94a"/>`).join('')}`,
      bunny: `<path d="M24.6 22 C24 8 52 8 51.4 22" stroke="${ac}" stroke-width="2.4" fill="none" stroke-linecap="round"/><g fill="${ac}" stroke="${acd}" stroke-width=".9"><ellipse cx="31" cy="7" rx="3.6" ry="7.4" transform="rotate(-14 31 13)"/><ellipse cx="45" cy="7" rx="3.6" ry="7.4" transform="rotate(14 45 13)"/></g><g fill="#f6b6c4"><ellipse cx="31" cy="7.4" rx="1.7" ry="5" transform="rotate(-14 31 13)"/><ellipse cx="45" cy="7.4" rx="1.7" ry="5" transform="rotate(14 45 13)"/></g>`,
      headphones: `<path d="M23 28 C21.5 5 54.5 5 53 28" stroke="#3b3b3b" stroke-width="2.6" fill="none"/><g fill="#3b3b3b"><rect x="24.6" y="24.6" width="2.6" height="8.8" rx="1.3"/><rect x="48.8" y="24.6" width="2.6" height="8.8" rx="1.3"/></g><g fill="${ac}" stroke="${acd}" stroke-width="1"><rect x="19.4" y="23" width="6.6" height="12" rx="3.3"/><rect x="50" y="23" width="6.6" height="12" rx="3.3"/></g>`,
      beret: `<g transform="rotate(-10 37 14)"><ellipse cx="37" cy="14" rx="16.5" ry="6.8" fill="${ac}" stroke="${acd}" stroke-width="1"/><path d="M23.4 17.6 Q37 21.4 50.6 17.6" stroke="${acd}" stroke-width="1.6" fill="none"/><path d="M37 7.4 l.6 -3" stroke="${acd}" stroke-width="1.6" stroke-linecap="round"/></g>`,
      party: `<g transform="rotate(14 40 15)"><path d="M32 15 L40 1.8 L48 15 Z" fill="${ac}" stroke="${acd}" stroke-width="1" stroke-linejoin="round"/><g fill="#fff" opacity=".85"><circle cx="38" cy="10" r="1.1"/><circle cx="42.6" cy="12.4" r="1.1"/><circle cx="40.6" cy="6.6" r=".9"/><circle cx="35.4" cy="13.4" r="1"/></g><circle cx="40" cy="2" r="2.3" fill="${mix(ac, 0.5)}" stroke="${acd}" stroke-width=".7"/></g>`,
      nightcap: `<defs><pattern id="${g('nc')}" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(35)"><rect width="7" height="7" fill="${ac}"/><rect width="3" height="7" fill="${mix(ac, isLight(ac) ? -0.18 : 0.45)}"/></pattern></defs><path d="M23.4 21 C22.6 8 34 1.6 44 3.6 C53 5.4 59.4 14 61 30 C57.6 25 54.6 21 51.6 18.6 L52.4 21 Z" fill="url(#${g('nc')})" stroke="${acd}" stroke-width="1" stroke-linejoin="round"/><path d="M22 18.4 Q38 14.6 54 18.4 L54.6 23 Q38 19.4 21.4 23 Z" fill="#fbfaf6" stroke="rgba(60,40,30,.25)" stroke-width=".8"/><circle cx="61" cy="31" r="3.4" fill="#fbfaf6" stroke="rgba(60,40,30,.25)" stroke-width=".8"/>`,
      santa: '<path d="M23.5 20 C23 7 34 2.5 44 4.5 C52 6 58 13 61 23 C58 19.5 55.5 17.5 52.6 16.5 L52.5 20 Z" fill="#d8343a" stroke="#a5242a" stroke-width="1" stroke-linejoin="round"/><rect x="21" y="17" width="34" height="6.4" rx="3.2" fill="#fbfaf6" stroke="rgba(60,40,30,.25)" stroke-width=".8"/><circle cx="61" cy="24" r="3.4" fill="#fbfaf6" stroke="rgba(60,40,30,.25)" stroke-width=".8"/>',
      witch: `<ellipse cx="38" cy="17.6" rx="23" ry="4" fill="#3b2f4a" stroke="#241b2e" stroke-width="1"/><path d="M28.5 17 C31 11 33 6 37 2 C39.5 -.2 43 .6 45.5 3.4 C42.5 3 41.2 4.6 42 7.4 L48 17 Z" fill="#3b2f4a" stroke="#241b2e" stroke-width="1" stroke-linejoin="round"/><path d="M29.6 14.4 Q38.5 12.4 47 14.4 L47.9 16.6 Q38.5 14.6 28.7 16.6 Z" fill="${ac}"/><rect x="36" y="13" width="4" height="3.4" rx=".6" fill="none" stroke="#f2c94c" stroke-width=".9"/>`,
      pirate: `<path d="M19 18.5 C22 9 30 4 38 4 C46 4 54 9 57 18.5 C50 15.5 26 15.5 19 18.5 Z" fill="#2b2b38" stroke="#15151c" stroke-width="1"/><path d="M21 17.2 C30 14.6 46 14.6 55 17.2" stroke="${ac}" stroke-width="1.6" fill="none"/><path d="M34.6 10.8 l6.8 3 M41.4 10.8 l-6.8 3" stroke="#fbfaf6" stroke-width="1.1" stroke-linecap="round"/><circle cx="38" cy="8.6" r="2.6" fill="#fbfaf6"/><circle cx="37" cy="8.4" r=".6" fill="#2b2b38"/><circle cx="39" cy="8.4" r=".6" fill="#2b2b38"/>`,
      wizard: `<ellipse cx="38" cy="17.8" rx="21" ry="3.8" fill="#3a4f8f" stroke="#26345f" stroke-width="1"/><path d="M27 17.4 Q33 8 37 1 Q40 -4 45 -3 Q42.4 -1 42.6 3 Q44 10 49.4 17.4 Z" fill="#3a4f8f" stroke="#26345f" stroke-width="1" stroke-linejoin="round"/><g fill="${ac === '#3b3b3b' ? '#f6d55c' : ac}"><path d="${starPath(38.6, 10, 2.6, 1.1)}"/><path d="${starPath(43.6, 14.2, 1.6, 0.7)}"/><path d="${starPath(32.4, 14.6, 1.4, 0.6)}"/><path d="M41 3.4 a2 2 0 1 0 1.6 3.4 a1.6 1.6 0 0 1 -1.6 -3.4 Z"/></g>`,
      cowboy: `<path d="M27.6 18.4 C26.6 9 28.4 4.6 33 5.4 Q38 8 43 5.4 C47.6 4.6 49.4 9 48.4 18.4 Z" fill="#a0683a" stroke="#6e4524" stroke-width="1"/><path d="M33 5.6 Q38 10 43 5.6" stroke="#6e4524" stroke-width=".9" fill="none"/><path d="M27.8 15 H48.2 V18 H27.8 Z" fill="${ac}"/><path d="M12.6 15.6 Q16.6 21.6 38 20.6 Q59.4 21.6 63.4 15.6 Q62.4 24 38 24.4 Q13.6 24 12.6 15.6 Z" fill="#b5784a" stroke="#6e4524" stroke-width="1" stroke-linejoin="round"/>`,
      chef: `<rect x="26" y="9" width="24" height="12" rx="1.6" fill="#fbfbf8" stroke="rgba(60,40,30,.3)" stroke-width="1"/><g fill="#fbfbf8" stroke="rgba(60,40,30,.3)" stroke-width="1"><circle cx="29.6" cy="6.4" r="6.6"/><circle cx="46.4" cy="6.4" r="6.6"/><circle cx="38" cy="2.6" r="7.6"/></g><rect x="26.8" y="7" width="22.4" height="6" fill="#fbfbf8"/><path d="M31 13 v7 M38 13 v7 M45 13 v7" stroke="rgba(60,40,30,.14)" stroke-width="1"/>`,
      sailorhat: `<g transform="rotate(-8 38 16)"><path d="M26 18 C26 7 50 7 50 18 Z" fill="#fbfbf8" stroke="rgba(60,40,30,.3)" stroke-width="1"/><path d="M38 8 V17 M32 9.6 Q30.6 13 30.8 17.4 M44 9.6 Q45.4 13 45.2 17.4" stroke="rgba(60,40,30,.12)" stroke-width=".8" fill="none"/><rect x="22.6" y="14.6" width="30.8" height="6" rx="3" fill="#fbfbf8" stroke="rgba(60,40,30,.3)" stroke-width="1"/><path d="M24 17.4 H52" stroke="${ac === '#ffffff' ? '#3a4f8f' : ac}" stroke-width="1.2"/></g>`,
      headscarf: `<path d="M23.4 23 C22.6 7.4 53.4 7.4 52.6 23 Q38 17.6 23.4 23 Z" fill="${ac}" stroke="${acd}" stroke-width="1"/><g fill="${isLight(ac) ? mix(ac, -0.4) : '#fbfaf6'}" opacity=".85"><circle cx="31" cy="13" r=".9"/><circle cx="38" cy="10.4" r=".9"/><circle cx="45" cy="13" r=".9"/><circle cx="34.6" cy="17" r=".8"/><circle cx="41.6" cy="16.6" r=".8"/></g><path d="M51.4 18.6 l7.4 2.6 l-1.6 6 Z M51.4 18.6 l6 -2.6 l1.6 4.4 Z" fill="${ac}" stroke="${acd}" stroke-width=".9" stroke-linejoin="round"/><circle cx="52" cy="19" r="2.2" fill="${mix(ac, -0.1)}" stroke="${acd}" stroke-width=".9"/>`,
      antennae: `<path d="M24.6 22 C24 9 52 9 51.4 22" stroke="#3b3b3b" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M31.4 12.2 Q29.6 5 24.6 2.4 M44.6 12.2 Q46.4 5 51.4 2.4" stroke="#3b3b3b" stroke-width="1.3" fill="none" stroke-linecap="round"/><g fill="${ac}" stroke="${acd}" stroke-width=".8"><circle cx="24.2" cy="2.2" r="2.8"/><circle cx="51.8" cy="2.2" r="2.8"/></g>`,
      halo: '<ellipse cx="38" cy="5.4" rx="11.4" ry="3.2" fill="none" stroke="rgba(255,226,130,.55)" stroke-width="4.4"/><ellipse cx="38" cy="5.4" rx="11.4" ry="3.2" fill="none" stroke="#f2c94c" stroke-width="2"/>',
      unicorn: `<path d="M24.6 22 C24 8 52 8 51.4 22" stroke="${ac}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M34.6 12.6 L38 1 L41.4 12.6 Z" fill="#f6d77a" stroke="#c9a24a" stroke-width=".9" stroke-linejoin="round"/><path d="M35.4 10 l5.4 -1.6 M36.3 6.9 l3.8 -1.2 M37.1 4 l2.2 -.7" stroke="#c9a24a" stroke-width=".8" stroke-linecap="round"/><g fill="#f6b8ca" stroke="rgba(60,40,30,.3)" stroke-width=".5"><circle cx="30" cy="12.6" r="2.2"/><circle cx="46" cy="12.6" r="2.2"/></g><circle cx="30" cy="12.6" r=".9" fill="#f6c94a"/><circle cx="46" cy="12.6" r=".9" fill="#f6c94a"/>`,
    }[L.hat] || '';
    const pearl = (t) => [r1((1 - t) ** 2 * 31.4 + 2 * (1 - t) * t * 38.5 + t * t * 45.6), r1((1 - t) ** 2 * 44.6 + 2 * (1 - t) * t * 54 + t * t * 44.6)];
    const neck = {
      scarf: `<path d="M42.5 45 l1 17 h5.4 l-1.6 -17 Z" fill="${ac}" stroke="${acd}" stroke-width=".9"/><path d="M43.6 54 h5 M43.9 57.6 h5" stroke="${mix(ac, -0.2)}" stroke-width="1.4"/><path d="M44 62 v2.4 M46 62 v2.4 M48 62 v2.4" stroke="${ac}" stroke-width="1" stroke-linecap="round"/><rect x="30" y="39.6" width="17" height="7.4" rx="3.7" fill="${ac}" stroke="${acd}" stroke-width=".9"/><path d="M33.5 40 v6.6 M43.5 40 v6.6" stroke="${mix(ac, -0.2)}" stroke-width="1.4"/>`,
      bandana: `<path d="M29.6 44 H47.4 L38.5 57 Z" fill="${ac}" stroke="${acd}" stroke-width=".9" stroke-linejoin="round"/><g fill="${isLight(ac) ? mix(ac, -0.4) : '#fbfaf6'}" opacity=".85"><circle cx="34" cy="46.6" r=".8"/><circle cx="38.5" cy="49.6" r=".8"/><circle cx="43" cy="46.6" r=".8"/><circle cx="38.5" cy="53.4" r=".7"/><circle cx="36" cy="51" r=".5"/><circle cx="41" cy="51" r=".5"/></g><rect x="30" y="41.8" width="17" height="3.4" rx="1.7" fill="${mix(ac, -0.1)}" stroke="${acd}" stroke-width=".8"/>`,
      necklace: `<path d="M31.4 44.4 Q38.5 54.6 45.6 44.4" stroke="#d9b44a" stroke-width=".9" fill="none"/><path d="M38.5 54.8 c-2.8 -1.8 -3.4 -3.4 -2.4 -4.6 c.8 -1 2 -.6 2.4 .3 c.4 -.9 1.6 -1.3 2.4 -.3 c1 1.2 .4 2.8 -2.4 4.6 Z" fill="${ac === '#ffffff' ? '#f28bb6' : ac}" stroke="#b8902a" stroke-width=".5"/>`,
      pearls: `<g fill="#fbfaf6" stroke="rgba(60,40,30,.35)" stroke-width=".5">${Array.from({ length: 11 }, (_, i) => { const [x, y] = pearl(i / 10); return `<circle cx="${x}" cy="${y}" r="1.15"/>`; }).join('')}</g>`,
      bowtie: `<g transform="translate(38.5 45.6)"><path d="M0 0 L-5.6 -3.4 L-5.6 3.4 Z M0 0 L5.6 -3.4 L5.6 3.4 Z" fill="${ac}" stroke="${acd}" stroke-width=".9" stroke-linejoin="round"/><rect x="-1.6" y="-1.8" width="3.2" height="3.6" rx="1" fill="${mix(ac, -0.12)}" stroke="${acd}" stroke-width=".8"/></g>`,
      tie: `<path d="M37.4 47.2 h2.2 l2.2 14.6 l-3.3 3.4 l-3.3 -3.4 Z" fill="${ac}" stroke="${acd}" stroke-width=".9" stroke-linejoin="round"/><path d="M37.2 52.2 l3.4 -1.8 M37.5 57.2 l3.6 -1.9" stroke="${mix(ac, -0.2)}" stroke-width="1"/><path d="M36.4 44.4 h4.2 l-.8 3.2 h-2.6 Z" fill="${mix(ac, -0.12)}" stroke="${acd}" stroke-width=".9" stroke-linejoin="round"/>`,
      bell: `<rect x="31" y="41.4" width="15" height="4" rx="2" fill="${ac}" stroke="${acd}" stroke-width=".8"/><circle cx="38.5" cy="48" r="2.6" fill="#f2c94c" stroke="#b8902a" stroke-width=".8"/><path d="M36.4 48.2 h4.2 M38.5 48.2 v2.2" stroke="#b8902a" stroke-width=".7"/><circle cx="37.6" cy="47.1" r=".6" fill="#fff" opacity=".7"/>`,
      ruff: `<ellipse cx="38.5" cy="44.6" rx="12.4" ry="5" fill="#fbfaf6" stroke="rgba(60,40,30,.35)" stroke-width=".7"/><g fill="#fbfaf6" stroke="rgba(60,40,30,.35)" stroke-width=".7">${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `<circle cx="${r1(38.5 + 12.4 * Math.cos(a))}" cy="${r1(44.6 + 5 * Math.sin(a))}" r="2.5"/>`; }).join('')}</g><ellipse cx="38.5" cy="44.6" rx="9" ry="3.2" fill="#fbfaf6"/><path d="M30 45.4 Q38.5 49.4 47 45.4" stroke="rgba(60,40,30,.2)" stroke-width=".8" fill="none"/>`,
      stethoscope: '<path d="M31.6 44 C29.4 52 30 61 33.4 65.4 M45.4 44 C47.8 51 47.4 56.6 44.8 59.6" stroke="#4f5a66" stroke-width="2.1" fill="none" stroke-linecap="round"/><circle cx="34" cy="67.6" r="3.2" fill="#c9ced3" stroke="#6a727a" stroke-width="1"/><circle cx="34" cy="67.6" r="1.6" fill="#e9edf0"/><circle cx="44.6" cy="60.6" r="1.4" fill="#6a727a"/>',
    }[L.neck] || '';
    const hairBackFill = mix(hc, -0.12);
    const ties = (hair.ties || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ac}" stroke="${acd}" stroke-width=".7"/>`).join('');

    // On your back: drawn behind the body; straps, clasps and the parrot go in front.
    const wing = (d, fill, stroke, extra = '') => `<g fill="${fill}" stroke="${stroke}" stroke-width=".9" stroke-linejoin="round"><path d="${d}"/>${extra}</g>`;
    const both = (inner) => inner + FLIPX(inner).replace('translate(76 0)', 'translate(77 0)');
    const back = {
      cape: `<path d="M27.6 44.6 Q38.5 41.4 49.4 44.6 L63 130 Q38.5 136 14 130 Z" fill="${ac}" stroke="${acd}" stroke-width="1"/><path d="M14.6 128 Q38.5 134 62.4 128" stroke="${acd}" stroke-width="1.2" fill="none"/>`,
      fairy: both(wing('M40 54 C46 40 62 28 68 34 C72 40 62 50 44 58 Z M42 60 C52 60 62 66 60 74 C56 80 48 72 42 62 Z', 'rgba(214,236,252,.7)', 'rgba(120,160,200,.75)', `<path d="M44 56 C52 48 60 40 66 36 M44 61 C50 64 55 68 58 72" stroke="${ac === '#ffffff' ? '#c8b6e2' : ac}" stroke-width=".9" fill="none" opacity=".8"/>`)),
      angel: both(wing('M44 54 C50 40 64 32 74 36 C76 40 72 42 70 43 C74 45 73 48 68 49 C71 52 69 55 64 55 C66 58 63 61 58 60 C55 64 49 64 45 60 Z', '#fbfbf8', 'rgba(110,120,140,.45)', '<path d="M50 52 C56 46 62 42 68 41 M50 56 C56 53 61 51 66 51 M49 59 C54 58 58 57 61 57" stroke="rgba(110,120,140,.35)" stroke-width=".8" fill="none"/>')),
      bat: both(wing('M44 52 L70 38 L72 47 Q67 47 66 54 Q61 51 58 58 Q54 53 49 60 Z', '#3b3550', '#241f33', '<path d="M46 54 L69 40 M58 46 L62 54" stroke="#5a5274" stroke-width=".8" fill="none"/>')),
      bee: both(wing('M44 48 C46 32 66 26 70 34 C74 42 60 50 46 52 Z M45 56 C54 54 64 58 62 64 C58 70 50 64 45 58 Z', 'rgba(232,245,255,.72)', 'rgba(110,140,170,.7)')),
      backpack: `<rect x="19.4" y="41" width="38.2" height="41" rx="8" fill="${ac}" stroke="${acd}" stroke-width="1"/><path d="M19.6 64 h3.6 M57.4 64 h-3.6" stroke="${acd}" stroke-width="1.2"/>`,
      tail: `<path d="M44 84 C58 90 66 82 64 70 C63 62 67 57 71 60" stroke="${acd}" stroke-width="5.6" fill="none" stroke-linecap="round"/><path d="M44 84 C58 90 66 82 64 70 C63 62 67 57 71 60" stroke="${ac}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M67.4 58.4 C69 57.6 70.4 58.4 71 60" stroke="${mix(ac, isLight(ac) ? -0.35 : 0.4)}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    }[L.back] || '';
    const backFront = {
      cape: `<path d="M29 46 Q38.5 50 48 46" stroke="${acd}" stroke-width="1.2" fill="none"/><circle cx="29" cy="46" r="1.9" fill="#e9c24a" stroke="#a5842a" stroke-width=".6"/><circle cx="48" cy="46" r="1.9" fill="#e9c24a" stroke="#a5842a" stroke-width=".6"/>`,
      backpack: `<path d="M29.4 45.4 Q28.4 60 27.4 72 M47.6 45.4 Q48.6 60 49.6 72" stroke="${mix(ac, -0.18)}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M29.4 45.4 Q28.4 60 27.4 72 M47.6 45.4 Q48.6 60 49.6 72" stroke="${acd}" stroke-width=".6" fill="none" stroke-dasharray="1.2 1"/>`,
      parrot: '<path d="M18.6 41.6 l-3.4 12 l2.8 -.6 l3.2 -10.4 Z" fill="#4f8fd6" stroke="#2f5f9e" stroke-width=".7"/><path d="M17 42.4 l-1 9 l2 -1 Z" fill="#f6d55c"/><ellipse cx="21" cy="38.4" rx="4.2" ry="6" fill="#e0453a" stroke="#a5242a" stroke-width=".8"/><path d="M18 37 q-1.6 5 1.6 8.4 q2.4 -3 1.6 -8.4 Z" fill="#5aae7a" stroke="#3a7a52" stroke-width=".6"/><circle cx="21.6" cy="31.6" r="3.6" fill="#e0453a" stroke="#a5242a" stroke-width=".8"/><path d="M24.4 30.4 q3 .4 2.6 3.4 q-.8 -1.2 -2.4 -1 Z" fill="#f6d55c" stroke="#b8902a" stroke-width=".6"/><circle cx="23" cy="31" r="1.2" fill="#fff"/><circle cx="23.3" cy="31" r=".6" fill="#2a1d17"/><path d="M19 44 l-.6 1.6 M22 44.4 l.4 1.6" stroke="#8a8a8a" stroke-width=".9" stroke-linecap="round"/>',
    }[L.back] || '';
    const right = { stand: [49.6, 50.4, 58, 63, 57, 78.6], reach: [49.6, 50.4, 55.6, 62.4, 65, 66], leash: [49.6, 50.4, 55.6, 66.6, 63, 72], wave: [49.6, 50.4, 64.6, 49.6, 60.4, 29.4], sneak: [49.6, 50.4, 57.6, 60.6, 67.6, 62] }[pose] || [49.6, 50.4, 58, 63, 57, 78.6];
    // In your hand: only when the right hand is free (standing or waving).
    const holdArt = {
      wand: `<path d="M0 4 L0 -16" stroke="#3b2f2a" stroke-width="1.8" stroke-linecap="round"/><path d="M0 -10 V-16" stroke="#fbfaf6" stroke-width="1.8"/><path d="${starPath(0, -20, 4.8, 2.1)}" fill="#f6d55c" stroke="#c9a24a" stroke-width=".8"/><g fill="${ac === '#ffd166' ? '#f28bb6' : ac}"><circle cx="-5.4" cy="-25" r=".9"/><circle cx="5" cy="-26" r=".7"/><circle cx="6.2" cy="-17" r=".8"/></g>`,
      sword: '<path d="M-1.6 -4 L-1.6 -23 L0 -26 L1.6 -23 L1.6 -4 Z" fill="#dfe5ea" stroke="#8a949c" stroke-width=".8"/><path d="M0 -6 V-22" stroke="#fff" stroke-width=".7"/><rect x="-5.4" y="-5.4" width="10.8" height="2.6" rx="1.2" fill="#c9a24a" stroke="#8f6f1e" stroke-width=".6"/><rect x="-1.3" y="-3" width="2.6" height="7.6" rx="1" fill="#7a4f26"/><circle cy="5.4" r="1.6" fill="#c9a24a"/>',
      brush: `<path d="M0 6 L0 -15" stroke="#c9894a" stroke-width="2.2" stroke-linecap="round"/><rect x="-1.5" y="-19.4" width="3" height="4.4" fill="#c0c6cc" stroke="#7a828a" stroke-width=".5"/><path d="M-1.7 -19.4 Q-2.2 -23.6 0 -27 Q2.2 -23.6 1.7 -19.4 Z" fill="${ac === '#ffffff' ? '#e0453a' : ac}" stroke="rgba(40,25,15,.4)" stroke-width=".6"/>`,
      spoon: '<path d="M0 6 L0 -13" stroke="#c9894a" stroke-width="2.4" stroke-linecap="round"/><ellipse cy="-17.4" rx="3.6" ry="5" fill="#d9a25e" stroke="#a0683a" stroke-width=".9"/><ellipse cx="-.8" cy="-18.4" rx="1.2" ry="2.4" fill="#fff" opacity=".35"/>',
      telescope: '<g transform="rotate(-12)"><rect x="-2.4" y="-6" width="4.8" height="11" rx="1" fill="#7a4f26" stroke="#4f3218" stroke-width=".6"/><rect x="-3" y="-15" width="6" height="9.4" fill="#c9a24a" stroke="#8f6f1e" stroke-width=".6"/><rect x="-3.6" y="-25" width="7.2" height="10.4" rx="1" fill="#7a4f26" stroke="#4f3218" stroke-width=".6"/><rect x="-4" y="-26.4" width="8" height="2.6" rx="1" fill="#c9a24a" stroke="#8f6f1e" stroke-width=".6"/></g>',
      mic: `<rect x="-1.7" y="-11" width="3.4" height="14" rx="1.5" fill="#3b3b3b"/><rect x="-2.4" y="-12.4" width="4.8" height="2.2" rx=".8" fill="${ac === '#ffffff' ? '#e0453a' : ac}"/><circle cy="-16.4" r="4.2" fill="#c0c6cc" stroke="#7a828a" stroke-width=".8"/><path d="M-3.4 -17.4 h6.8 M-3.4 -15.2 h6.8 M-1.4 -20 v7.4 M1.4 -20 v7.4" stroke="#8a929a" stroke-width=".5"/>`,
      bouquet: `<path d="M0 4 L-4.6 -12 M0 4 L0 -15 M0 4 L4.6 -12 M0 4 L-2 -8 M0 4 L2.6 -7" stroke="#5aae7a" stroke-width="1.2" stroke-linecap="round"/>${[[-4.6, -13, ac === '#ffffff' ? '#e0453a' : ac], [0, -16, '#f6b8ca'], [4.6, -13, '#fbfaf6'], [-2.2, -9, '#f6d55c'], [2.8, -8.4, '#c8b6e2']].map(([x, y, c]) => `<g fill="${c}" stroke="rgba(60,40,30,.3)" stroke-width=".5">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${r1(x + 1.6 * Math.cos(a * Math.PI / 180))}" cy="${r1(y + 1.6 * Math.sin(a * Math.PI / 180))}" r="1.5"/>`).join('')}</g><circle cx="${x}" cy="${y}" r=".9" fill="#f6c94a"/>`).join('')}<path d="M-5 -3 L0 6 L5 -3 Z" fill="#fbfaf6" stroke="rgba(60,40,30,.3)" stroke-width=".7"/>`,
      lollipop: `<path d="M0 5 L0 -13" stroke="#fbfaf6" stroke-width="1.8" stroke-linecap="round"/><path d="M0 5 L0 -13" stroke="rgba(60,40,30,.25)" stroke-width=".4"/><circle cy="-18.6" r="6.2" fill="${ac === '#ffffff' ? '#f28bb6' : ac}" stroke="${ac === '#ffffff' ? '#c95a8a' : acd}" stroke-width=".9"/><path d="M0 -18.6 m-.8 .4 a1.4 1.4 0 0 1 2.4 -1.4 a2.6 2.6 0 0 1 -1.6 4.4 a3.8 3.8 0 0 1 -3.4 -5 a5 5 0 0 1 7.6 -1.6" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".9"/>`,
      teddy: `<g stroke="#7a4f26" stroke-width=".8"><circle cx="-4.4" cy="2.4" r="2.2" fill="#b07a4a"/><circle cx="4.4" cy="2.4" r="2.2" fill="#b07a4a"/><ellipse cy="16" rx="6" ry="7" fill="#b07a4a"/><circle cx="-5.4" cy="12.6" r="2.2" fill="#b07a4a"/><circle cx="5.4" cy="12.6" r="2.2" fill="#b07a4a"/><circle cx="-3.4" cy="22" r="2.4" fill="#b07a4a"/><circle cx="3.4" cy="22" r="2.4" fill="#b07a4a"/><circle cy="6.4" r="5.4" fill="#b07a4a"/></g><ellipse cy="8" rx="2.4" ry="1.8" fill="#e2c09a"/><circle cy="7.2" r=".8" fill="#2a1d17"/><circle cx="-2" cy="5" r=".7" fill="#2a1d17"/><circle cx="2" cy="5" r=".7" fill="#2a1d17"/><path d="M0 11.4 L-3.2 9.6 L-3.2 13.2 Z M0 11.4 L3.2 9.6 L3.2 13.2 Z" fill="${ac}" stroke="${acd}" stroke-width=".5"/>`,
      balloon: `<path d="M0 0 Q-3 -8 1 ${pose === 'wave' ? -10 : -16}" stroke="#9aa3ad" stroke-width=".8" fill="none"/><g transform="translate(1.6 ${pose === 'wave' ? -18 : -24})"><path d="M-1.2 7.6 L0 6 L1.2 7.6 Z" fill="${acd}"/><ellipse rx="6.4" ry="7.8" fill="${ac === '#ffffff' ? '#e0453a' : ac}" stroke="${ac === '#ffffff' ? '#a5242a' : acd}" stroke-width=".9"/><ellipse cx="-2.4" cy="-3" rx="1.4" ry="2.4" fill="#fff" opacity=".45"/></g>`,
    }[L.hold] || '';
    const held = holdArt && (pose === 'stand' || pose === 'wave') ? (() => {
      const [hx, hy] = curve(right).hand;
      const turn = L.hold === 'teddy' || L.hold === 'balloon' ? 0 : pose === 'wave' ? 24 : 20;
      return `<g transform="translate(${hx} ${hy}) rotate(${turn}) scale(${pose === 'wave' ? 1 : 1.25})">${holdArt}</g>${fist(hx, hy)}`;
    })() : '';
    const left = pose === 'sneak' ? [28, 50, 40, 64.6, 58, 66] : [27.4, 50.4, 19, 63, 20, 78.6];
    // Sneaking leans the whole body forward. Things on your back go behind the legs too, so a cape never covers them.
    const lean = (part) => (pose === 'sneak' ? `<g transform="rotate(14 38 96) translate(0 8)">${part}</g>` : part);
    const body = `
      ${hood}
      <g fill="${hairBackFill}">${hair.back || ''}</g>
      ${pose === 'sneak' ? arm(left) : ''}
      <rect x="35" y="36" width="7" height="10" ${sk}/>
      ${dressSkirt}
      ${torso}${neckline}${showMotif ? motif : ''}${bib}${neck}${L.back === 'parrot' ? '' : backFront}
      ${pose === 'sneak' ? '' : arm(left)}
      <circle cx="24.6" cy="29" r="3" ${sk}/><circle cx="51.4" cy="29" r="3" ${sk}/>
      <circle cx="38" cy="27" r="14" fill="url(#${g('skin')})" stroke="rgba(90,50,30,.35)" stroke-width="1.2"/>
      ${brows}${eyes}${blush}${extra}${mouth}${glasses}
      <g fill="url(#${g('hair')})">${hideTop ? '' : hair.top || ''}${hair.front}</g>
      ${hair.band && !hideTop ? `<g fill="${ac}">${hair.band}</g>` : ''}${ties}
      ${L.back === 'parrot' ? backFront : ''}
      ${hat}
      ${arm(right, !!held)}${held}`;
    return `<defs>${RG(g('skin'), [[0, mix(skin, 0.12)], [1, skin]], 0.42, 0.38, 0.62)}${LG(g('top'), [[0, top], [1, mix(top, -0.1)]])}${LG(g('hair'), [[0, mix(hc, 0.18)], [1, mix(hc, -0.06)]])}${pat}${legPats}${SHADOW(g('sh'))}</defs>
      ${view === 'full' ? shade(g('sh'), 40, 145, 22, 4) : ''}
      ${lean(back)}
      ${legs}${garment}
      ${lean(body)}`;
  });
}

// ---- small extra icons ---------------------------------------------------------
export const ANGER = svg('0 0 24 24', '<path d="M9 3 v5 a1 1 0 0 1 -1 1 H3 M15 3 v5 a1 1 0 0 0 1 1 h5 M9 21 v-5 a1 1 0 0 0 -1 -1 H3 M15 21 v-5 a1 1 0 0 1 1 -1 h5" stroke="#e0453a" stroke-width="2.8" fill="none" stroke-linecap="round"/>');
export const BROKEN_HEART = svg('0 0 24 24', '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6l-1.5 4 2.5 2-1.5 3 1.5 3.6z" fill="#e8577a"/><path d="M13 7.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10l1-3.6-1.5-3 2.5-2z" fill="#c9405f"/>');
export const CLOCK_ICON = svg('0 0 24 24', '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
export const SCOOP = svg('0 0 70 40', '<path d="M4 20 H34" stroke="#5aa2d8" stroke-width="6" stroke-linecap="round"/><path d="M34 8 h26 a6 6 0 0 1 6 6 v12 a6 6 0 0 1 -6 6 h-26 Z" fill="#7dbbe6" stroke="#3f7fb0" stroke-width="2"/><path d="M42 12 v16 M50 12 v16 M58 12 v16" stroke="#3f7fb0" stroke-width="1.6"/>');

// ---- bathroom -------------------------------------------------------------------
export const BATHTUB = paint('0 0 300 160', (g) => `
  <defs>${LG(g('t'), [[0, '#ffffff'], [1, '#d9e2ea']])}${LG(g('w'), [[0, '#cdeaf7'], [1, '#9fd0ea']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 150, 154, 140, 6)}
  <path d="M232 30 v-14 a10 10 0 0 1 20 0" stroke="#b9c4cc" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="252" cy="20" r="3" fill="#9aa6af"/>
  <path d="M18 40 H282 C282 100 250 130 200 130 H100 C50 130 18 100 18 40 Z" fill="url(#${g('t')})" ${S}/>
  <rect x="10" y="32" width="280" height="14" rx="7" fill="#f4f7fa" ${S}/>
  <path d="M30 48 H270" stroke="#9fd0ea" stroke-width="3" opacity=".6"/>
  <path d="M60 128 l-10 22 M240 128 l10 22" stroke="#c9a44a" stroke-width="7" stroke-linecap="round"/>
  <g class="duckie"><path d="M210 30 c0 -10 16 -10 16 0 c8 0 10 8 2 10 h-18 c-6 0 -6 -10 0 -10 Z" fill="#f6c94a" stroke="#c99526" stroke-width="1.2"/><path d="M224 24 l6 1 l-6 2 Z" fill="#f08a3c"/><circle cx="220" cy="23" r="1.2" fill="#222"/></g>
  <path d="M40 60 C40 100 70 116 110 116" stroke="#fff" stroke-opacity=".8" stroke-width="5" fill="none" stroke-linecap="round"/>`);

export const SINK = paint('0 0 150 200', (g) => `
  <defs>${LG(g('c'), [[0, '#b9d6cf'], [1, '#86aea4']])}${LG(g('b'), [[0, '#ffffff'], [1, '#dbe4ea']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 75, 196, 70, 5)}
  <rect x="12" y="72" width="126" height="122" rx="6" fill="url(#${g('c')})" ${S}/>
  <rect x="20" y="84" width="52" height="100" rx="4" fill="none" stroke="#5f8a80" stroke-width="2"/><rect x="78" y="84" width="52" height="100" rx="4" fill="none" stroke="#5f8a80" stroke-width="2"/>
  <circle cx="64" cy="134" r="3" fill="#e9eef2"/><circle cx="86" cy="134" r="3" fill="#e9eef2"/>
  <path d="M4 56 H146 L140 76 H10 Z" fill="url(#${g('b')})" ${S}/>
  <ellipse cx="75" cy="60" rx="48" ry="8" fill="#c9d6de"/>
  <path d="M75 56 V36 h16" stroke="#b9c4cc" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="66" cy="44" r="4" fill="#9aa6af"/>
  <g class="drip"><path d="M91 44 c-2 4 -2 6 0 7 c2 -1 2 -3 0 -7 Z" fill="#7cc0e4"/></g>
  <rect x="112" y="44" width="10" height="14" rx="3" fill="#f08a9a" ${S}/><rect x="126" y="46" width="8" height="12" rx="3" fill="#8cc084" ${S}/>`);

export const MIRROR = paint('0 0 110 130', (g) => `
  <defs>${LG(g('m'), [[0, '#eaf6fb'], [1, '#bcdbe8']], 1, 1)}</defs>
  <ellipse cx="55" cy="65" rx="50" ry="60" fill="#c9a44a" ${S}/>
  <ellipse cx="55" cy="65" rx="43" ry="53" fill="url(#${g('m')})"/>
  <path d="M30 40 l20 -16 M28 58 l34 -28" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>`);

export const PAPER = svg('0 0 60 70', `<path d="M8 10 h44" stroke="#9aa6af" stroke-width="4" stroke-linecap="round"/><path d="M12 10 v8 M48 10 v8" stroke="#9aa6af" stroke-width="3"/>
  <rect x="14" y="16" width="32" height="26" rx="13" fill="#fbfbf8" stroke="rgba(60,40,30,.35)" stroke-width="1.5"/><ellipse cx="30" cy="29" rx="5" ry="5" fill="#d8d0c3"/>
  <path class="tail" d="M40 40 v26" stroke="#fbfbf8" stroke-width="10"/><path d="M35 50 h10 M35 60 h10" stroke="#e6e0d4" stroke-width="1"/>`);
export const PAPER_TRAIL = svg('0 0 260 40', `<path d="M4 30 C40 4 70 40 110 22 C150 6 170 36 210 24 C230 18 246 26 256 30" stroke="#fbfbf8" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M4 30 C40 4 70 40 110 22 C150 6 170 36 210 24 C230 18 246 26 256 30" stroke="rgba(60,40,30,.25)" stroke-width="16" fill="none" stroke-linecap="round" opacity=".35"/>`);

export function litterSVG(level) {
  return paint('0 0 150 80', (g) => `
    <defs>${LG(g('b'), [[0, '#a7c8e6'], [1, '#6f9bc4']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 75, 76, 72, 5)}
    <path d="M8 26 H142 L134 72 H16 Z" fill="url(#${g('b')})" ${S}/>
    <path d="M14 30 H136" stroke="#e8dcc0" stroke-width="7" stroke-linecap="round"/>
    <path d="M16 28 q8 -4 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" stroke="#d6c69e" stroke-width="2" fill="none"/>
    ${level >= 1 ? '<ellipse cx="44" cy="28" rx="7" ry="3.5" fill="#b49a6a"/>' : ''}${level >= 2 ? '<ellipse cx="92" cy="27" rx="8" ry="4" fill="#a88d5c"/>' : ''}
    ${level >= 3 ? '<ellipse cx="68" cy="29" rx="6" ry="3" fill="#9c8150"/><ellipse cx="116" cy="28" rx="6" ry="3" fill="#a88d5c"/>' : ''}
    ${level >= 4 ? '<g class="stink" stroke="#8fa86a" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M50 18 c-6 -6 6 -10 0 -16"/><path d="M78 16 c-6 -6 6 -10 0 -16"/><path d="M106 18 c-6 -6 6 -10 0 -16"/></g>' : ''}
    <path d="M20 40 H130" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>`);
}

export const WASHER = paint('0 0 130 160', (g) => `
  <defs>${LG(g('b'), [[0, '#ffffff'], [1, '#d7dee5']])}${RG(g('d'), [[0, '#d6eefb'], [0.7, '#9cc7e6'], [1, '#6d9cc0']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 65, 156, 62, 5)}
  <rect x="6" y="6" width="118" height="148" rx="8" fill="url(#${g('b')})" ${S}/>
  <path d="M6 32 H124" stroke="${O}" stroke-width="1.5"/>
  <rect x="14" y="14" width="30" height="10" rx="3" fill="#cfd8df"/><circle cx="100" cy="19" r="7" fill="#e9eef2" ${S}/><circle cx="82" cy="19" r="3" fill="#8cc084"/>
  <circle cx="65" cy="92" r="40" fill="#cfd8df" ${S}/>
  <g class="drum"><circle cx="65" cy="92" r="32" fill="url(#${g('d')})"/><path d="M45 100 q10 -16 22 -4 q12 10 20 -4" stroke="#f08a9a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M50 82 q8 -8 16 0" stroke="#f2c14e" stroke-width="5" fill="none" stroke-linecap="round"/></g>
  <path d="M44 72 q10 -10 22 -10" stroke="#fff" stroke-opacity=".8" stroke-width="4" fill="none" stroke-linecap="round"/>`);

export const TOWELS = svg('0 0 100 90', `<path d="M6 10 h88" stroke="#b9c4cc" stroke-width="5" stroke-linecap="round"/><rect x="14" y="10" width="34" height="70" rx="4" fill="#f08a9a" stroke="rgba(60,40,30,.3)" stroke-width="1.5"/><path d="M14 66 h34" stroke="#fff" stroke-width="3"/><rect x="52" y="10" width="34" height="56" rx="4" fill="#8cc6c0" stroke="rgba(60,40,30,.3)" stroke-width="1.5"/><path d="M52 54 h34" stroke="#fff" stroke-width="3"/>`);

// ---- garden ---------------------------------------------------------------------
export const FENCE = svg('0 0 1000 130', `${Array.from({ length: 34 }, (_, i) => `<path d="M${6 + i * 30} 128 V22 l11 -12 l11 12 V128 Z" fill="#f4ead6" stroke="rgba(90,60,30,.35)" stroke-width="1.5"/>`).join('')}<rect x="0" y="44" width="1000" height="10" fill="#e6d7b8" stroke="rgba(90,60,30,.3)" stroke-width="1.2"/><rect x="0" y="96" width="1000" height="10" fill="#e6d7b8" stroke="rgba(90,60,30,.3)" stroke-width="1.2"/>`, 'fence');

export const GATE = paint('0 0 170 140', (g) => `
  <defs>${LG(g('w'), [[0, '#d9b98a'], [1, '#a77d4e']])}</defs>
  <rect x="4" y="10" width="14" height="128" rx="3" fill="#8b5a2b" ${S}/><rect x="152" y="10" width="14" height="128" rx="3" fill="#8b5a2b" ${S}/>
  <circle cx="11" cy="10" r="8" fill="#a0703f" ${S}/><circle cx="159" cy="10" r="8" fill="#a0703f" ${S}/>
  ${Array.from({ length: 7 }, (_, i) => `<rect x="${22 + i * 19}" y="${26 - Math.sin((i / 6) * Math.PI) * 12}" width="14" height="${108 + Math.sin((i / 6) * Math.PI) * 12}" rx="3" fill="url(#${g('w')})" ${S}/>`).join('')}
  <path d="M20 50 H150 M20 108 H150" stroke="#7a5233" stroke-width="7"/><path d="M24 104 L146 54" stroke="#7a5233" stroke-width="6"/>
  <circle cx="140" cy="80" r="4" fill="#3b2f2a"/>`);

// Painted when shown, so it follows the season.
export const GARDEN_TREE = { toString: () => { const sn = season(); return paint('0 0 230 340', (g) => `
  <defs>${RG(g('c'), CANOPY[sn] || CANOPY.summer, 0.4, 0.35, 0.7)}${LG(g('tr'), [[0, '#8b5a2b'], [1, '#6a4020']], 1, 0)}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 110, 334, 90, 7)}
  <path d="M92 334 C98 260 96 200 88 160 L112 150 C118 200 120 260 128 334 Z" fill="url(#${g('tr')})" ${S}/>
  <path d="M104 180 C130 170 150 150 168 136" stroke="#7a4f26" stroke-width="12" stroke-linecap="round" fill="none"/>
  ${sn === 'winter' ? `<path d="M100 160 C90 130 70 110 40 96 M104 156 C104 120 110 80 106 20 M110 150 C130 120 160 100 196 92 M60 106 l-20 -28 M78 116 l-8 -40 M106 70 l-26 -30 M108 52 l22 -30 M150 104 l14 -36 M176 96 l18 -16" stroke="#7a4f26" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M40 94 q12 -2 24 6 M42 78 q-4 -2 -6 2 M68 76 q4 -4 6 0 M80 40 q6 -4 10 2 M104 20 q4 -4 6 2 M128 22 q6 -2 6 4 M162 68 q6 -4 6 2 M190 80 q6 -2 8 2 M176 94 q10 -4 20 -2" stroke="#fbfdff" stroke-width="5" stroke-linecap="round" fill="none"/>`
    : `<circle cx="60" cy="110" r="52" fill="url(#${g('c')})"/><circle cx="160" cy="100" r="56" fill="url(#${g('c')})"/><circle cx="110" cy="62" r="62" fill="url(#${g('c')})" ${S}/>
  <circle cx="90" cy="40" r="12" fill="#fff" opacity=".18"/>
  ${sn === 'spring' ? `<g fill="${BLOSSOM}" stroke="#e79ab6" stroke-width="1">${[[70, 90], [140, 70], [170, 120], [104, 110], [60, 128], [124, 40], [90, 64], [150, 96], [40, 104], [186, 98], [112, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g>`
    : sn === 'autumn' ? '<g fill="#e8933a"><ellipse cx="60" cy="328" rx="7" ry="3"/><ellipse cx="160" cy="330" rx="7" ry="3" fill="#c9572a"/><ellipse cx="190" cy="326" rx="6" ry="2.6" fill="#f2c14e"/></g>'
      : '<g fill="#e2574c"><circle cx="70" cy="90" r="5"/><circle cx="140" cy="70" r="5"/><circle cx="170" cy="120" r="5"/><circle cx="104" cy="110" r="5"/></g>'}`}
  <path d="M158 136 v26" stroke="#6b4a32" stroke-width="1.8"/>
  <path d="M142 162 h32 l-4 26 h-24 Z" fill="#f4ead6" ${S}/><path d="M138 162 l20 -12 l20 12 Z" fill="#c0504d" ${S}/>${sn === 'winter' ? '<path d="M138 162 l20 -12 l20 12 l-3 1.6 l-17 -10 l-17 10 Z" fill="#fbfdff"/>' : ''}<path d="M146 176 h24" stroke="#c9a44a" stroke-width="4"/>
  <g class="bird b1"><path d="M136 156 c0 -8 12 -10 16 -2 l6 -2 l-4 5 c0 6 -8 8 -14 6 Z" fill="#4f8fd6" stroke="#2f5f9f" stroke-width="1"/><circle cx="146" cy="152" r="1.3" fill="#111"/><path d="M152 154 l5 0" stroke="#f2a541" stroke-width="2"/></g>
  <g class="bird b2"><path d="M60 64 c0 -8 12 -10 16 -2 l6 -2 l-4 5 c0 6 -8 8 -14 6 Z" fill="#e86f5c" stroke="#a5402f" stroke-width="1"/><circle cx="70" cy="60" r="1.3" fill="#111"/><path d="M76 62 l5 0" stroke="#f2a541" stroke-width="2"/></g>`); } };

export const FLOWER_BED = { toString: () => { const sn = season(); return paint('0 0 230 90', (g) => `
  <defs>${LG(g('s'), [[0, '#8a5a3a'], [1, '#5f3a22']])}</defs>
  <path d="M6 70 Q115 46 224 70 L220 86 H10 Z" fill="url(#${g('s')})" ${S}/>
  ${sn === 'winter' ? '<path d="M8 70 Q30 56 56 64 Q84 52 116 62 Q150 50 180 62 Q204 54 222 68 L220 74 H10 Z" fill="#fbfdff" stroke="#dbe6ee" stroke-width="1.5"/><g fill="#fbfdff" stroke="#9ab7a0" stroke-width="1"><path d="M70 60 q-2 -10 2 -14 q4 4 -2 14 Z"/><path d="M150 56 q-2 -10 2 -14 q4 4 -2 14 Z"/></g><path d="M72 60 v-14 M152 56 v-14" stroke="#4d8a4a" stroke-width="2"/>' : ''}
  ${Array.from({ length: sn === 'winter' ? 0 : 9 }, (_, i) => { const x = 20 + i * 24, h = 26 + ((i * 37) % 22); const c = (sn === 'autumn' ? ['#e8873a', '#f2c14e', '#c0392b', '#b5651d', '#f6d77a'] : ['#e86f8c', '#f2c14e', '#9a6ad0', '#f08a3c', '#fff'])[i % 5]; return `<path d="M${x} 70 V${70 - h}" stroke="#4d8a4a" stroke-width="3"/><path d="M${x} ${70 - h * 0.5} q-8 -4 -10 -10 q8 0 10 8" fill="#5fa35a"/><g fill="${c}"><circle cx="${x - 5}" cy="${70 - h}" r="5"/><circle cx="${x + 5}" cy="${70 - h}" r="5"/><circle cx="${x}" cy="${65 - h}" r="5"/><circle cx="${x}" cy="${75 - h}" r="5"/></g><circle cx="${x}" cy="${70 - h}" r="3.5" fill="#f6d77a"/>`; }).join('')}
  ${sn === 'winter' || sn === 'autumn' ? '' : `<g class="butterfly"><path d="M150 18 c-8 -10 -16 -2 -10 4 c-6 6 2 12 10 2 c8 10 16 4 10 -2 c6 -6 -2 -14 -10 -4 Z" fill="#f2a541" stroke="#a5652a" stroke-width="1"/></g>`}`); } };

export const BIRDBATH = paint('0 0 100 130', (g) => `
  <defs>${LG(g('s'), [[0, '#e3ddd2'], [1, '#b9b1a3']], 1, 0)}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 50, 126, 34, 4)}
  <path d="M30 126 h40 l-6 -12 H36 Z" fill="url(#${g('s')})" ${S}/>
  <path d="M42 114 C40 90 46 70 44 56 h12 C54 70 60 90 58 114 Z" fill="url(#${g('s')})" ${S}/>
  <path d="M6 44 Q50 76 94 44 Z" fill="url(#${g('s')})" ${S}/>
  <ellipse cx="50" cy="45" rx="42" ry="7" fill="#9fd0ea" stroke="${O}" stroke-width="1.5"/>
  <path d="M30 44 q8 -3 16 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`);

export const PATIO = svg('0 0 260 40', `${[[6, 6, 70], [82, 4, 80], [168, 7, 84], [30, 22, 74], [110, 22, 70], [186, 24, 66]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="14" rx="6" fill="#d9cfbf" stroke="rgba(90,70,50,.3)" stroke-width="1.5"/>`).join('')}`);

FURNITURE['furn-swing'] = () => paint('0 0 240 170', (g) => `
  <defs>${LG(g('h'), [[0, '#f2a541'], [1, '#d1792c']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 120, 166, 112, 6)}
  <path d="M10 166 L40 20 M230 166 L200 20 M40 20 H200" stroke="#8b5a2b" stroke-width="8" stroke-linecap="round" fill="none"/>
  <path d="M60 22 L74 92 M180 22 L166 92" stroke="#6b4a32" stroke-width="2"/>
  <path d="M70 90 Q120 138 170 90 Q120 112 70 90 Z" fill="url(#${g('h')})" ${S}/>
  <path d="M84 96 Q120 124 156 96" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none"/>`);

// ---- the lake ------------------------------------------------------------------
BUILDINGS.lake = paint('0 0 150 100', (g) => `
  <defs>${RG(g('w'), [[0, '#bfe6f7'], [0.7, '#7cc0e4'], [1, '#5aa4d0']], 0.45, 0.4, 0.6)}</defs>
  <ellipse cx="75" cy="56" rx="72" ry="40" fill="#d8c59a"/>
  <ellipse cx="75" cy="53" rx="66" ry="35" fill="url(#${g('w')})"/>
  <path d="M30 48 q10 -4 20 0 M86 66 q10 -4 20 0 M64 36 q8 -3 16 0" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M96 40 h40 M100 40 v10 M112 40 v10 M124 40 v10" stroke="#8b5a2b" stroke-width="4" stroke-linecap="round"/>
  <g class="map-duck"><path d="M40 62 c0 -6 10 -6 10 0 c6 0 8 6 0 7 h-12 c-4 0 -4 -7 2 -7 Z" fill="#fff" stroke="#888" stroke-width="1"/><circle cx="46" cy="58" r="3.5" fill="#3d8a4a"/><path d="M49 58 l4 1 l-4 1.5 Z" fill="#f2a541"/></g>
  <path d="M8 54 v-16 M13 52 v-20 M138 64 v-14 M143 62 v-18" stroke="#4d8a4a" stroke-width="2.5" stroke-linecap="round"/>
  <ellipse cx="13" cy="32" rx="2.5" ry="6" fill="#8b5a2b"/><ellipse cx="143" cy="44" rx="2.5" ry="6" fill="#8b5a2b"/>`);

export const DOCK = paint('0 0 360 120', (g) => `
  <defs>${LG(g('w'), [[0, '#c99a64'], [1, '#8f6436']])}</defs>
  <path d="M40 60 v54 M120 60 v54 M200 60 v54 M300 60 v54" stroke="#6b4a2a" stroke-width="12"/>
  <path d="M0 44 H360 L352 66 H8 Z" fill="url(#${g('w')})" ${S}/>
  <path d="${Array.from({ length: 12 }, (_, i) => `M${30 + i * 28} 44 l-2 22`).join(' ')}" stroke="#7a5233" stroke-width="1.5" opacity=".6"/>
  <path d="M340 44 v-24" stroke="#6b4a2a" stroke-width="8" stroke-linecap="round"/>`);

export const REEDS = svg('0 0 140 150', `${Array.from({ length: 9 }, (_, i) => { const x = 10 + i * 15, h = 70 + ((i * 29) % 50); return `<path d="M${x} 150 Q${x + 6} ${150 - h / 2} ${x + (i % 2 ? 8 : -6)} ${150 - h}" stroke="#4d8a4a" stroke-width="4" fill="none" stroke-linecap="round"/>${i % 3 === 0 ? `<ellipse cx="${x + (i % 2 ? 8 : -6)}" cy="${150 - h + 12}" rx="4" ry="12" fill="#8b5a2b"/>` : ''}`; }).join('')}`, 'reeds');

// A mallard drake floating: tail up, brown chest, white collar, green head, blue patch on the wing.
export const DUCK = svg('0 0 80 56', `  <ellipse cx="39" cy="50.6" rx="33" ry="3.6" fill="#fff" opacity=".35"/>
  <path d="M7.4 30.6 C11 31.4 15.6 32.2 19.6 32 C27 25.6 47 24.2 58.6 29.6 C65.4 33 67.6 40.6 64.4 45.4 C61 49.6 51 50.4 40 50.4 C28.6 50.4 16.6 48.6 12.4 43 C9.6 39 7.6 34.6 7.4 30.6 Z" fill="#ece8df" stroke="#8f887c" stroke-width="1.3"/>
  <path d="M12.8 43.4 C20 47.6 34 48.4 44 48.2 C54 48 60.6 47 63.4 45.4 C60 49.6 51 50.4 40 50.4 C28.6 50.4 17 48.8 12.8 43.4 Z" fill="#d2cbbd"/>
  <path d="M56.4 29 C63.6 31.8 67.6 38.8 65 44.6 C61.4 46.6 57 44.6 55 40.2 C53.2 36 53.4 31 56.4 29 Z" fill="#8a5636" stroke="#6a3f26" stroke-width="1"/>
  <path d="M22.6 34.6 C29 27.8 46 27.6 54.4 33.4 C50.6 40.4 40.6 43.6 30.4 42.6 C26 42 22.4 38.8 22.6 34.6 Z" fill="#b9ad9a" stroke="#8a7f6c" stroke-width="1"/>
  <path d="M28 36.6 C33 35 40 35 46 36.4 M30 39.4 C35 38.4 41 38.4 46.6 39.4" stroke="#8a7f6c" stroke-width=".8" fill="none" stroke-linecap="round"/>
  <path d="M25.4 38.4 L33 39.8 L32.2 42.4 L25 41 Z" fill="#3a5fb0" stroke="#fff" stroke-width=".8"/>
  <path d="M14.6 31.6 C13.4 28.4 15 25.8 17.8 26.6 C19.2 27 19.2 28.8 17.8 29" stroke="#2a2a2a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M7.4 30.6 L4.6 27.6 L10.6 29.6 Z" fill="#2a2a2a"/>
  <path d="M54.6 31.6 C54 24.4 56 19.6 58.4 17 L68.6 17.6 C68.8 22 66.8 26.6 64.4 30.6 C61 31.6 57.6 31.8 54.6 31.6 Z" fill="#2f8a55" stroke="#1d5235" stroke-width="1.1"/>
  <circle cx="63" cy="14.6" r="8.6" fill="#2f8a55" stroke="#1d5235" stroke-width="1.2"/>
  <path d="M55.6 27.4 C59.2 28.6 63.2 28.4 66 26.8" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M69.6 13.4 C73.8 13.2 77.8 14.8 78.6 16.6 C78.2 18.4 74 19 69.8 18.6 C68.6 17 68.6 14.8 69.6 13.4 Z" fill="#f2b33a" stroke="#c98a20" stroke-width="1"/>
  <path d="M70 16.2 C73 16.4 75.6 16.6 78.2 16.8" stroke="#c98a20" stroke-width=".7" fill="none"/>
  <circle cx="65.4" cy="12.2" r="1.6" fill="#141414"/><circle cx="65.9" cy="11.7" r=".5" fill="#fff"/>
  <path d="M58 10.6 C60.4 8 64.6 7.6 67.2 9.4" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".35"/>`);
export const FISH = svg('0 0 60 30', '<path d="M4 15 c10 -14 30 -14 40 0 c-10 14 -30 14 -40 0 Z M44 15 l14 -10 v20 Z" fill="#7fb3d5" stroke="#3f7fb0" stroke-width="1.5"/><circle cx="14" cy="13" r="2" fill="#111"/><path d="M20 8 q4 7 0 14" stroke="#3f7fb0" stroke-width="1.2" fill="none"/>');
// A frog sitting face on: folded back legs, a pale belly, bulging eyes on top.
export const FROG = svg('0 0 50 36', `  <ellipse cx="10" cy="27.4" rx="8.6" ry="6.2" fill="#74c05a" stroke="#3d7a3d" stroke-width="1.2"/><ellipse cx="40" cy="27.4" rx="8.6" ry="6.2" fill="#74c05a" stroke="#3d7a3d" stroke-width="1.2"/>
  <path d="M25 9.4 C35.4 9.4 41.4 16.6 40.6 24 C39.8 30.6 33.4 34 25 34 C16.6 34 10.2 30.6 9.4 24 C8.6 16.6 14.6 9.4 25 9.4 Z" fill="#74c05a" stroke="#3d7a3d" stroke-width="1.3"/>
  <ellipse cx="25" cy="27.6" rx="9.4" ry="5.6" fill="#d3ecaa"/><path d="M15 14 C18 11.4 22 10.6 25 10.8" stroke="#a6dc86" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <g fill="#4a8f3e" opacity=".55"><circle cx="7" cy="25" r="1.4"/><circle cx="11.4" cy="29.4" r="1"/><circle cx="43" cy="25" r="1.4"/><circle cx="38.6" cy="29.4" r="1"/><circle cx="25" cy="13.6" r="1.1"/></g>
  <g stroke="#3d7a3d" stroke-width="1"><path d="M13.4 33.6 C12 34.6 11.4 35.4 12 35.6 M15.6 33.8 V35.6 M17.6 33.6 C18.8 34.6 19.6 35.4 19 35.6 M30.4 33.6 C31.6 34.6 32.4 35.4 31.8 35.6 M34.4 33.8 V35.6 M36.6 33.6 C38 34.6 38.6 35.4 38 35.6" fill="none" stroke-linecap="round"/></g>
  <circle cx="16.6" cy="9.4" r="6" fill="#74c05a" stroke="#3d7a3d" stroke-width="1.2"/><circle cx="33.4" cy="9.4" r="6" fill="#74c05a" stroke="#3d7a3d" stroke-width="1.2"/>
  <circle cx="16.6" cy="9" r="3.8" fill="#fbfbf2"/><circle cx="33.4" cy="9" r="3.8" fill="#fbfbf2"/>
  <circle cx="17" cy="9.4" r="2.3" fill="#1a1a1a"/><circle cx="33.8" cy="9.4" r="2.3" fill="#1a1a1a"/><circle cx="17.7" cy="8.5" r=".8" fill="#fff"/><circle cx="34.5" cy="8.5" r=".8" fill="#fff"/>
  <path d="M15.4 19.6 Q25 25.4 34.6 19.6" stroke="#2f5f33" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="14" cy="21" rx="2" ry="1.2" fill="#f2a0a8" opacity=".6"/><ellipse cx="36" cy="21" rx="2" ry="1.2" fill="#f2a0a8" opacity=".6"/>
  <circle cx="22.6" cy="16.6" r=".6" fill="#2f5f33"/><circle cx="27.4" cy="16.6" r=".6" fill="#2f5f33"/>`);
export const LILY = svg('0 0 60 26', '<ellipse cx="30" cy="14" rx="28" ry="10" fill="#5fa35a" stroke="#3d7a3d" stroke-width="1.2"/><path d="M30 14 L58 10 L54 18 Z" fill="#7cc0e4"/><g fill="#f6b8ca"><ellipse cx="22" cy="10" rx="4" ry="7" transform="rotate(-30 22 10)"/><ellipse cx="28" cy="8" rx="4" ry="7"/><ellipse cx="34" cy="10" rx="4" ry="7" transform="rotate(30 34 10)"/></g>');

// ---- extra rooms you can build ---------------------------------------------------
// Playroom
export const BUNTING = svg('0 0 1000 70', `<path d="M0 8 Q250 46 500 10 Q750 46 1000 8" stroke="#8b6a4a" stroke-width="2" fill="none"/>
  ${Array.from({ length: 22 }, (_, i) => { const x = 20 + i * 45; const t = x / 1000; const y = 8 + Math.sin(t * Math.PI * 2) ** 2 * 26; const c = ['#e8577a', '#f2a541', '#f6d55c', '#5aae7a', '#4f8fd6', '#9a6ad0'][i % 6]; return `<path d="M${x - 14} ${y.toFixed(1)} L${x + 14} ${(y + 1).toFixed(1)} L${x} ${(y + 30).toFixed(1)} Z" fill="${c}" stroke="rgba(60,40,30,.25)" stroke-width="1"/>`; }).join('')}`);

export const CLIMB_WALL = paint('0 0 200 280', (g) => `
  <defs>${LG(g('b'), [[0, '#f6dfb2'], [1, '#ddb57a']], 1, 1)}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 100, 276, 96, 5)}
  <rect x="24" y="40" width="152" height="234" rx="6" fill="url(#${g('b')})" ${S}/>
  <path d="M24 118 H176 M24 196 H176" stroke="rgba(120,80,40,.18)" stroke-width="2"/>
  ${[[52, 70, '#e8577a', 9], [120, 64, '#4f8fd6', 8], [86, 104, '#f2a541', 10], [150, 112, '#5aae7a', 8], [46, 142, '#9a6ad0', 8], [112, 156, '#e8577a', 9], [70, 190, '#5aae7a', 10], [146, 196, '#f6d55c', 9], [100, 230, '#4f8fd6', 9], [44, 246, '#f2a541', 8], [156, 250, '#9a6ad0', 8]].map(([x, y, c, r]) => `<path d="M${x - r} ${y} q${r * 0.4} ${-r} ${r} ${-r * 0.8} q${r} ${-r * 0.1} ${r} ${r * 0.7} q${-r * 0.2} ${r * 0.9} ${-r} ${r * 0.9} q${-r * 0.9} 0 ${-r} ${-r * 0.8} Z" fill="${c}" stroke="rgba(40,25,15,.35)" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="1.6" fill="rgba(0,0,0,.35)"/>`).join('')}
  <rect x="6" y="28" width="188" height="16" rx="6" fill="#5aa2d8" ${S}/>
  <rect x="14" y="14" width="172" height="16" rx="8" fill="#f08a9a" ${S}/>
  <path d="M30 20 h140" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`);

export const BALL_PIT = paint('0 0 280 130', (g) => {
  const cols = ['#e8577a', '#f2a541', '#f6d55c', '#5aae7a', '#4f8fd6', '#9a6ad0', '#ffffff'];
  let balls = '';
  let k = 0;
  for (let row = 0; row < 3; row++) {
    for (let x = 30 + row * 9; x < 255; x += 19) {
      const y = 48 - row * 11 + ((k * 7) % 5);
      balls += `<circle class="${k % 5 === 0 ? 'pb' : ''}" cx="${x}" cy="${y}" r="10" fill="${cols[(k * 3 + row) % cols.length]}" stroke="rgba(40,25,15,.3)" stroke-width="1"/>`;
      k++;
    }
  }
  return `<defs>${LG(g('w'), [[0, '#7cc4e8'], [1, '#4f8fd6']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 140, 126, 136, 5)}
    ${balls}
    <path d="M10 54 Q140 70 270 54 V112 Q140 132 10 112 Z" fill="url(#${g('w')})" ${S}/>
    <path d="M10 54 Q140 70 270 54" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${[50, 110, 170, 230].map((x) => `<circle cx="${x}" cy="${x < 140 ? 94 + (x - 50) * 0.03 : 96}" r="7" fill="#f6d55c" opacity=".85"/>`).join('')}`;
});

export const CAT_WHEEL = paint('0 0 190 200', (g) => `
  <defs>${LG(g('r'), [[0, '#9a6ad0'], [1, '#6f47a8']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 95, 196, 80, 5)}
  <path d="M40 196 L95 110 L150 196" stroke="#c9b48e" stroke-width="10" stroke-linecap="round" fill="none"/>
  <circle cx="95" cy="96" r="84" fill="none" stroke="url(#${g('r')})" stroke-width="14"/>
  <circle cx="95" cy="96" r="76" fill="none" stroke="#e7dcf3" stroke-width="3"/>
  <g class="wheel-spokes" style="transform-origin: 95px 96px">${[0, 45, 90, 135].map((a) => `<path d="M95 96 L${(95 + 76 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(96 + 76 * Math.sin(a * Math.PI / 180)).toFixed(1)} M95 96 L${(95 - 76 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(96 - 76 * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="#b8a0db" stroke-width="3"/>`).join('')}<circle cx="171" cy="96" r="5" fill="#f6d55c"/></g>
  <circle cx="95" cy="96" r="9" fill="#f6d55c" ${S}/>`);

// The playroom upgrade: a crate of self-playing toys, and the robot mouse that comes out of it.
export const TOY_CRATE = paint('0 0 120 110', (g) => `
  <defs>${LG(g('c'), [[0, '#e3b97c'], [1, '#c9955a']])}${SHADOW(g('sh'))}</defs>${shade(g('sh'), 60, 106, 54, 4)}
  <path d="M30 40 l8 -26 l6 24 Z" fill="#9aa3ad" stroke="#5f6a74" stroke-width="1.4"/><circle cx="38" cy="12" r="3.6" fill="#e0453a"/>
  <path d="M60 36 q6 -22 22 -24" stroke="#f28bb6" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M82 12 q6 -2 8 4 q-6 2 -8 -4 Z" fill="#f28bb6"/>
  <rect x="10" y="38" width="100" height="66" rx="5" fill="url(#${g('c')})" ${S}/>
  <path d="M10 52 H110 M60 38 V104" stroke="#a5743f" stroke-width="2" opacity=".6"/>
  <path d="M50 38 L60 50 L70 38" fill="#e8577a" stroke="#b8405e" stroke-width="1.2"/>
  <circle cx="60" cy="76" r="15" fill="#fff6d6" stroke="#a5743f" stroke-width="1.6"/>
  <path d="M60 66 v20 M52 70 q8 -4 16 0 M52 82 q8 4 16 0" stroke="#4f8fd6" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <g fill="#ffd166"><path d="${starPath(20, 28, 5, 2.2)}"/><path d="${starPath(102, 26, 4, 1.8)}"/></g>`);
export const ROBOT_MOUSE = paint('0 0 130 70', (g) => `
  <defs>${LG(g('b'), [[0, '#dfe5ea'], [1, '#9aa6b0']])}${SHADOW(g('sh'))}</defs>${shade(g('sh'), 62, 66, 52, 4)}
  <path d="M14 50 C2 48 0 34 10 30" stroke="#7a828a" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M18 54 C18 26 46 14 74 18 C98 22 116 36 118 50 Z" fill="url(#${g('b')})" ${S}/>
  <circle cx="92" cy="22" r="9" fill="#c9d1d8" stroke="rgba(40,25,15,.4)" stroke-width="1.4"/><circle cx="92" cy="22" r="4.4" fill="#f6b6c4"/>
  <circle cx="104" cy="38" r="3.6" fill="#38d0ff" class="robot-eye"/><circle cx="118" cy="49" r="3" fill="#e0453a"/>
  <path d="M72 18 l-4 -12" stroke="#5f6a74" stroke-width="2"/><circle cx="67" cy="5" r="3" fill="#f6d55c" class="robot-eye"/>
  <path d="M40 34 h28 M40 42 h20" stroke="#7a828a" stroke-width="2" stroke-linecap="round" opacity=".6"/>
  <g class="robot-wheels" fill="#3b3b3b"><circle cx="36" cy="56" r="8"/><circle cx="92" cy="56" r="8"/></g>
  <g fill="#9aa3ad"><circle cx="36" cy="56" r="3"/><circle cx="92" cy="56" r="3"/></g>`);
export const DANGLE_TOY = svg('0 0 80 240', `<path d="M40 0 V176" stroke="#8b6a4a" stroke-width="2"/>
  <g class="dangle-mouse"><ellipse cx="40" cy="196" rx="16" ry="12" fill="#b9b1a3" stroke="rgba(40,25,15,.4)" stroke-width="1.5"/><circle cx="30" cy="186" r="6" fill="#d6cfc2" stroke="rgba(40,25,15,.4)" stroke-width="1.2"/><circle cx="50" cy="186" r="6" fill="#d6cfc2" stroke="rgba(40,25,15,.4)" stroke-width="1.2"/>
  <circle cx="35" cy="196" r="1.8" fill="#2a1d17"/><circle cx="45" cy="196" r="1.8" fill="#2a1d17"/><circle cx="40" cy="202" r="2" fill="#f08a9a"/>
  <path d="M40 208 q10 12 2 26" stroke="#b9b1a3" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M40 184 l-8 -10 M40 184 l10 -9" stroke="#e8577a" stroke-width="3" stroke-linecap="round"/></g>`);

// Sunroom
export const FERN = paint('0 0 170 230', (g) => {
  const frond = (a, len) => { const r = (a * Math.PI) / 180; const x2 = 85 + Math.cos(r) * len, y2 = 150 + Math.sin(r) * len; const mx = 85 + Math.cos(r) * len * 0.5, my = 150 + Math.sin(r) * len * 0.5 - 18; return `<path d="M85 150 Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#4f9a4a" stroke-width="13" fill="none" stroke-linecap="round" stroke-dasharray="7 3"/><path d="M85 150 Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#2f7a3a" stroke-width="1.6" fill="none"/>`; };
  return `<defs>${LG(g('p'), [[0, '#d9825a'], [1, '#b05f3c']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 85, 226, 60, 5)}
    ${[[-160, 80], [-140, 96], [-118, 104], [-95, 110], [-72, 104], [-50, 96], [-24, 82], [-178, 64], [-4, 66]].map(([a, l]) => frond(a, l)).join('')}
    <path d="M40 150 H130 L118 224 H52 Z" fill="url(#${g('p')})" ${S}/>
    <rect x="34" y="142" width="102" height="16" rx="5" fill="#c96f48" ${S}/>`;
});

export const DAYBED = paint('0 0 300 150', (g) => `
  <defs>${LG(g('w'), [[0, '#e3c48c'], [1, '#c79e5e']])}${LG(g('m'), [[0, '#ffffff'], [1, '#e9e2d4']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 150, 146, 144, 5)}
  <path d="M14 40 Q14 20 34 20 H58 V92 H14 Z M242 20 H266 Q286 20 286 40 V92 H242 Z" fill="url(#${g('w')})" ${S}/>
  <rect x="10" y="84" width="280" height="44" rx="8" fill="url(#${g('w')})" ${S}/>
  <path d="M20 92 l20 30 M40 92 l20 30 M60 92 l20 30 M80 92 l20 30 M100 92 l20 30 M120 92 l20 30 M140 92 l20 30 M160 92 l20 30 M180 92 l20 30 M200 92 l20 30 M220 92 l20 30 M240 92 l20 30 M260 92 l20 30" stroke="rgba(120,80,30,.25)" stroke-width="2"/>
  <path d="M24 128 v14 M276 128 v14" stroke="#a88050" stroke-width="7" stroke-linecap="round"/>
  <rect x="28" y="70" width="244" height="22" rx="10" fill="url(#${g('m')})" ${S}/>
  <path d="M60 50 q20 -14 40 0 v24 h-40 Z" fill="#f2a541" ${S}/><path d="M200 48 q22 -14 44 0 v26 h-44 Z" fill="#5aae7a" ${S}/>`);

export const FEEDER = svg('0 0 120 170', `<path d="M60 0 V40" stroke="#8b6a4a" stroke-width="2"/>
  <path d="M24 56 L60 34 L96 56 Z" fill="#c0504d" stroke="rgba(60,40,30,.4)" stroke-width="1.5"/>
  <rect x="32" y="56" width="56" height="44" rx="3" fill="#f3d9a8" stroke="rgba(60,40,30,.4)" stroke-width="1.5"/>
  <rect x="42" y="64" width="36" height="28" fill="rgba(255,255,255,.55)" stroke="rgba(60,40,30,.3)"/><path d="M44 86 q16 -8 32 0 v6 h-32 Z" fill="#c9a35a"/>
  <rect x="26" y="100" width="68" height="7" rx="3" fill="#a88050"/>
  <g class="bird b1"><ellipse cx="34" cy="94" rx="9" ry="7" fill="#4f8fd6"/><circle cx="28" cy="89" r="5" fill="#4f8fd6"/><path d="M23 89 l-5 1 l5 2 Z" fill="#f2a541"/><circle cx="27" cy="88" r="1" fill="#222"/></g>
  <g class="bird b2"><ellipse cx="86" cy="94" rx="9" ry="7" fill="#e8577a"/><circle cx="92" cy="89" r="5" fill="#e8577a"/><path d="M97 89 l5 1 l-5 2 Z" fill="#f2a541"/><circle cx="93" cy="88" r="1" fill="#222"/></g>`);

export const LEMON_TREE = paint('0 0 160 270', (g) => `
  <defs>${RG(g('c'), [[0, '#8fd06a'], [1, '#4f9a4a']], 0.4, 0.35, 0.7)}${LG(g('p'), [[0, '#e9e2d4'], [1, '#c9bfae']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 80, 266, 54, 5)}
  <path d="M80 200 C78 160 84 130 80 100" stroke="#8b5a2b" stroke-width="9" fill="none" stroke-linecap="round"/>
  <circle cx="80" cy="76" r="62" fill="url(#${g('c')})" ${S}/>
  <circle cx="50" cy="60" r="20" fill="#9ad877" opacity=".5"/>
  ${[[52, 52], [104, 60], [70, 96], [116, 96], [40, 92], [88, 34]].map(([x, y], i) => `<ellipse class="lemon ${i === 2 ? 'l-drop' : ''}" cx="${x}" cy="${y}" rx="8" ry="10" fill="#f6d55c" stroke="#c9a426" stroke-width="1.2"/>`).join('')}
  <path d="M44 196 H116 L106 264 H54 Z" fill="url(#${g('p')})" ${S}/><rect x="40" y="190" width="80" height="12" rx="4" fill="#ded6c8" ${S}/>`);

// Attic loft
export const ROUND_WINDOW = paint('0 0 140 140', (g) => `
  <defs>${LG(g('s'), [[0, '#8fcdf0'], [1, '#d8f0fb']])}</defs>
  <circle cx="70" cy="70" r="62" fill="#8b5a2b" ${S}/><circle cx="70" cy="70" r="50" fill="url(#${g('s')})"/>
  <ellipse cx="54" cy="56" rx="22" ry="9" fill="#fff" opacity=".85"/><ellipse cx="92" cy="86" rx="16" ry="6" fill="#fff" opacity=".7"/>
  <path d="M70 20 V120 M20 70 H120" stroke="#8b5a2b" stroke-width="7"/>`);

export const BEAM = paint('0 0 560 50', (g) => `
  <defs>${LG(g('w'), [[0, '#b07a4a'], [1, '#7f532e']])}</defs>
  <rect x="0" y="6" width="560" height="40" rx="4" fill="url(#${g('w')})" ${S}/>
  <path d="M20 18 q60 -6 120 2 t140 0 t140 -2 t120 2 M30 34 q80 6 160 -2 t180 2 t160 -2" stroke="rgba(60,30,10,.25)" stroke-width="1.6" fill="none"/>
  <circle cx="40" cy="26" r="4" fill="#5a3a20"/><circle cx="520" cy="26" r="4" fill="#5a3a20"/>`);

export const LADDER = svg('0 0 80 270', `<path d="M14 0 C10 90 18 180 12 268 M66 0 C70 90 62 180 68 268" stroke="#c9a46a" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${Array.from({ length: 9 }, (_, i) => `<rect x="12" y="${20 + i * 28}" width="56" height="8" rx="3" fill="#a87a4a" stroke="rgba(60,40,30,.4)" stroke-width="1.2"/>`).join('')}`);

export const TRUNK = paint('0 0 190 140', (g) => `
  <defs>${LG(g('t'), [[0, '#8e5a34'], [1, '#6a3f22']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 95, 136, 90, 5)}
  <rect x="10" y="58" width="170" height="74" rx="6" fill="url(#${g('t')})" ${S}/>
  <g class="trunk-lid"><path d="M10 60 Q10 20 95 20 Q180 20 180 60 Z" fill="url(#${g('t')})" ${S}/><path d="M40 60 Q40 26 50 24 M140 60 Q140 26 130 24" stroke="#d8b25a" stroke-width="6" fill="none"/></g>
  <path d="M40 58 V132 M150 58 V132" stroke="#d8b25a" stroke-width="6"/>
  <rect x="84" y="54" width="22" height="22" rx="4" fill="#e5c46a" ${S}/><circle cx="95" cy="66" r="3" fill="#5a3a20"/>`);

// Painted when turned into text, so the box labels follow the current language.
export const ATTIC_BOXES = { toString: () => paint('0 0 230 210', (g) => {
  const box = (x, y, w, h, label) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#${g('b')})" ${S}/><path d="M${x} ${y + 14} H${x + w}" stroke="rgba(120,80,40,.3)" stroke-width="2"/><rect x="${x + w / 2 - 6}" y="${y}" width="12" height="${h}" fill="#e9d9a8" opacity=".7"/>${label ? `<text x="${x + w / 2}" y="${y + h * 0.66}" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="13" fill="#7a5530">${label}</text>` : ''}`;
  return `<defs>${LG(g('b'), [[0, '#d9b27a'], [1, '#bf9156']])}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 115, 206, 110, 5)}
    ${box(8, 112, 110, 92, t('TOYS'))}${box(122, 128, 100, 76, t('BOOKS'))}${box(30, 34, 96, 78, '')}${box(132, 64, 70, 64, t('XMAS'))}`;
}) };

export const CUSHIONS = svg('0 0 170 90', `<ellipse cx="85" cy="84" rx="80" ry="5" fill="rgba(60,40,20,.18)"/>
  <rect x="6" y="40" width="96" height="44" rx="18" fill="#9a6ad0" stroke="rgba(60,40,30,.35)" stroke-width="1.5"/>
  <rect x="70" y="34" width="94" height="50" rx="20" fill="#f2a541" stroke="rgba(60,40,30,.35)" stroke-width="1.5"/>
  <rect x="36" y="14" width="80" height="40" rx="16" fill="#5aae7a" stroke="rgba(60,40,30,.35)" stroke-width="1.5"/>
  <circle cx="76" cy="34" r="3" fill="rgba(0,0,0,.2)"/><circle cx="117" cy="58" r="3" fill="rgba(0,0,0,.2)"/><circle cx="54" cy="62" r="3" fill="rgba(0,0,0,.2)"/>`);

// Library
export const BOOKSHELF = paint('0 0 240 300', (g) => {
  const cols = ['#c0504d', '#4f8fd6', '#5aae7a', '#f2a541', '#9a6ad0', '#3a4f8f', '#e8577a', '#c9a35a', '#2fb3a5'];
  let books = '';
  let k = 0;
  for (const y of [74, 142, 210, 278]) {
    let x = 22;
    while (x < 210) {
      const w = 10 + ((k * 7) % 9), hgt = 44 + ((k * 13) % 16);
      if (x + w > 218) break;
      books += `<rect class="${k === 9 ? 'book-drop' : ''}" x="${x}" y="${y - hgt}" width="${w}" height="${hgt}" rx="1.5" fill="${cols[k % cols.length]}" stroke="rgba(40,25,15,.3)" stroke-width="1"/><path d="M${x + 2} ${y - hgt + 8} h${w - 4}" stroke="rgba(255,255,255,.45)" stroke-width="1.5"/>`;
      x += w + 1.5 + (k % 6 === 5 ? 8 : 0);
      k++;
    }
  }
  return `<defs>${LG(g('w'), [[0, '#8e5a34'], [1, '#6a3f22']], 1, 0)}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 120, 296, 116, 5)}
    <rect x="6" y="6" width="228" height="290" rx="4" fill="url(#${g('w')})" ${S}/>
    <rect x="16" y="16" width="208" height="270" fill="#4a2c18"/>
    ${books}
    ${[74, 142, 210, 278].map((y) => `<rect x="12" y="${y}" width="216" height="9" fill="#a06a40"/>`).join('')}
    <rect x="0" y="0" width="240" height="14" rx="3" fill="#a06a40" ${S}/>`;
});

export const FIREPLACE = paint('0 0 280 240', (g) => `
  <defs>${LG(g('st'), [[0, '#d8d0c3'], [1, '#b0a594']])}${RG(g('f'), [[0, '#fff3b0'], [0.5, '#f6a33a'], [1, '#e0453a', 0]], 0.5, 0.75, 0.6)}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 140, 236, 136, 5)}
  <rect x="20" y="40" width="240" height="196" rx="6" fill="url(#${g('st')})" ${S}/>
  ${[[30, 50], [90, 50], [150, 50], [210, 50], [30, 80], [210, 80], [30, 110], [210, 110], [30, 140], [210, 140], [30, 170], [210, 170], [30, 200], [210, 200]].map(([x, y]) => `<rect x="${x}" y="${y}" width="${x === 30 || x === 210 ? 40 : 52}" height="24" rx="3" fill="none" stroke="rgba(90,70,50,.22)" stroke-width="1.5"/>`).join('')}
  <path d="M74 236 V120 Q140 72 206 120 V236 Z" fill="#2a1b14"/>
  <ellipse class="glow" cx="140" cy="210" rx="70" ry="40" fill="url(#${g('f')})" opacity=".8"/>
  <g class="flames"><path class="fl1" d="M112 220 C100 196 120 186 116 164 C132 178 138 196 130 220 Z" fill="#f6a33a"/><path class="fl2" d="M134 222 C124 188 150 176 142 148 C164 172 168 198 154 222 Z" fill="#f2c94c"/><path class="fl3" d="M156 220 C152 200 168 190 166 172 C180 188 180 206 172 220 Z" fill="#f08a3c"/></g>
  <path d="M100 224 L180 214 M104 214 L176 226" stroke="#7a4a28" stroke-width="10" stroke-linecap="round"/>
  <rect x="4" y="22" width="272" height="22" rx="4" fill="#8e5a34" ${S}/>
  <rect x="40" y="2" width="14" height="22" rx="2" fill="#fbf6ea" stroke="rgba(60,40,30,.3)"/><path d="M47 2 q-3 -5 0 -9 q3 4 0 9" fill="#f6a33a" class="candle"/>
  <circle cx="200" cy="10" r="12" fill="#e5c46a" ${S}/><circle cx="200" cy="10" r="8" fill="#fbf6ea"/><path d="M200 10 V5 M200 10 h4" stroke="#3b2f2a" stroke-width="1.4"/>`);

export const ARMCHAIR = paint('0 0 220 200', (g) => `
  <defs>${LG(g('c'), [[0, '#c0504d'], [1, '#93372f']])}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 110, 196, 104, 5)}
  <path d="M38 120 V40 Q38 10 70 10 H150 Q182 10 182 40 V120 Z" fill="url(#${g('c')})" ${S}/>
  <path d="M60 30 h100 M60 60 h100 M60 90 h100" stroke="rgba(0,0,0,.08)" stroke-width="3"/>
  <rect x="36" y="112" width="148" height="40" rx="12" fill="#d1625a" ${S}/>
  <path d="M10 92 Q10 70 32 70 Q52 70 52 92 V168 H10 Z M168 92 Q168 70 188 70 Q210 70 210 92 V168 H168 Z" fill="url(#${g('c')})" ${S}/>
  <rect x="6" y="160" width="208" height="20" rx="6" fill="#93372f" ${S}/>
  <path d="M20 180 v14 M200 180 v14" stroke="#5a3a20" stroke-width="7" stroke-linecap="round"/>`);

export const GLOBE = paint('0 0 110 180', (g) => `
  <defs>${RG(g('s'), [[0, '#9fd6f2'], [1, '#3f7fb0']], 0.38, 0.35, 0.7)}<clipPath id="${g('cl')}"><circle cx="55" cy="62" r="40"/></clipPath>${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 55, 176, 40, 4)}
  <path d="M55 104 V160 M30 172 Q55 154 80 172 Z" stroke="#8e5a34" stroke-width="7" fill="#8e5a34" stroke-linejoin="round"/>
  <circle cx="55" cy="62" r="40" fill="url(#${g('s')})" ${S}/>
  <g clip-path="url(#${g('cl')})"><g class="globe-land" fill="#7cc06a" stroke="#4f9a4a" stroke-width="1">
    <path d="M20 40 q14 -8 22 2 q4 12 -6 18 q-12 2 -16 -8 Z"/><path d="M50 70 q12 -6 18 4 q2 16 -10 20 q-10 -4 -8 -24 Z"/><path d="M66 34 q14 -4 18 8 q-6 8 -16 4 Z"/>
    <path d="M100 40 q14 -8 22 2 q4 12 -6 18 q-12 2 -16 -8 Z"/><path d="M130 70 q12 -6 18 4 q2 16 -10 20 q-10 -4 -8 -24 Z"/><path d="M146 34 q14 -4 18 8 q-6 8 -16 4 Z"/>
  </g></g>
  <path d="M10 62 A45 45 0 0 1 100 62" stroke="#c9a35a" stroke-width="4" fill="none" transform="rotate(-20 55 62)"/>`);

// Building work
export const SCAFFOLD = svg('0 0 1000 450', `
  <g stroke="#9aa6af" stroke-width="10" stroke-linecap="round">${[80, 360, 640, 920].map((x) => `<path d="M${x} 40 V440"/>`).join('')}</g>
  <g stroke="#7f8a93" stroke-width="5">${[[80, 360], [360, 640], [640, 920]].map(([a, b]) => `<path d="M${a} 150 L${b} 300 M${b} 150 L${a} 300"/>`).join('')}</g>
  ${[150, 300].map((y) => `<rect x="60" y="${y - 10}" width="880" height="18" rx="3" fill="#c99a5a" stroke="rgba(60,40,30,.4)" stroke-width="2"/>`).join('')}
  <path d="M500 40 V0" stroke="#f2c94c" stroke-width="3"/><path d="M420 40 H580" stroke="#f2c94c" stroke-width="8"/>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${100 + i * 120} 434 l40 0" stroke="${i % 2 ? '#3b3b3b' : '#f2c94c'}" stroke-width="12"/>`).join('')}`);

export const HAMMER = svg('0 0 70 70', `<rect x="30" y="18" width="9" height="48" rx="3" fill="#b07a4a" stroke="rgba(40,25,15,.4)" stroke-width="1.5" transform="rotate(-30 35 40)"/>
  <rect x="12" y="6" width="40" height="16" rx="3" fill="#8a95a0" stroke="rgba(40,25,15,.45)" stroke-width="1.5" transform="rotate(-30 32 14)"/>`);

export const NAIL = svg('0 0 30 50', `<rect x="12.5" y="10" width="5" height="38" rx="1.5" fill="#a9b4bd" stroke="rgba(40,40,50,.5)" stroke-width="1"/><path d="M12.5 46 l2.5 4 l2.5 -4 Z" fill="#a9b4bd"/><ellipse cx="15" cy="10" rx="11" ry="4" fill="#c7d0d7" stroke="rgba(40,40,50,.55)" stroke-width="1.2"/>`);

// Birthdays
export const CAKE = paint('0 0 170 160', (g) => `
  <defs>${LG(g('a'), [[0, '#fbe0ea'], [1, '#f2b6c8']])}${LG(g('b'), [[0, '#fff6e6'], [1, '#f3dcb8']])}</defs>
  <ellipse cx="85" cy="150" rx="78" ry="8" fill="#e9eef2" stroke="rgba(60,40,30,.25)" stroke-width="1.5"/>
  <rect x="18" y="98" width="134" height="50" rx="10" fill="url(#${g('b')})" stroke="rgba(60,40,30,.3)" stroke-width="1.5"/>
  <path d="M18 108 Q30 122 40 108 T62 108 T84 108 T106 108 T128 108 T152 108 V100 H18 Z" fill="#f28bb6"/>
  <rect x="40" y="58" width="90" height="44" rx="9" fill="url(#${g('a')})" stroke="rgba(60,40,30,.3)" stroke-width="1.5"/>
  <path d="M40 66 Q50 78 58 66 T76 66 T94 66 T112 66 T130 66 V60 H40 Z" fill="#fff"/>
  ${[[30, 128, '#5aae7a'], [60, 132, '#4f8fd6'], [100, 130, '#f2a541'], [136, 126, '#9a6ad0'], [56, 86, '#e8577a'], [86, 90, '#5aae7a'], [114, 84, '#4f8fd6']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3" fill="${c}"/>`).join('')}
  ${[62, 85, 108].map((x, i) => `<rect x="${x - 3}" y="30" width="6" height="30" rx="2" fill="${['#4f8fd6', '#f2a541', '#5aae7a'][i]}"/><path d="M${x - 3} 38 l6 -4 M${x - 3} 48 l6 -4" stroke="#fff" stroke-width="1.5"/><path class="candle-flame" d="M${x} 28 q-5 -7 0 -14 q5 7 0 14" fill="#f6c94a" stroke="#f08a3c" stroke-width="1"/>`).join('')}`);

export const PARTY_HAT = svg('0 0 60 72', `<path d="M30 6 L52 64 Q30 72 8 64 Z" fill="#4f8fd6" stroke="rgba(40,25,15,.4)" stroke-width="1.5"/>
  <path d="M22 26 L38 26 M17 40 L43 40 M12 54 L48 54" stroke="#f6d55c" stroke-width="5"/><circle cx="30" cy="6" r="6" fill="#e8577a" stroke="rgba(40,25,15,.4)" stroke-width="1.2"/>`);

// ---- around town: the bakery, the park, the library and the allotment ----
const LOAF = (cx, cy, rx, ry, c = '#d08a42') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" stroke="#8a5224" stroke-width="1.2"/>
  <path d="M${cx - rx * 0.55} ${cy - ry * 0.05} l${rx * 0.22} ${-ry * 0.6} M${cx - rx * 0.12} ${cy + ry * 0.05} l${rx * 0.22} ${-ry * 0.6} M${cx + rx * 0.3} ${cy + ry * 0.05} l${rx * 0.22} ${-ry * 0.6}" stroke="#f3d3a0" stroke-width="2" stroke-linecap="round"/>`;
const BAGUETTE = (x, y, len, a) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x}" y="${y - 6}" width="${len}" height="12" rx="6" fill="#dba05a" stroke="#8a5224" stroke-width="1.2"/>
  ${Array.from({ length: Math.floor(len / 16) }, (_, i) => `<path d="M${x + 8 + i * 16} ${y + 3} l8 -6" stroke="#f3d3a0" stroke-width="1.8" stroke-linecap="round"/>`).join('')}</g>`;
const CROISSANT = (cx, cy, s = 1) => `<g transform="translate(${cx} ${cy}) scale(${s})"><path d="M-18 5 Q0 -20 18 5 Q10 -2 0 -3 Q-10 -2 -18 5 Z" fill="#e0a050" stroke="#8a5224" stroke-width="1.2"/>
  <path d="M-8 -6 q2 4 0 6 M0 -9 v7 M8 -6 q-2 4 0 6" stroke="#b8732e" stroke-width="1.2" fill="none"/></g>`;
const PRETZEL = (cx, cy, s = 1) => `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke-linecap="round"><path d="M-6 4 C-11 1 -10 -6 -4 -5 C0 -4 1 1 4 4 M6 4 C11 1 10 -6 4 -5 C0 -4 -1 1 -4 4" stroke="#8a5224" stroke-width="4.6"/><path d="M-6 4 C-11 1 -10 -6 -4 -5 C0 -4 1 1 4 4 M6 4 C11 1 10 -6 4 -5 C0 -4 -1 1 -4 4" stroke="#c07a36" stroke-width="3"/><g fill="#fff" stroke="none"><circle cx="-7" cy="-2" r=".7"/><circle cx="6" cy="-3" r=".7"/><circle cx="0" cy="2" r=".7"/></g></g>`;
const FISH_COOKIE = (x, y, a = 0) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x - 9} ${y} q9 -8 16 0 l5 -4 v8 l-5 -4 q-7 8 -16 0 Z" fill="#e0a050" stroke="#9a5f2a" stroke-width="1"/><circle cx="${x - 4}" cy="${y - 1}" r="1.1" fill="#5a3a1a"/></g>`;

// Things to sell in the bakery, one picture each.
export const BAKES = {
  loaf: svg('0 0 60 44', LOAF(30, 25, 25, 14)),
  baguette: svg('0 0 60 44', BAGUETTE(4, 27, 52, -14)),
  croissant: svg('0 0 60 44', `<path d="M5 34 C4 16 20 7 30 7 C40 7 56 16 55 34 C51 29 47 28 43 30 C40 23 35 21 30 21 C25 21 20 23 17 30 C13 28 9 29 5 34 Z" fill="#e0a050" stroke="#8a5224" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M17 30 C16 21 19 13 23 9 M30 21 V7 M43 30 C44 21 41 13 37 9" stroke="#b8732e" stroke-width="1.4" fill="none"/><path d="M22 15 q4 -3 8 -3" stroke="#f3d3a0" stroke-width="1.6" fill="none" stroke-linecap="round"/>`),
  pretzel: svg('0 0 60 44', PRETZEL(30, 23, 2.4)),
  cookie: svg('0 0 60 44', `<g transform="translate(30 22) scale(2.1) translate(-31 -22)">${FISH_COOKIE(30, 22)}</g>`),
  doughnut: svg('0 0 60 44', `<ellipse cx="30" cy="24" rx="19" ry="16" fill="#d9a05a" stroke="#8a5224" stroke-width="1.2"/>
    <path d="M13 21 Q14 9 30 8 Q46 9 47 21 Q44 27 40 24 Q36 29 31 25 Q25 30 21 25 Q16 28 13 21 Z" fill="#f28bb6" stroke="#c9577e" stroke-width="1"/>
    <ellipse cx="30" cy="20" rx="6" ry="4.6" fill="#fbf3e6" stroke="#c9577e" stroke-width="1"/>
    ${[[19, 15, '#f6d55c', 30], [24, 11, '#6fb3e8', -20], [37, 12, '#7cc47a', 40], [41, 18, '#fff', -30], [22, 22, '#fff', 10], [35, 24, '#f6d55c', -40]].map(([x, y, c, a]) => `<rect x="${x - 2}" y="${y - 0.8}" width="4" height="1.6" rx=".8" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('')}`),
};

// A round cookie with icing dots in a ring, filled clockwise from the top.
// dots: up to 6 colours ('' for an empty slot); slots: how many dot places to outline; bad: the index of a wrong dot.
export const ICED_COOKIE = (dots = [], slots = 0, bad = -1) => svg('0 0 100 100', `
  <circle cx="50" cy="52" r="44" fill="#b9793a" opacity=".35"/>
  <circle cx="50" cy="50" r="44" fill="#dca35e" stroke="#9a5f2a" stroke-width="2"/>
  <circle cx="50" cy="50" r="36" fill="none" stroke="#c98d4c" stroke-width="2" stroke-dasharray="3 5"/>
  <g fill="#b9793a" opacity=".55"><circle cx="46" cy="47" r="1.6"/><circle cx="54" cy="50" r="1.4"/><circle cx="49" cy="55" r="1.5"/></g>
  ${Array.from({ length: Math.max(slots, dots.length) }, (_, i) => {
    const a = (-90 + i * 60) * Math.PI / 180, x = r1(50 + 25 * Math.cos(a)), y = r1(50 + 25 * Math.sin(a));
    const c = dots[i];
    if (!c) return `<circle cx="${x}" cy="${y}" r="9" fill="rgba(255,255,255,.18)" stroke="#9a5f2a" stroke-width="1.2" stroke-dasharray="2.5 2.5"/>`;
    return `<circle cx="${x}" cy="${y}" r="9.5" fill="${c}" stroke="rgba(60,35,20,.35)" stroke-width="1"/><ellipse cx="${x - 3}" cy="${y - 3.4}" rx="3" ry="2" fill="#fff" opacity=".55"/>
      ${i === bad ? `<path d="M${x - 5} ${y - 5} l10 10 M${x + 5} ${y - 5} l-10 10" stroke="#b3261e" stroke-width="3" stroke-linecap="round"/>` : ''}`;
  }).join('')}`);

// A three-layer cake, built from the bottom up. layers: sponge colours; top: the decoration. Missing parts are outlined.
export const CAKE_TOPS = ['cherries', 'berries', 'sprinkles', 'candles'];
export const LAYER_CAKE = ({ layers = [], top = '' } = {}) => svg('0 0 120 122', `
  <ellipse cx="60" cy="110" rx="50" ry="8" fill="#e9eef2" stroke="#b9c2cc" stroke-width="1.5"/>
  ${[0, 1, 2].map((i) => {
    const y = 84 - i * 22, c = layers[i];
    if (!c) return `<rect x="22" y="${y}" width="76" height="22" rx="5" fill="rgba(255,255,255,.35)" stroke="#b9a58a" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    return `<rect x="22" y="${y}" width="76" height="22" rx="5" fill="${c}" stroke="rgba(70,40,20,.4)" stroke-width="1.3"/>
      <path d="M24 ${y + 1.5} h72" stroke="#fffaf0" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M26 ${y + 9} q6 4 12 0 q6 4 12 0 q6 4 12 0 q6 4 12 0 q6 4 12 0" stroke="rgba(255,255,255,.35)" stroke-width="1.5" fill="none"/>`;
  }).join('')}
  ${top ? `<path d="M20 42 Q20 36 30 36 H90 Q100 36 100 42 V44 Q96 50 92 44 Q88 52 82 44 Q76 50 70 44 Q64 52 58 44 Q52 50 46 44 Q40 52 34 44 Q28 50 24 44 Q20 48 20 44 Z" fill="#fffaf0" stroke="rgba(70,40,20,.3)" stroke-width="1.2"/>` : ''}
  ${{
    cherries: [38, 60, 82].map((x) => `<path d="M${x} 32 q2 -10 8 -14" stroke="#4f8a3a" stroke-width="1.6" fill="none"/><circle cx="${x}" cy="32" r="6.4" fill="#d42c3a" stroke="#8f1a24" stroke-width="1"/><circle cx="${x - 2}" cy="30" r="1.8" fill="#fff" opacity=".6"/>`).join(''),
    berries: [36, 60, 84].map((x) => `<path d="M${x - 6} 28 Q${x} 44 ${x + 6} 28 Q${x} 24 ${x - 6} 28 Z" fill="#e8384a" stroke="#9e1f2c" stroke-width="1"/><path d="M${x - 5} 27 l5 -4 l5 4" fill="#4f9d3a" stroke="#2f6a2a" stroke-width=".8"/><g fill="#fbe9a0"><circle cx="${x - 2}" cy="31" r=".8"/><circle cx="${x + 2}" cy="33" r=".8"/><circle cx="${x}" cy="37" r=".8"/></g>`).join(''),
    sprinkles: Array.from({ length: 16 }, (_, i) => { const x = 28 + (i * 37) % 64, y = 35 + (i * 5) % 7, c = ['#f28bb6', '#6fb3e8', '#f6d55c', '#7cc47a', '#a98ad6'][i % 5]; return `<rect x="${x}" y="${y}" width="5" height="2" rx="1" fill="${c}" transform="rotate(${(i * 47) % 180} ${x + 2.5} ${y + 1})"/>`; }).join(''),
    candles: [40, 60, 80].map((x, i) => `<rect x="${x - 2.5}" y="18" width="5" height="20" rx="1.5" fill="${['#6fb3e8', '#f28bb6', '#f6d55c'][i]}" stroke="rgba(0,0,0,.2)" stroke-width=".8"/><path class="candle-flame" d="M${x} 16 q-4 -6 0 -12 q4 6 0 12" fill="#f6c94a" stroke="#f08a3c" stroke-width="1"/>`).join(''),
  }[top] || (layers.length === 3 ? '<path d="M24 41 Q60 30 96 41" stroke="#b9a58a" stroke-width="1.5" stroke-dasharray="4 4" fill="none"/>' : '')}`);

export const OVEN = paint('0 0 260 220', (g) => `
  <defs>${LG(g('b'), [[0, '#d4774f'], [1, '#a9533a']])}${RG(g('f'), [[0, '#fff3b0'], [0.5, '#ffb347'], [1, '#c0392b']], 0.5, 0.9, 0.8)}
    <pattern id="${g('br')}" width="28" height="16" patternUnits="userSpaceOnUse"><path d="M0 .5 H28 M0 8.5 H28 M.5 0 V8 M14.5 8 V16" stroke="#7a3a26" stroke-width="1.2" opacity=".5"/></pattern></defs>
  <rect x="150" y="0" width="26" height="60" fill="#8f4a33" ${S}/>
  <path d="M14 206 V120 Q14 40 120 40 Q226 40 226 120 V206 Z" fill="url(#${g('b')})" ${S}/>
  <path d="M14 206 V120 Q14 40 120 40 Q226 40 226 120 V206 Z" fill="url(#${g('br')})"/>
  <path d="M50 206 V150 Q50 98 120 98 Q190 98 190 150 V206" fill="none" stroke="#e3cda6" stroke-width="10"/>
  <path d="M58 206 V150 Q58 106 120 106 Q182 106 182 150 V206 Z" fill="#2b1a12"/>
  <path class="oven-glow" d="M66 206 V156 Q66 116 120 116 Q174 116 174 156 V206 Z" fill="url(#${g('f')})" opacity=".8"/>
  <g class="oven-flames"><path d="M84 206 q-8 -24 8 -38 q-2 14 8 20 q2 -18 16 -28 q-4 20 8 30 q6 -12 4 -22 q16 16 6 38 Z" fill="#ffcf4a"/><path d="M100 206 q-2 -14 8 -20 q0 10 6 12 q4 -8 10 -12 q0 12 -4 20 Z" fill="#fff3b0"/></g>
  <rect x="2" y="204" width="236" height="16" rx="3" fill="#b5ada4" ${S}/>
  <path d="M220 218 L246 92" stroke="#b07a4a" stroke-width="5" stroke-linecap="round"/><ellipse cx="249" cy="78" rx="10" ry="17" transform="rotate(12 249 78)" fill="#c99560" ${S}/>`);

export const BREAD_SHELF = paint('0 0 240 230', (g) => `
  <defs>${LG(g('w'), [[0, '#c48e5a'], [1, '#9c6a3e']], 1, 0)}</defs>
  <rect x="6" y="4" width="228" height="222" rx="6" fill="url(#${g('w')})" ${S}/><rect x="16" y="14" width="208" height="202" fill="#7a5233"/>
  ${LOAF(52, 62, 26, 14)}${LOAF(118, 64, 24, 12, '#c47c3a')}${LOAF(184, 62, 26, 14, '#b8702e')}
  ${BAGUETTE(26, 128, 96, -12)}${BAGUETTE(30, 140, 92, -6)}${CROISSANT(160, 132)}${CROISSANT(200, 134, 0.9)}
  ${PRETZEL(50, 198, 2.2)}${PRETZEL(104, 198, 2.2)}${LOAF(160, 200, 16, 11, '#e0a050')}${LOAF(198, 200, 16, 11, '#d8954a')}
  ${[78, 148, 214].map((y) => `<rect x="10" y="${y}" width="220" height="8" rx="2" fill="#d9a46c" ${S}/>`).join('')}`);

export const BAKERY_COUNTER = paint('0 0 380 170', (g) => `
  <defs>${LG(g('w'), [[0, '#d9a46c'], [1, '#a8713f']])}${LG(g('gl'), [[0, 'rgba(236,248,255,.9)'], [1, 'rgba(210,234,248,.78)']])}</defs>
  <rect x="290" y="36" width="72" height="54" rx="8" fill="#e0705a" ${S}/><rect x="300" y="44" width="52" height="16" rx="3" fill="#2f3b3a"/><text x="326" y="56.5" text-anchor="middle" font-size="11" font-family="monospace" fill="#7ff0a8">2,40</text>
  ${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${302 + c * 12}" y="${66 + r * 7}" width="9" height="5" rx="1.5" fill="#fbe3d6"/>`).join('')).join('')}
  <rect x="14" y="22" width="250" height="68" rx="8" fill="url(#${g('gl')})" stroke="#9cb8c8" stroke-width="2"/>
  <path d="M24 30 L60 30" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/>
  <path d="M34 86 v-26 h44 v26 Z" fill="#f6d1dc" stroke="#c97a92" stroke-width="1.2"/><path d="M34 70 h44" stroke="#e8577a" stroke-width="3"/><path d="M32 60 q6 -6 12 0 q6 -6 12 0 q6 -6 12 0 q6 -6 12 0 Z" fill="#fffaf2" stroke="#e0c8b0" stroke-width="1"/><circle cx="56" cy="52" r="4" fill="#e0453a"/>
  ${[110, 140, 170].map((x, i) => `<path d="M${x - 10} 86 l3 -16 h14 l3 16 Z" fill="${['#f2c14e', '#9ad0f5', '#c9a0e8'][i]}" stroke="rgba(60,40,30,.35)" stroke-width="1"/><path d="M${x - 11} 72 q5 -12 11 -8 q6 -4 11 8 Z" fill="${['#fff3f6', '#ffd6e0', '#fffaf2'][i]}" stroke="rgba(60,40,30,.3)" stroke-width="1"/>`).join('')}
  <ellipse cx="226" cy="80" rx="26" ry="7" fill="#fbf8f2" stroke="#d6c8b0" stroke-width="1"/>${FISH_COOKIE(214, 74, -8)}${FISH_COOKIE(236, 75, 10)}${FISH_COOKIE(225, 68, 4)}
  <rect x="4" y="88" width="372" height="80" rx="6" fill="url(#${g('w')})" ${S}/>
  <rect x="4" y="88" width="372" height="10" rx="4" fill="#e8b47c" ${S}/>
  ${[20, 112, 204, 296].map((x) => `<rect x="${x}" y="108" width="76" height="50" rx="5" fill="none" stroke="#8b5a2b" stroke-opacity=".4" stroke-width="2"/>`).join('')}`);

export const COOKIE_JAR = paint('0 0 80 100', (g) => `
  <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 40, 96, 30, 3)}
  <path d="M12 30 Q8 94 40 94 Q72 94 68 30 Z" fill="rgba(225,242,252,.75)" stroke="#9cb8c8" stroke-width="2"/>
  ${FISH_COOKIE(30, 82, -10)}${FISH_COOKIE(50, 84, 12)}${FISH_COOKIE(40, 70, 4)}${FISH_COOKIE(26, 60, 20)}${FISH_COOKIE(52, 58, -14)}${FISH_COOKIE(40, 46, 6)}
  <path d="M20 36 Q18 70 24 84" stroke="#fff" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>
  <path d="M16 22 l5 -14 l9 11 Z M64 22 l-5 -14 l-9 11 Z" fill="#e8577a" ${S}/>
  <rect x="9" y="19" width="62" height="13" rx="6" fill="#e8577a" ${S}/><circle cx="40" cy="25" r="2.4" fill="#fff" opacity=".8"/>`);

export const BAKERY_WINDOW = paint('0 0 160 140', (g) => `
  <defs>${LG(g('sky'), [[0, '#bfe2fa'], [1, '#f2faff']])}<clipPath id="${g('c')}"><rect x="14" y="14" width="132" height="112"/></clipPath></defs>
  <rect x="6" y="6" width="148" height="128" rx="8" fill="#b07a4a" ${S}/>
  <rect x="14" y="14" width="132" height="112" fill="url(#${g('sky')})"/>
  <g clip-path="url(#${g('c')})"><path d="M108 0 Q132 -8 156 0 V44 H108 Z" fill="#c0504d" opacity=".9"/><g class="bw-blades">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 25} 132 26)"><rect x="129.5" y="26" width="5" height="104" fill="#8b623d"/><rect x="134.5" y="38" width="20" height="88" fill="#fbf8f2" stroke="#8b623d" stroke-width="2"/><path d="M134.5 60 h20 M134.5 82 h20 M134.5 104 h20" stroke="#c9b48e" stroke-width="1.6"/></g>`).join('')}<circle cx="132" cy="26" r="7" fill="#8b623d"/></g></g>
  <path d="M80 14 V126 M14 70 H146" stroke="#b07a4a" stroke-width="6"/>
  <rect x="0" y="124" width="160" height="12" rx="3" fill="#c99560" ${S}/>`);

// One roll on the baking tray; its colour (--bake) changes as it bakes.
export const ROLL = svg('0 0 64 50', `<ellipse class="roll-b" cx="32" cy="28" rx="27" ry="17" stroke="#8a5224" stroke-width="1.4"/>
  <path d="M19 24 q6 -7 13 -2 M31 20 q6 -7 13 -2" stroke="#fff3d6" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".7"/>
  <g class="roll-smoke" fill="#6b6b6b"><circle cx="24" cy="8" r="5"/><circle cx="36" cy="4" r="6"/><circle cx="46" cy="9" r="4"/></g>`);

// Pastry pairs: the back of a card, a paper bag from the bakery.
export const PAPER_BAG = svg('0 0 60 66', `<path d="M10 16 L13 60 Q13 63 16 63 H44 Q47 63 47 60 L50 16 Z" fill="#d9b27a" stroke="#8a6030" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M10 16 L14 6 H46 L50 16 Z" fill="#e8c992" stroke="#8a6030" stroke-width="1.4" stroke-linejoin="round"/><path d="M14 6 l2 10 M46 6 l-2 10 M22 6 l1 10 M30 6 v10 M38 6 l-1 10" stroke="#b88a4e" stroke-width="1" fill="none"/>
  <path d="M17 24 l1 30 M43 24 l-1 30" stroke="#b88a4e" stroke-width="1" opacity=".7"/>
  <circle cx="30" cy="39" r="9.5" fill="#fbf3e6" stroke="#c0574a" stroke-width="1.4"/><path d="M30 46 V34 M30 34 l-4 -3 M30 37 l4 -3 M30 40 l-4 -3 M30 43 l4 -3" stroke="#c0574a" stroke-width="1.3" stroke-linecap="round" fill="none"/>`);

// The washing-up: a dish seen from above, with stains to scrub off. Each stain is a <g class="ws-st" data-i>.
export const DISH_KINDS = ['plate', 'bowl', 'tray', 'mixing', 'tin'];
export const DISH = (kind, stains = []) => svg('0 0 100 100', `
  ${{
    plate: '<circle cx="50" cy="52" r="45" fill="rgba(40,70,90,.18)"/><circle cx="50" cy="50" r="45" fill="#fbfbf8" stroke="#b9c2cc" stroke-width="1.4"/><circle cx="50" cy="50" r="40" fill="none" stroke="#4f7fb8" stroke-width="1.6"/><circle cx="50" cy="50" r="31" fill="#f3f4f1" stroke="#d6dbe0" stroke-width="1.2"/><path d="M24 30 Q34 18 50 16" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
    bowl: '<circle cx="50" cy="52" r="45" fill="rgba(40,70,90,.18)"/><circle cx="50" cy="50" r="45" fill="#f4ead8" stroke="#a8916a" stroke-width="1.4"/><circle cx="50" cy="50" r="37" fill="#ead9bb" stroke="#c9b48c" stroke-width="1.2"/><circle cx="52" cy="53" r="26" fill="#e2cfab"/><path d="M22 34 Q30 20 46 15" stroke="#fffaf0" stroke-width="3" fill="none" stroke-linecap="round"/>',
    tray: '<rect x="5" y="15" width="90" height="72" rx="8" fill="rgba(40,70,90,.18)"/><rect x="5" y="13" width="90" height="72" rx="8" fill="#c2c8ce" stroke="#7d868f" stroke-width="1.4"/><rect x="11" y="19" width="78" height="60" rx="5" fill="#d6dbe0" stroke="#9aa3ab" stroke-width="1.2"/><path d="M16 24 H60" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>',
    mixing: '<circle cx="50" cy="52" r="45" fill="rgba(40,70,90,.18)"/><circle cx="50" cy="50" r="45" fill="#d4dadf" stroke="#7d868f" stroke-width="1.4"/><circle cx="50" cy="50" r="39" fill="#c3cad1"/><circle cx="50" cy="50" r="30" fill="#b6bec6"/><circle cx="50" cy="50" r="18" fill="#aab3bc"/><path d="M20 38 Q26 20 44 13 M28 62 Q24 52 26 44" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".75"/>',
    tin: '<circle cx="50" cy="52" r="44" fill="rgba(40,70,90,.18)"/><circle cx="50" cy="50" r="44" fill="#8f979e" stroke="#5f666d" stroke-width="1.4"/><circle cx="50" cy="50" r="38" fill="#7c848b" stroke="#6a7178" stroke-width="1"/><path d="M24 30 Q34 18 50 15" stroke="#c9d0d6" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  }[kind] || ''}
  ${stains.map(({ x, y, r, c }, i) => `<g class="ws-st" data-i="${i}"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${r1(x + r * 0.7)}" cy="${r1(y - r * 0.4)}" r="${r1(r * 0.55)}" fill="${c}"/><circle cx="${r1(x - r * 0.6)}" cy="${r1(y + r * 0.5)}" r="${r1(r * 0.5)}" fill="${c}"/><circle cx="${r1(x + r * 0.3)}" cy="${r1(y + r * 1.15)}" r="${r1(r * 0.22)}" fill="${c}"/><ellipse cx="${r1(x - r * 0.3)}" cy="${r1(y - r * 0.35)}" rx="${r1(r * 0.35)}" ry="${r1(r * 0.2)}" fill="#fff" opacity=".25"/></g>`).join('')}`);

// Mind the fire: the bread oven (flames and the loaf are changed while it bakes) and a heat gauge with its green zone.
export const FIRE_OVEN = svg('0 0 160 120', `<path d="M6 118 V70 C6 30 40 8 80 8 C120 8 154 30 154 70 V118 Z" fill="#c4643e" stroke="#7a3520" stroke-width="2"/>
  <g stroke="#9c4a2c" stroke-width="1.2" opacity=".6" fill="none"><path d="M10 96 H150 M8 76 H152 M14 56 H146 M26 38 H134 M46 22 H114"/><path d="M30 96 v22 M70 96 v22 M110 96 v22 M50 76 v20 M90 76 v20 M130 76 v20 M34 56 v20 M74 56 v20 M114 56 v20 M56 38 v18 M100 38 v18 M80 22 v16"/></g>
  <path d="M34 112 V84 C34 58 54 46 80 46 C106 46 126 58 126 84 V112 Z" fill="#e8d8c0" stroke="#7a3520" stroke-width="2"/>
  <path class="fg-in" d="M40 112 V86 C40 64 58 52 80 52 C102 52 120 64 120 86 V112 Z" fill="#2a1a14"/>
  <g class="fg-flames"><path d="M52 110 C44 100 50 88 56 80 C56 90 62 92 64 98 C66 90 70 86 72 78 C80 90 80 102 74 110 Z" fill="#f2832f"/><path d="M86 110 C80 98 88 86 94 76 C96 86 100 90 102 96 C104 90 108 88 110 84 C114 96 112 104 106 110 Z" fill="#f2832f"/>
    <path d="M56 110 C52 104 56 96 60 92 C62 98 66 100 68 104 C68 106 66 108 64 110 Z M90 110 C88 102 92 96 96 90 C98 96 104 100 102 110 Z" fill="#f9d04a"/></g>
  <path d="M42 110 H118" stroke="#6b5a4c" stroke-width="3" stroke-linecap="round"/>
  <ellipse class="fg-loaf" cx="80" cy="100" rx="22" ry="10" fill="#f6e7c8" stroke="#8a5224" stroke-width="1.4"/><path d="M68 97 q4 -5 8 -1 M80 95 q4 -5 8 -1" stroke="#fff3d6" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>
  <path d="M2 118 H158" stroke="#7a3520" stroke-width="3" stroke-linecap="round"/>`);
export const HEAT_GAUGE = ([lo, hi]) => {
  const pt = (v, r) => { const a = Math.PI * (1 - v / 100); return `${r1(60 + r * Math.cos(a))} ${r1(62 - r * Math.sin(a))}`; };
  const arc = (a, b, c) => `<path d="M${pt(a, 46)} A46 46 0 0 1 ${pt(b, 46)}" stroke="${c}" stroke-width="12" fill="none"/>`;
  return svg('0 0 120 72', `<path d="M8 62 A52 52 0 0 1 112 62 Z" fill="#fbf3e6" stroke="#c9b48c" stroke-width="1.4"/>
    ${arc(0, lo, '#6fb3e8')}${arc(lo, hi, '#5aae7a')}${arc(hi, Math.min(100, hi + 10), '#f2a33a')}${arc(Math.min(100, hi + 10), 100, '#d9534f')}
    <path d="M${pt(lo, 39)} L${pt(lo, 53)} M${pt(hi, 39)} L${pt(hi, 53)}" stroke="#2f6a3e" stroke-width="2"/>
    <g class="fg-needle"><path d="M60 62 L60 22" stroke="#3a2a20" stroke-width="3.2" stroke-linecap="round"/><circle cx="60" cy="62" r="5.5" fill="#3a2a20"/><circle cx="60" cy="62" r="2" fill="#e8d8c0"/></g>`);
};

export const PIGEON = paint('0 0 46 34', () => `
  <path d="M6 20 L0 15 L2 25 Z" fill="#6d778a"/>
  <path d="M6 20 Q8 8 22 10 Q34 8 38 16 Q36 26 24 28 Q12 30 6 20 Z" fill="#a3acbd" ${S}/>
  <path class="pg-wing" d="M12 16 Q22 9 31 18 Q22 23 12 16 Z" fill="#7d879b"/><path d="M16 17 h10 M18 19.4 h8" stroke="#5f687a" stroke-width=".9"/>
  <g class="pg-head"><path d="M30 15 q4 4 9 1" stroke="#6fb59a" stroke-width="2.4" fill="none"/><circle cx="36" cy="11" r="6" fill="#8a93a6" ${S}/><path d="M41.6 10.6 l4.4 1.6 l-4.4 1.4 Z" fill="#e8b04a"/><circle cx="37.6" cy="9.8" r="1.3" fill="#e0453a"/><circle cx="37.6" cy="9.8" r=".5" fill="#1d1d1d"/></g>
  <path d="M20 28 v4.6 M26 28 v4.6 M18 32.6 h4 M24 32.6 h4" stroke="#e07a6a" stroke-width="1.4" stroke-linecap="round"/>`);

// Hiding places in the park: a bush, a heap (leaves, snow or tall grass), the sandpit and a bin.
export const PARK_BUSH = () => { const sn = season(); return paint('0 0 110 70', (g) => {
  const c = { spring: ['#8fcf72', '#5fa35a'], summer: ['#7cc265', '#4d8f46'], autumn: ['#e8a33a', '#c0652a'], winter: ['#6a9f6a', '#3f6f45'] }[sn];
  return `<defs>${RG(g('b'), [[0, c[0]], [1, c[1]]], 0.4, 0.3, 0.8)}${SHADOW(g('sh'))}</defs>${shade(g('sh'), 55, 66, 50, 4)}
  <path d="M8 66 Q0 44 18 38 Q20 18 42 22 Q54 6 72 20 Q96 18 96 40 Q112 48 102 66 Z" fill="url(#${g('b')})" ${S}/>
  <path d="M6 56 C20 63 40 65 56 62 C72 65 92 63 104 55 C106 61 104 66 100 66 H10 C6 66 5 61 6 56 Z" fill="rgba(40,30,10,.16)"/>
  <path d="M24 38 C28 34 34 33 38 35 M50 28 C54 24 60 24 64 27 M74 32 C78 29 84 30 87 33 M34 50 C38 47 44 47 47 49 M62 48 C66 45 72 45 75 48 M84 50 C87 48 91 48 93 50" stroke="rgba(40,30,10,.2)" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M14 44 C16 38 20 35 25 35 M46 22 C50 16 58 14 64 16" stroke="#fff" opacity=".25" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  ${sn === 'winter' ? '<path d="M14 40 Q20 18 42 24 Q54 8 72 22 Q94 20 95 40 Q80 30 70 32 Q56 22 44 30 Q28 26 14 40 Z" fill="#fbfdff"/>'
    : sn === 'spring' ? [[30, 34], [58, 24], [80, 36], [44, 50], [70, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#f9c9da" stroke="#e08aa8" stroke-width=".8"/>`).join('')
      : sn === 'summer' ? [[30, 34], [58, 26], [82, 38], [46, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8" fill="#e0453a"/>`).join('') : ''}`; }); };
export const PARK_HEAP = () => { const sn = season(); return paint('0 0 100 50', (g) => `<defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 50, 47, 46, 3)}
  ${sn === 'winter' ? `<path d="M3 48 C6 36 15 29 27 30 C32 18 50 12 62 21 C74 17 90 26 97 48 Z" fill="#f7fbff" stroke="#b9cbdb" stroke-width="1.3"/>
      <path d="M58 48 C63 38 71 31 80 31.6 C88 34 94 40 97 48 Z M27 30 C33 34 36 40 35 48 H22 C26 42 28 36 27 30 Z" fill="#dce8f2"/>
      <path d="M12 38 C17 33 23 31.6 28 32.6 M36 22 C42 17.4 51 16.6 57 20.4 M66 22.6 C71 21 77 22 81 25" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M44 28 L40 12.6 M41.2 17 L36.4 14 M41.6 18.6 L45 14.4" stroke="#7a5233" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M38.6 28.6 Q44 26.4 49.4 28.6 Q44 31 38.6 28.6 Z" fill="#f7fbff"/>
      <g fill="#fff"><path d="M70 36 l1 -3 l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1 Z"/><path d="M20 42 l.7 -2 l.7 2 l2 .7 l-2 .7 l-.7 2 l-.7 -2 l-2 -.7 Z"/></g>`
    : sn === 'autumn' ? `<path d="M3 48 C8 34 18 28 30 29 C38 17 56 14 66 23 C80 20 93 30 97 48 Z" fill="#c9742a" ${S}/><path d="M60 48 C66 38 74 32 84 32.6 C91 36 95 42 97 48 Z" fill="#a95a1e" opacity=".55"/>
      ${[[14, 42, '#f2c14e', 20], [24, 34, '#c0392b', -30], [36, 27, '#e8933a', 50], [50, 21, '#f2c14e', -10], [62, 26, '#b5591a', 35], [74, 30, '#e8933a', -40], [86, 38, '#c0392b', 15], [30, 42, '#e8933a', 70], [48, 36, '#c0392b', -60], [66, 40, '#f2c14e', 25], [80, 44, '#e8933a', -20], [42, 46, '#b5591a', 40], [56, 30, '#e0a23a', 80]].map(([x, y, c, a]) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x - 6} ${y} C${x - 3} ${y - 4.6} ${x + 3} ${y - 4.6} ${x + 6} ${y} C${x + 3} ${y + 4.6} ${x - 3} ${y + 4.6} ${x - 6} ${y} Z" fill="${c}" stroke="rgba(60,40,30,.35)" stroke-width=".7"/><path d="M${x - 6} ${y} H${x + 5}" stroke="rgba(60,40,30,.35)" stroke-width=".6"/></g>`).join('')}`
      : `${Array.from({ length: 16 }, (_, i) => `<path d="M${8 + i * 5.6} 48 q${i % 2 ? 3 : -3} -18 ${i % 3 ? 4 : -2} -${24 + (i % 4) * 5}" stroke="${['#5fa35a', '#7cc265', '#4d8f46'][i % 3]}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`).join('')}
        ${sn === 'spring' ? '<circle cx="30" cy="20" r="3" fill="#f6d55c"/><circle cx="66" cy="16" r="3" fill="#fff"/>' : '<circle cx="40" cy="14" r="3" fill="#9ad0f5"/>'}`}`); };
export const SANDPIT = () => { const sn = season(); const snow = sn === 'winter'; return paint('0 0 150 60', (g) => `<defs>${SHADOW(g('sh'))}${LG(g('s'), snow ? [[0, '#ffffff'], [1, '#dde9f3']] : [[0, '#f6e2a8'], [1, '#e2c27a']])}</defs>${shade(g('sh'), 75, 57, 72, 4)}
  <path d="M20 20 H130 L146 46 H4 Z" fill="#c9935a" stroke="#8a5a30" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M25.4 24 H124.6 L136.4 43 H13.6 Z" fill="url(#${g('s')})" stroke="#9a6a3a" stroke-width="1"/>
  <path d="M4 46 H146 V55 Q146 57 144 57 H6 Q4 57 4 55 Z" fill="#a8713f" stroke="#7a4f26" stroke-width="1.2"/>
  <path d="M6 51.4 H144" stroke="#7a4f26" stroke-opacity=".35" stroke-width="1"/><path d="M22 47 l-1 9 M58 47 v9 M94 47 v9 M128 47 l1 9" stroke="#7a4f26" stroke-opacity=".25" stroke-width="1"/>
  <g fill="#b07a44" stroke="#7a4f26" stroke-width=".8"><rect x="2.6" y="43.4" width="9" height="5" rx="1.2"/><rect x="138.4" y="43.4" width="9" height="5" rx="1.2"/><rect x="17.6" y="18" width="7" height="4" rx="1"/><rect x="125.4" y="18" width="7" height="4" rx="1"/></g>
  ${snow ? '<path d="M20 20 H130 L146 46 H4 Z M25.4 24 H124.6 L136.4 43 H13.6 Z" fill="#fbfdff" fill-rule="evenodd" opacity=".9"/><path d="M4 46.4 Q40 44 75 46.4 T146 46.4" stroke="#fbfdff" stroke-width="2.6" fill="none"/>' : ''}
  <path d="M30 42 C34 30 52 26 62 34 C66 37 68 40 69 42 Z" fill="${snow ? '#f2f7fb' : '#ecd28e'}" stroke="${snow ? '#cddbe6' : '#c9a65a'}" stroke-width="1"/>
  ${snow ? '' : '<path d="M36 38 q5 -4 10 -1 M78 36 q6 -3 12 0 M96 40 q5 -2 10 0 M110 31 q4 -2 8 0" stroke="#c9a65a" stroke-width="1.1" fill="none" stroke-linecap="round"/><g fill="#d9bb72"><circle cx="72" cy="30" r=".8"/><circle cx="104" cy="35" r=".8"/><circle cx="44" cy="30.6" r=".8"/></g>'}
  <path d="M50.4 31 L57.4 9.4" stroke="#4f8fd6" stroke-width="2.6" stroke-linecap="round"/><path d="M53.6 9.2 H61.2" stroke="#3a6fb0" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M47 34.6 C46 31 47.6 27.6 51 28.4 C54.2 29.4 54.6 32.6 52.6 35.6 Z" fill="#3a6fb0" stroke="#2a4f80" stroke-width=".8"/>
  <path d="M93 41.6 L95 27.4 H113 L115 41.6 Q104 44 93 41.6 Z" fill="#e8577a" stroke="#a5304e" stroke-width="1.1"/>
  <ellipse cx="104" cy="27.4" rx="9" ry="2.6" fill="#c8405f" stroke="#a5304e" stroke-width="1"/><ellipse cx="104" cy="27.6" rx="7" ry="1.6" fill="${snow ? '#fbfdff' : '#e2c27a'}"/>
  <path d="M95.4 27.6 C95 18.4 113 18.4 112.6 27.6" stroke="#a5304e" stroke-width="1.4" fill="none"/><path d="M98 32 v7 M102 32.6 v7" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/>
  ${snow ? '<path d="M93.4 27 Q104 22 114.6 27 Q104 25.6 93.4 27 Z" fill="#fbfdff"/>' : ''}`); };
export const PARK_BIN = paint('0 0 44 70', (g) => `<defs>${SHADOW(g('sh'))}${LG(g('b'), [[0, '#4d8a5a'], [1, '#2f6a40']], 1, 0)}</defs>${shade(g('sh'), 22, 67, 18, 3)}
  <path d="M8 18 L11 66 H33 L36 18 Z" fill="url(#${g('b')})" ${S}/><path d="M16 24 v36 M22 24 v36 M28 24 v36" stroke="#245232" stroke-width="1.4" opacity=".6"/>
  <rect x="5" y="12" width="34" height="8" rx="3" fill="#3b7a4c" ${S}/><path d="M14 12 q8 -10 16 0" stroke="#3b7a4c" stroke-width="3" fill="none"/>`);

// The library: the librarian's desk and a pile of books for the library cat.
export const LIB_DESK = paint('0 0 300 170', (g) => `
  <defs>${LG(g('w'), [[0, '#9c6a3e'], [1, '#6e4524']])}${RG(g('l'), [[0, '#fff6c8', 0.9], [1, '#fff6c8', 0]], 0.5, 0, 1)}</defs>
  <path d="M60 46 L20 110 H140 L100 46 Z" fill="url(#${g('l')})" opacity=".55" class="lamp-light"/>
  <path d="M80 92 V60" stroke="#c9a24a" stroke-width="4"/><ellipse cx="80" cy="94" rx="16" ry="4" fill="#c9a24a" ${S}/>
  <path d="M54 52 Q80 30 106 52 Z" fill="#2f8a5a" ${S}/><path d="M60 50 Q80 36 100 50" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>
  ${[[170, 82, 70, '#c0504d'], [176, 70, 60, '#4f8fd6'], [172, 58, 66, '#f2a541'], [180, 46, 54, '#5aae7a']].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="12" rx="2" fill="${c}" ${S}/><path d="M${x + 6} ${y + 6} h${w - 12}" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>`).join('')}
  <rect x="256" y="78" width="16" height="16" rx="3" fill="#3b3b3b"/><rect x="252" y="90" width="24" height="6" rx="2" fill="#7a5233"/><circle cx="264" cy="74" r="5" fill="#7a5233"/>
  <rect x="2" y="94" width="296" height="74" rx="6" fill="url(#${g('w')})" ${S}/>
  <rect x="2" y="94" width="296" height="10" rx="4" fill="#b07a4a" ${S}/>
  ${[18, 114, 210].map((x) => `<rect x="${x}" y="114" width="78" height="44" rx="4" fill="none" stroke="#3f2a18" stroke-opacity=".4" stroke-width="2"/>`).join('')}`);
export const BOOK_PILE = paint('0 0 150 66', () => `
  ${[[6, 48, 138, '#4f8fd6'], [14, 34, 120, '#c0504d'], [10, 20, 128, '#5aae7a'], [20, 6, 108, '#f2a541']].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="14" rx="3" fill="${c}" ${S}/><rect x="${x + w - 10}" y="${y + 2}" width="8" height="10" fill="#fbf8f2"/><path d="M${x + 8} ${y + 7} h${w - 26}" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>`).join('')}`);

// The allotment: the shed, the scarecrow, the watering can and a garden bed at every stage.
export const SHED = () => { const sn = season(); return paint('0 0 200 200', (g) => `
  <defs>${LG(g('w'), [[0, '#8fbf7c'], [1, '#6a9a5a']], 1, 0)}${SHADOW(g('sh'))}</defs>${shade(g('sh'), 100, 194, 92, 6)}
  <rect x="24" y="70" width="152" height="124" fill="url(#${g('w')})" ${S}/>
  ${Array.from({ length: 9 }, (_, i) => `<path d="M${40 + i * 16} 72 V192" stroke="#4f7a44" stroke-opacity=".45" stroke-width="1.6"/>`).join('')}
  <path d="M8 76 L100 14 L192 76 Z" fill="#a5552f" ${S}/><path d="M24 70 L100 20 L176 70" stroke="#7a3a1e" stroke-opacity=".4" stroke-width="3" fill="none"/>
  ${sn === 'winter' ? '<path d="M8 76 L100 14 L192 76 L180 76 Q100 30 20 76 Z" fill="#fbfdff" stroke="#c9d8e4" stroke-width="1"/>' : ''}
  <rect x="96" y="104" width="50" height="90" rx="3" fill="#5a8a4e" ${S}/><path d="M100 110 L142 188 M142 110 L100 188" stroke="#3f6a36" stroke-width="3"/><circle cx="138" cy="150" r="3" fill="#f2c14e"/>
  <rect x="38" y="100" width="40" height="34" fill="#fff3c4" stroke="#4f7a44" stroke-width="3"/><path d="M58 100 v34 M38 117 h40" stroke="#4f7a44" stroke-width="2"/>
  <rect x="34" y="134" width="48" height="10" rx="2" fill="#a8713f"/>${sn === 'winter' ? '' : [42, 52, 62, 72].map((x, i) => `<circle cx="${x}" cy="132" r="4" fill="${['#e8577a', '#f2c14e', '#9a6ad0', '#e8577a'][i]}"/>`).join('')}
  <path d="M168 194 L186 100" stroke="#8b623d" stroke-width="4" stroke-linecap="round"/><path d="M178 102 h18 M180 102 v-8 M186 102 v-8 M192 102 v-8" stroke="#6b6b6b" stroke-width="2.4" stroke-linecap="round"/>`); };
export const SCARECROW = paint('0 0 110 180', (g) => `
  <defs>${SHADOW(g('sh'))}</defs>${shade(g('sh'), 55, 176, 20, 4)}
  <path d="M55 176 V40 M10 70 H100" stroke="#8b623d" stroke-width="6" stroke-linecap="round"/>
  <path d="M26 64 h58 l-6 60 h-46 Z" fill="#4f8fd6" stroke="#2f5f9a" stroke-width="2"/><rect x="36" y="88" width="14" height="14" fill="#f2a541" stroke="#b8752a" stroke-width="1"/><path d="M60 64 v60" stroke="#2f5f9a" stroke-width="1.4" stroke-dasharray="3 3"/>
  <path d="M24 66 l-14 6 l14 4 M86 66 l14 6 l-14 4" fill="#4f8fd6" stroke="#2f5f9a" stroke-width="1.4"/>
  <path d="M10 70 l-6 6 M10 70 l-8 0 M10 70 l-6 -5 M100 70 l6 6 M100 70 l8 0 M100 70 l6 -5 M40 124 l-3 10 M50 124 l0 10 M62 124 l1 10 M72 124 l3 10" stroke="#e8c26a" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="55" cy="44" r="17" fill="#f3d9a4" stroke="#b5925a" stroke-width="2"/>
  <path d="M46 42 l5 5 M51 42 l-5 5 M59 42 l5 5 M64 42 l-5 5" stroke="#5a4636" stroke-width="2" stroke-linecap="round"/><path d="M45 52 q10 6 20 0" stroke="#c0504d" stroke-width="2" fill="none" stroke-dasharray="2 2"/>
  <path d="M30 36 h50 l-8 -4 l-4 -22 h-26 l-4 22 Z" fill="#c9a24a" stroke="#8b6a2a" stroke-width="2"/><path d="M43 24 h26" stroke="#c0504d" stroke-width="4"/>
  <g class="crow"><path d="M86 62 q4 -12 14 -10 q8 2 6 10 Z" fill="#2b2b33"/><circle cx="102" cy="54" r="5" fill="#2b2b33"/><path d="M106 53 l6 2 l-6 2 Z" fill="#e8b04a"/><circle cx="103" cy="52.6" r="1" fill="#fff"/><path d="M86 62 l-8 -2 l4 4 Z" fill="#2b2b33"/></g>`);
export const WATER_CAN = paint('0 0 100 70', (g) => `
  <defs>${LG(g('c'), [[0, '#6aa8e8'], [1, '#3f78bd']])}</defs>
  <path d="M60 34 L92 12" stroke="#3f78bd" stroke-width="6" stroke-linecap="round"/><ellipse cx="94" cy="11" rx="5" ry="7" transform="rotate(-35 94 11)" fill="#2f5f9a"/>
  <path d="M14 26 h48 l-4 40 h-40 Z" fill="url(#${g('c')})" ${S}/><path d="M20 26 q18 -26 36 0" stroke="#2f5f9a" stroke-width="5" fill="none"/>
  <path d="M10 32 q-8 10 4 16" stroke="#2f5f9a" stroke-width="4" fill="none"/><path d="M20 36 h36" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>`);

// A raised garden bed. stage: -1 empty, 0 sown, 1 sprouts, 2 growing, 3 ready. crop: catnip or berries.
export const GARDEN_BED = ({ stage = -1, crop = 'catnip', wet = false }) => { const sn = season(); return paint('0 0 220 120', (g) => {
  const xs = [42, 86, 130, 174];
  const plant = (x) => {
    if (stage === 0) return `<ellipse cx="${x}" cy="74" rx="9" ry="3" fill="#5a3a22"/><circle cx="${x - 3}" cy="73" r="1.6" fill="#e8d6a0"/><circle cx="${x + 3}" cy="74" r="1.6" fill="#e8d6a0"/>`;
    if (stage === 1) return `<path d="M${x} 76 v-10 M${x} 68 q-8 -8 -12 -2 q6 4 12 2 M${x} 68 q8 -8 12 -2 q-6 4 -12 2" fill="#7cc265" stroke="#3f7f3a" stroke-width="1.4"/>`;
    const big = stage === 3 ? 1.25 : 0.85;
    const leaves = crop === 'catnip'
      ? [-40, -10, 20, 50, -70, 80].map((a) => `<ellipse cx="${x}" cy="${76 - 14 * big}" rx="${5 * big}" ry="${11 * big}" transform="rotate(${a} ${x} ${76 - 4 * big})" fill="#79b86a" stroke="#3f7f3a" stroke-width="1.2"/>`).join('')
      : [-50, 0, 50].map((a) => `<g transform="rotate(${a} ${x} 76)"><path d="M${x} 76 v-${16 * big}" stroke="#3f7f3a" stroke-width="2"/><circle cx="${x}" cy="${76 - 20 * big}" r="${7 * big}" fill="#5fa35a" stroke="#3f7f3a" stroke-width="1.2"/></g>`).join('');
    const ripe = stage < 3 ? '' : crop === 'catnip'
      ? [-14, 0, 14].map((dx) => `<path d="M${x + dx} ${54 - Math.abs(dx) / 3} v-16" stroke="#3f7f3a" stroke-width="2"/>${[0, 5, 10].map((dy) => `<ellipse cx="${x + dx}" cy="${40 - Math.abs(dx) / 3 + dy}" rx="3.4" ry="2.4" fill="#b79ae0" stroke="#7a5aa8" stroke-width=".8"/>`).join('')}`).join('')
      : [[-12, 70], [10, 72], [0, 64], [16, 62]].map(([dx, y]) => `<path d="M${x + dx - 4} ${y - 4} q4 14 8 0 Z" fill="#e0453a" stroke="#a5242a" stroke-width="1"/><path d="M${x + dx - 4} ${y - 4} h8 l-4 -3 Z" fill="#4d8a4a"/>`).join('');
    return leaves + ripe;
  };
  const soil = wet ? '#4a2e1c' : '#6b4428', clump = wet ? '#3a2314' : '#56361f';
  return `<defs>${SHADOW(g('sh'))}${LG(g('w'), [[0, '#b37a45'], [1, '#93602f']])}</defs>${shade(g('sh'), 110, 113, 106, 6)}
  <path d="M20 58 H200 L214 80 H6 Z" fill="#cf9a62" stroke="#8a5a30" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M25.6 62 H194.4 L205.4 77 H14.6 Z" fill="${soil}"/>
  <path d="M30 66 Q60 63.4 90 66 M120 65.6 Q150 63 186 65.6 M22 72 Q56 69 92 72 M118 72 Q156 69 200 72" stroke="${clump}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <g fill="${clump}"><ellipse cx="44" cy="69" rx="2.2" ry="1.1"/><ellipse cx="102" cy="67.6" rx="2" ry="1"/><ellipse cx="150" cy="70" rx="2.2" ry="1.1"/><ellipse cx="182" cy="67" rx="1.8" ry=".9"/></g>
  <path d="M6 80 H214 V108 Q214 112 210 112 H10 Q6 112 6 108 Z" fill="url(#${g('w')})" stroke="#7a4f26" stroke-width="1.3"/>
  <path d="M8 95.6 H212" stroke="#6a4220" stroke-opacity=".45" stroke-width="1.2"/><path d="M30 86 q10 -2 20 0 M120 101 q14 -2 28 0 M170 87 q8 -1.6 16 0" stroke="#6a4220" stroke-opacity=".25" stroke-width="1" fill="none"/>
  <g fill="#86552a" stroke="#5f3a1a" stroke-width=".9"><rect x="4.4" y="76" width="11" height="37" rx="2"/><rect x="204.6" y="76" width="11" height="37" rx="2"/><rect x="104.6" y="79" width="10.8" height="33.6" rx="1.6"/></g>
  <g fill="#c9a77a"><circle cx="10" cy="86" r="1"/><circle cx="10" cy="104" r="1"/><circle cx="210" cy="86" r="1"/><circle cx="210" cy="104" r="1"/><circle cx="110" cy="88" r="1"/><circle cx="110" cy="104" r="1"/></g>
  ${stage === -1 ? `<path d="M34 74 q38 -4 76 0 M114 74 q38 -4 76 0" stroke="${clump}" stroke-width="2" fill="none"/>` : xs.map(plant).join('')}
  ${wet ? '<g fill="#9ad0f5" opacity=".8"><circle cx="64" cy="70" r="1.6"/><circle cx="108" cy="66" r="1.6"/><circle cx="152" cy="70" r="1.6"/></g>' : ''}
  ${sn === 'winter' ? `<path d="M12 80 C14 22 206 22 208 80 Z" fill="rgba(232,244,255,.42)" stroke="rgba(150,185,215,.95)" stroke-width="2"/>
    <path d="M60 79 C60 44 70 37 76 36.4 M110 78 V35.6 M160 79 C160 44 150 37 144 36.4" stroke="rgba(150,185,215,.7)" stroke-width="1.4" fill="none"/>
    <path d="M36 60 C42 46 56 39 74 37" stroke="#fff" stroke-width="3" opacity=".75" fill="none" stroke-linecap="round"/><path d="M168 58 C170 52 172 48 176 45" stroke="#fff" stroke-width="2" opacity=".6" fill="none" stroke-linecap="round"/>
    <path d="M62 39.6 C86 33 134 33 158 39.6 C150 36.6 136 34 120 33.4 C112 31.6 106 31.6 98 33.4 C84 34 70 36.6 62 39.6 Z" fill="#fbfdff" stroke="#d4e2ee" stroke-width=".8"/>` : ''}`; }); };
