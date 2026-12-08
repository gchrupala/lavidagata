// Small hand-drawn SVG art: icons, shop items, furniture, buildings.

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
          <text x="40" y="52" text-anchor="middle" font-size="6.5" font-weight="800" fill="#6b4a32" font-family="sans-serif">CAT FOOD</text>
          <text x="40" y="66" text-anchor="middle" font-size="7.5" font-weight="800" fill="#fff" font-family="sans-serif">${item.ingredients[0].toUpperCase()}</text>`;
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

export const windowSVG = (curtain = '#e98a6c', curtainDark = '#c96c50') => paint('0 0 120 110', (g) => `
  <defs>
    ${LG(g('sky'), [[0, '#7cc0ec'], [1, '#d6effb']])}
    ${LG(g('fr'), [[0, '#fbf7f0'], [1, '#e2d8c8']])}
    ${LG(g('cu'), [[0, curtainDark], [0.25, curtain], [0.5, curtainDark], [0.75, curtain], [1, curtainDark]], 1, 0)}
    ${RG(g('sun'), [[0, '#fff8c8'], [0.5, '#ffe98a', 0.9], [1, '#ffe98a', 0]])}
  </defs>
  <rect x="0" y="0" width="120" height="104" rx="4" fill="url(#${g('fr')})" ${S}/>
  <rect x="8" y="8" width="104" height="88" fill="url(#${g('sky')})"/>
  <circle cx="88" cy="28" r="16" fill="url(#${g('sun')})"/>
  <g fill="#fff" opacity=".9"><circle cx="28" cy="28" r="7"/><circle cx="36" cy="25" r="9"/><circle cx="45" cy="29" r="6"/><rect x="24" y="28" width="26" height="7" rx="3.5"/></g>
  <path d="M8 70 C30 58 52 60 72 66 S102 62 112 58 V96 H8 Z" fill="#9ccf8a"/>
  <path d="M8 82 C34 72 66 76 112 70 V96 H8 Z" fill="#7cbb6b"/>
  <rect x="80" y="54" width="3" height="14" fill="#7a5233"/><circle cx="81.5" cy="50" r="9" fill="#5f9f50"/><circle cx="78" cy="53" r="5" fill="#6fae5c"/>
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
  <path d="M-12 58 Q0 64 10 56 M132 58 Q120 64 110 56" stroke="#f2c14e" stroke-width="3.5" fill="none" stroke-linecap="round"/>`);

export const WINDOW = windowSVG();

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
  shop: paint('0 0 120 110', (g) => `
    <defs>${LG(g('wall'), [[0, '#fffaf0'], [1, '#efe2c8']])}${LG(g('gl'), [[0, '#e3f4fb'], [1, '#a9d3ea']])}</defs>
    <rect x="12" y="34" width="96" height="70" rx="3" fill="url(#${g('wall')})" ${S}/>
    <rect x="16" y="6" width="88" height="20" rx="5" fill="#3d7a3d" ${S}/>
    <text x="60" y="21" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="sans-serif" letter-spacing="1">SHOP</text>
    <path d="M8 26 h104 l-4 16 H12 Z" fill="#5cb85c" ${S}/>
    <path d="M20 26 l-2 16 M36 26 l-1 16 M52 26 v16 M68 26 v16 M84 26 l1 16 M100 26 l2 16" stroke="#fff" stroke-width="7"/>
    <path d="M12 42 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0" fill="#5cb85c" stroke="#3d7a3d" stroke-width="1"/>
    <rect x="20" y="56" width="40" height="34" rx="2" fill="url(#${g('gl')})" stroke="#8b623d" stroke-width="2.5"/>
    <rect x="26" y="74" width="9" height="14" rx="1.5" fill="#f2c14e"/><rect x="37" y="70" width="9" height="18" rx="1.5" fill="#e86f5c"/><rect x="48" y="76" width="8" height="12" rx="1.5" fill="#8cc084"/>
    <path d="M24 86 L40 58" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>
    <rect x="68" y="56" width="30" height="48" rx="2" fill="url(#${g('gl')})" stroke="#3d7a3d" stroke-width="2.5"/>
    <path d="M83 56 v48" stroke="#3d7a3d" stroke-width="2"/><circle cx="80" cy="82" r="1.6" fill="#3d7a3d"/><circle cx="86" cy="82" r="1.6" fill="#3d7a3d"/>
    <path d="M12 104 h96" stroke="#c9b48e" stroke-width="2"/>`),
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

export const TREE = (kind = 0) => paint('0 0 60 70', (g) => kind === 1
  ? `<defs>${LG(g('p'), [[0, '#5fa35a'], [1, '#2f6f3a']], 1, 0)}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 32, 66, 20, 4)}<rect x="27" y="52" width="6" height="14" fill="#7a5233"/>
    <path d="M30 2 L46 28 H38 L52 46 H40 L54 60 H6 L20 46 H8 L22 28 H14 Z" fill="url(#${g('p')})" ${S}/>`
  : `<defs>${RG(g('c'), [[0, '#9ad083'], [0.6, '#5fa35a'], [1, '#3f7f3a']], 0.4, 0.35, 0.7)}${SHADOW(g('sh'))}</defs>
    ${shade(g('sh'), 32, 64, 22, 5)}<path d="M27 64 L29 40 h4 L35 64 Z" fill="#7a5233"/>
    <circle cx="20" cy="34" r="14" fill="url(#${g('c')})"/><circle cx="40" cy="34" r="14" fill="url(#${g('c')})"/><circle cx="30" cy="22" r="17" fill="url(#${g('c')})" ${S}/>
    <circle cx="24" cy="16" r="4" fill="#fff" opacity=".2"/><g fill="#e2574c"><circle cx="22" cy="30" r="2"/><circle cx="38" cy="24" r="2"/><circle cx="32" cy="38" r="2"/></g>`);

export const POND = paint('0 0 160 90', (g) => `
  <defs>${RG(g('w'), [[0, '#bfe6f7'], [0.7, '#7cc0e4'], [1, '#5aa4d0']], 0.45, 0.4, 0.6)}</defs>
  <ellipse cx="80" cy="48" rx="76" ry="38" fill="#d8c59a"/>
  <ellipse cx="80" cy="45" rx="70" ry="33" fill="url(#${g('w')})"/>
  <path d="M40 40 q10 -4 20 0 M90 56 q10 -4 20 0 M70 30 q8 -3 16 0" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/>
  <ellipse cx="112" cy="36" rx="9" ry="5" fill="#6fae6a"/><path d="M112 36 l9 -2" stroke="#7cc0e4" stroke-width="2"/>
  <circle cx="114" cy="34" r="2.5" fill="#f6b8ca"/>
  <ellipse cx="50" cy="58" rx="7" ry="4" fill="#6fae6a"/>
  <path d="M8 46 v-16 M13 44 v-20 M146 50 v-14 M151 48 v-18" stroke="#4d8a4a" stroke-width="2.5" stroke-linecap="round"/>
  <ellipse cx="13" cy="24" rx="2.5" ry="6" fill="#8b5a2b"/><ellipse cx="151" cy="30" rx="2.5" ry="6" fill="#8b5a2b"/>`);

export const VET_POSTER = paint('0 0 90 120', (g) => `
  <defs>${LG(g('bg'), [[0, '#fff8ea'], [1, '#f6e6c8']])}</defs>
  <rect x="2" y="2" width="86" height="116" rx="3" fill="url(#${g('bg')})" ${S}/>
  <circle cx="45" cy="6" r="3" fill="#e2574c"/>
  <path d="M45 72 C20 56 18 34 32 28 C40 25 45 32 45 36 C45 32 50 25 58 28 C72 34 70 56 45 72 Z" fill="#f08a9a" ${S}/>
  <g fill="#fff"><ellipse cx="45" cy="52" rx="7" ry="5.5"/><circle cx="37" cy="44" r="2.8"/><circle cx="42" cy="40" r="2.8"/><circle cx="48" cy="40" r="2.8"/><circle cx="53" cy="44" r="2.8"/></g>
  <text x="45" y="90" text-anchor="middle" font-size="9" font-weight="800" fill="#6b4a32" font-family="sans-serif">HEALTHY CATS</text>
  <text x="45" y="102" text-anchor="middle" font-size="9" font-weight="800" fill="#6b4a32" font-family="sans-serif">ARE HAPPY CATS</text>`);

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

BUILDINGS.asylum = paint('0 0 120 110', (g) => `
  <defs>${LG(g('wall'), [[0, '#fde9dc'], [1, '#f0c9b0']])}${LG(g('roof'), [[0, '#a98ad6'], [1, '#6f52a0']])}${LG(g('win'), [[0, '#fff3c4'], [1, '#f6d77a']])}</defs>
  <rect x="10" y="38" width="100" height="66" rx="3" fill="url(#${g('wall')})" ${S}/>
  <path d="M2 42 L22 16 H98 L118 42 Z" fill="url(#${g('roof')})" ${S}/>
  <path d="M40 16 L36 6 L46 13 Z M80 16 L84 6 L74 13 Z" fill="#6f52a0"/>
  <rect x="30" y="20" width="60" height="16" rx="5" fill="#fff" ${S}/>
  <text x="60" y="32" text-anchor="middle" font-size="9" font-weight="800" fill="#6f52a0" font-family="sans-serif">CATS</text>
  <rect x="48" y="70" width="24" height="34" rx="11" fill="#8b5a2b" ${S}/><circle cx="67" cy="88" r="1.6" fill="#f2c14e"/>
  <rect x="18" y="52" width="22" height="20" rx="3" fill="url(#${g('win')})" stroke="#8b623d" stroke-width="2"/>
  <rect x="80" y="52" width="22" height="20" rx="3" fill="url(#${g('win')})" stroke="#8b623d" stroke-width="2"/>
  <path d="M23 52 v20 M28 52 v20 M33 52 v20 M85 52 v20 M90 52 v20 M95 52 v20" stroke="#8b623d" stroke-width="1.4"/>
  <path d="M24 66 l3 -6 l3 6 Z M86 66 l3 -6 l3 6 Z" fill="#3b2f2a"/><circle cx="27" cy="68" r="3.5" fill="#3b2f2a"/><circle cx="89" cy="68" r="3.5" fill="#e8954a"/>
  <path d="M54 50 c0 -3 4 -4 6 -1 c2 -3 6 -2 6 1 c0 3 -6 6 -6 6 s-6 -3 -6 -6 Z" fill="#e86f8c"/>
  <path d="M2 104 h116" stroke="#c9b48e" stroke-width="2"/>`);

// ---- the player ----------------------------------------------------------------
// A girl by default; hair, skin and clothes come from the player's look.
// Poses: stand, reach (arm forward), leash, wave, sneak (crouching forward).
export function ownerSVG(look, pose = 'stand') {
  const L = look;
  return paint('0 0 80 150', (g) => {
    const skin = L.skin, hc = L.hairColor, top = L.top, bc = L.bottomColor;
    const sk = `fill="${skin}" stroke="rgba(90,50,30,.35)" stroke-width="1.2"`;
    const hairBack = {
      pony: `<path d="M27 16 C14 20 10 38 16 52 C19 44 22 32 30 24 Z" fill="${hc}"/><circle cx="27" cy="18" r="3.2" fill="${top}"/>`,
      long: `<path d="M23 22 C18 40 19 58 24 64 L52 64 C57 58 58 40 53 22 Z" fill="${hc}"/>`,
      bob: `<path d="M23 22 C21 34 22 42 26 46 H50 C54 42 55 34 53 22 Z" fill="${hc}"/>`,
      buns: '',
      curly: `<g fill="${hc}"><circle cx="24" cy="30" r="6"/><circle cx="52" cy="30" r="6"/><circle cx="25" cy="40" r="5"/><circle cx="51" cy="40" r="5"/></g>`,
      short: '',
    }[L.hair] || '';
    const hairFront = {
      pony: `<path d="M24 27 C21 9 55 7 53 25 C48 18 40 15 33 18 C30 21 27 23 24 27 Z" fill="${hc}"/>`,
      long: `<path d="M24 28 C21 9 55 7 53 26 C49 19 42 15 36 19 C32 23 28 25 24 28 Z" fill="${hc}"/>`,
      bob: `<path d="M24 28 C21 9 55 7 53 27 C50 21 47 17 40 17 C34 17 28 21 24 28 Z" fill="${hc}"/>`,
      buns: `<g fill="${hc}"><circle cx="28" cy="11" r="7"/><circle cx="49" cy="11" r="7"/></g><path d="M24 27 C21 10 55 8 53 25 C48 18 40 16 33 18 C29 21 27 23 24 27 Z" fill="${hc}"/>`,
      curly: `<g fill="${hc}"><circle cx="28" cy="16" r="7"/><circle cx="38" cy="12" r="8"/><circle cx="48" cy="16" r="7"/><circle cx="25" cy="23" r="5"/><circle cx="52" cy="23" r="5"/></g>`,
      short: `<path d="M25 24 C23 10 53 9 52 23 C46 18 34 17 25 24 Z" fill="${hc}"/>`,
    }[L.hair] || '';
    const legs = L.bottom === 'trousers'
      ? `<g class="legs"><path d="M28 84 h10 l-1 54 h-8 Z" fill="${bc}"/><path d="M39 84 h10 l-1 54 h-8 Z" fill="${bc}" filter="brightness(.9)"/></g>`
      : `<g class="legs"><rect x="30" y="94" width="7" height="44" rx="3" ${sk}/><rect x="40" y="94" width="7" height="44" rx="3" ${sk}/></g>
         ${L.bottom === 'shorts' ? `<path d="M26 82 h26 l1 20 h-12 l-2 -8 l-2 8 h-12 Z" fill="${bc}"/>` : `<path d="M25 82 H52 L59 108 Q39 113 18 108 Z" fill="${bc}"/><path d="M30 86 l-4 20 M39 86 v22 M48 86 l4 20" stroke="rgba(0,0,0,.12)" stroke-width="1.5"/>`}`;
    const arm = (x1, y1, x2, y2, back = false) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${top}" stroke-width="8" stroke-linecap="round" ${back ? 'opacity=".85"' : ''}/><circle cx="${x2 + (x2 - x1) * 0.12}" cy="${y2 + (y2 - y1) * 0.12}" r="4" ${sk}/>`;
    const right = {
      stand: arm(50, 50, 54, 80), reach: arm(50, 50, 66, 66), leash: arm(50, 50, 64, 72),
      wave: arm(50, 50, 60, 28), sneak: arm(50, 50, 68, 62),
    }[pose] || arm(50, 50, 54, 80);
    const left = pose === 'sneak' ? arm(28, 50, 58, 66, true) : arm(28, 50, 22, 80, true);
    const body = `
      ${left}
      <rect x="35" y="36" width="7" height="10" ${sk}/>
      <rect x="24" y="44" width="29" height="42" rx="11" fill="url(#${g('top')})" stroke="rgba(60,40,30,.3)" stroke-width="1.2"/>
      ${hairBack}
      <circle cx="38" cy="27" r="14" fill="url(#${g('skin')})" stroke="rgba(90,50,30,.35)" stroke-width="1.2"/>
      <circle cx="33" cy="28" r="1.9" fill="#2a1d17"/><circle cx="44" cy="28" r="1.9" fill="#2a1d17"/>
      <circle cx="30" cy="33" r="2.6" fill="#f08a8a" opacity=".45"/><circle cx="47" cy="33" r="2.6" fill="#f08a8a" opacity=".45"/>
      <path d="M35 34 q3.5 3 7 0" stroke="#8a4b3a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      ${hairFront}
      ${right}`;
    return `<defs>${RG(g('skin'), [[0, skin], [1, skin]], 0.45, 0.4, 0.6)}${LG(g('top'), [[0, top], [1, top]])}${SHADOW(g('sh'))}</defs>
      ${shade(g('sh'), 40, 145, 22, 4)}
      ${legs}
      <path d="M27 137 h12 v5 h-14 Z M38 137 h12 v5 h-11 Z" fill="#3b2f2a"/>
      ${pose === 'sneak' ? `<g transform="rotate(14 38 96) translate(0 8)">${body}</g>` : body}`;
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

export const GARDEN_TREE = paint('0 0 230 340', (g) => `
  <defs>${RG(g('c'), [[0, '#9ad083'], [0.6, '#5fa35a'], [1, '#3f7f3a']], 0.4, 0.35, 0.7)}${LG(g('tr'), [[0, '#8b5a2b'], [1, '#6a4020']], 1, 0)}${SHADOW(g('sh'))}</defs>
  ${shade(g('sh'), 110, 334, 90, 7)}
  <path d="M92 334 C98 260 96 200 88 160 L112 150 C118 200 120 260 128 334 Z" fill="url(#${g('tr')})" ${S}/>
  <path d="M104 180 C130 170 150 150 168 136" stroke="#7a4f26" stroke-width="12" stroke-linecap="round" fill="none"/>
  <circle cx="60" cy="110" r="52" fill="url(#${g('c')})"/><circle cx="160" cy="100" r="56" fill="url(#${g('c')})"/><circle cx="110" cy="62" r="62" fill="url(#${g('c')})" ${S}/>
  <circle cx="90" cy="40" r="12" fill="#fff" opacity=".18"/>
  <g fill="#e2574c"><circle cx="70" cy="90" r="5"/><circle cx="140" cy="70" r="5"/><circle cx="170" cy="120" r="5"/><circle cx="104" cy="110" r="5"/></g>
  <path d="M158 136 v26" stroke="#6b4a32" stroke-width="1.8"/>
  <path d="M142 162 h32 l-4 26 h-24 Z" fill="#f4ead6" ${S}/><path d="M138 162 l20 -12 l20 12 Z" fill="#c0504d" ${S}/><path d="M146 176 h24" stroke="#c9a44a" stroke-width="4"/>
  <g class="bird b1"><path d="M136 156 c0 -8 12 -10 16 -2 l6 -2 l-4 5 c0 6 -8 8 -14 6 Z" fill="#4f8fd6" stroke="#2f5f9f" stroke-width="1"/><circle cx="146" cy="152" r="1.3" fill="#111"/><path d="M152 154 l5 0" stroke="#f2a541" stroke-width="2"/></g>
  <g class="bird b2"><path d="M60 64 c0 -8 12 -10 16 -2 l6 -2 l-4 5 c0 6 -8 8 -14 6 Z" fill="#e86f5c" stroke="#a5402f" stroke-width="1"/><circle cx="70" cy="60" r="1.3" fill="#111"/><path d="M76 62 l5 0" stroke="#f2a541" stroke-width="2"/></g>`);

export const FLOWER_BED = paint('0 0 230 90', (g) => `
  <defs>${LG(g('s'), [[0, '#8a5a3a'], [1, '#5f3a22']])}</defs>
  <path d="M6 70 Q115 46 224 70 L220 86 H10 Z" fill="url(#${g('s')})" ${S}/>
  ${Array.from({ length: 9 }, (_, i) => { const x = 20 + i * 24, h = 26 + ((i * 37) % 22); const c = ['#e86f8c', '#f2c14e', '#9a6ad0', '#f08a3c', '#fff'][i % 5]; return `<path d="M${x} 70 V${70 - h}" stroke="#4d8a4a" stroke-width="3"/><path d="M${x} ${70 - h * 0.5} q-8 -4 -10 -10 q8 0 10 8" fill="#5fa35a"/><g fill="${c}"><circle cx="${x - 5}" cy="${70 - h}" r="5"/><circle cx="${x + 5}" cy="${70 - h}" r="5"/><circle cx="${x}" cy="${65 - h}" r="5"/><circle cx="${x}" cy="${75 - h}" r="5"/></g><circle cx="${x}" cy="${70 - h}" r="3.5" fill="#f6d77a"/>`; }).join('')}
  <g class="butterfly"><path d="M150 18 c-8 -10 -16 -2 -10 4 c-6 6 2 12 10 2 c8 10 16 4 10 -2 c6 -6 -2 -14 -10 -4 Z" fill="#f2a541" stroke="#a5652a" stroke-width="1"/></g>`);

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

export const DUCK = svg('0 0 80 56', '<path d="M14 34 c0 -14 30 -16 40 -6 c6 -10 22 -6 22 6 c0 14 -20 20 -40 20 c-14 0 -22 -6 -22 -20 Z" fill="#f4f1ea" stroke="#9a948a" stroke-width="1.5"/><path d="M20 34 c8 -6 22 -6 30 2" stroke="#c9c2b6" stroke-width="2" fill="none"/><circle cx="62" cy="20" r="11" fill="#3d8a4a" stroke="#2a5f33" stroke-width="1.2"/><path d="M71 20 l9 2 l-9 3 Z" fill="#f2a541"/><circle cx="64" cy="17" r="1.8" fill="#111"/><path d="M53 28 h16" stroke="#fff" stroke-width="2.5"/>');
export const FISH = svg('0 0 60 30', '<path d="M4 15 c10 -14 30 -14 40 0 c-10 14 -30 14 -40 0 Z M44 15 l14 -10 v20 Z" fill="#7fb3d5" stroke="#3f7fb0" stroke-width="1.5"/><circle cx="14" cy="13" r="2" fill="#111"/><path d="M20 8 q4 7 0 14" stroke="#3f7fb0" stroke-width="1.2" fill="none"/>');
export const FROG = svg('0 0 50 36', '<ellipse cx="25" cy="24" rx="18" ry="10" fill="#6fbf5a" stroke="#3d7a3d" stroke-width="1.5"/><circle cx="16" cy="13" r="6" fill="#6fbf5a" stroke="#3d7a3d" stroke-width="1.5"/><circle cx="34" cy="13" r="6" fill="#6fbf5a" stroke="#3d7a3d" stroke-width="1.5"/><circle cx="16" cy="12" r="2.5" fill="#111"/><circle cx="34" cy="12" r="2.5" fill="#111"/><path d="M18 26 q7 4 14 0" stroke="#2f5f33" stroke-width="1.5" fill="none"/>');
export const LILY = svg('0 0 60 26', '<ellipse cx="30" cy="14" rx="28" ry="10" fill="#5fa35a" stroke="#3d7a3d" stroke-width="1.2"/><path d="M30 14 L58 10 L54 18 Z" fill="#7cc0e4"/><g fill="#f6b8ca"><ellipse cx="22" cy="10" rx="4" ry="7" transform="rotate(-30 22 10)"/><ellipse cx="28" cy="8" rx="4" ry="7"/><ellipse cx="34" cy="10" rx="4" ry="7" transform="rotate(30 34 10)"/></g>');
