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

// ---- shop items -----------------------------------------------------------
export function itemSVG(item) {
  switch (item.kind === 'food' ? 'food' : item.id) {
    case 'food':
      return svg('0 0 80 80', `
        <path d="M18 14h44l4 58H14z" fill="${item.color}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M18 14l4-6h36l4 6" fill="#fff8" stroke="${O}" stroke-width="2"/>
        <rect x="22" y="30" width="36" height="22" rx="4" fill="#fffdf7"/>
        <path d="M30 41c3-5 9-6 13-3l6-4v14l-6-4c-4 3-10 2-13-3z" fill="${item.color}" opacity=".9"/>
        <text x="40" y="66" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">CAT FOOD</text>`);
    case 'bed-cushion':
      return svg('0 0 80 80', `<ellipse cx="40" cy="52" rx="32" ry="16" fill="#e98aa6" stroke="${O}" stroke-width="2"/><ellipse cx="40" cy="48" rx="22" ry="9" fill="#f6b8ca"/>`);
    case 'bed-basket':
      return svg('0 0 80 80', `<path d="M8 40h64l-6 24H14z" fill="#c9924f" stroke="${O}" stroke-width="2"/><path d="M14 48h52M12 56h56M24 40v24M40 40v24M56 40v24" stroke="#a87436" stroke-width="2"/><ellipse cx="40" cy="40" rx="32" ry="7" fill="#9ec5e8" stroke="${O}" stroke-width="2"/>`);
    case 'bed-igloo':
      return svg('0 0 80 80', `<path d="M8 66a32 34 0 0164 0z" fill="#8fb8a8" stroke="${O}" stroke-width="2"/><path d="M27 66a13 15 0 0126 0z" fill="#4c6b60"/><path d="M14 50h52M10 60h60" stroke="#7aa595" stroke-width="2"/>`);
    case 'toy-yarn':
      return svg('0 0 80 80', `<circle cx="38" cy="44" r="20" fill="#e2574c" stroke="${O}" stroke-width="2"/><path d="M22 34c10 4 22 4 32-2M20 46c12 5 26 4 36-3M26 58c9-10 18-26 20-33" stroke="#b83c33" stroke-width="2" fill="none"/><path d="M56 52c8 4 10 10 16 8" stroke="#e2574c" stroke-width="2.5" fill="none"/>`);
    case 'toy-mouse':
      return svg('0 0 80 80', `<path d="M14 52c0-14 16-22 30-16s14 18 10 22H18c-3 0-4-3-4-6z" fill="#a7a3a0" stroke="${O}" stroke-width="2"/><circle cx="24" cy="36" r="6" fill="#e9b8b8" stroke="${O}" stroke-width="2"/><circle cx="20" cy="46" r="2" fill="#222"/><path d="M54 56c10 2 14-8 20-4" stroke="#8b8784" stroke-width="2.5" fill="none" stroke-linecap="round"/>`);
    case 'toy-wand':
      return svg('0 0 80 80', `<path d="M10 72L46 26" stroke="#8b5a2b" stroke-width="4" stroke-linecap="round"/><path d="M46 26c-2-10 6-18 14-18-2 8-6 14-14 18zM46 26c8-6 18-4 22 2-8 2-14 2-22-2zM46 26c4 6 2 14-4 18-2-6-1-12 4-18z" fill="#5cb8b2" stroke="${O}" stroke-width="1.5"/>`);
    case 'treats':
      return svg('0 0 80 80', `<rect x="20" y="22" width="40" height="48" rx="8" fill="#f3e2c6" stroke="${O}" stroke-width="2"/><rect x="18" y="14" width="44" height="12" rx="4" fill="#d77a61" stroke="${O}" stroke-width="2"/><circle cx="32" cy="46" r="5" fill="#b5793f"/><circle cx="46" cy="40" r="5" fill="#b5793f"/><circle cx="44" cy="56" r="5" fill="#b5793f"/>`);
    case 'brush':
      return svg('0 0 80 80', `<rect x="12" y="28" width="40" height="22" rx="8" fill="#7a9cc6" stroke="${O}" stroke-width="2"/><path d="M52 39h18" stroke="#5c7aa0" stroke-width="7" stroke-linecap="round"/><path d="M18 50v8M24 50v8M30 50v8M36 50v8M42 50v8M48 50v8" stroke="#333" stroke-width="2"/>`);
    case 'harness':
      return svg('0 0 80 80', `<ellipse cx="30" cy="40" rx="16" ry="20" fill="none" stroke="#d9534f" stroke-width="6"/><path d="M44 34c14-8 22 4 28 18" stroke="#3a6ea5" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="44" cy="34" r="4" fill="#bbb" stroke="${O}"/>`);
    default:
      return svg('0 0 80 80', `<rect x="16" y="16" width="48" height="48" rx="8" fill="#ddd"/>`);
  }
}

// ---- furniture ------------------------------------------------------------
export const SOFA = svg('0 0 240 130', `
  <rect x="8" y="40" width="224" height="62" rx="18" fill="#6f8fb3" stroke="${O}" stroke-width="2"/>
  <rect x="26" y="14" width="188" height="56" rx="16" fill="#7f9fc3" stroke="${O}" stroke-width="2"/>
  <rect x="2" y="44" width="34" height="62" rx="14" fill="#6a89ad" stroke="${O}" stroke-width="2"/>
  <rect x="204" y="44" width="34" height="62" rx="14" fill="#6a89ad" stroke="${O}" stroke-width="2"/>
  <rect x="38" y="62" width="82" height="22" rx="8" fill="#89a9cc"/><rect x="122" y="62" width="82" height="22" rx="8" fill="#89a9cc"/>
  <rect x="22" y="104" width="10" height="20" rx="3" fill="#5b4632"/><rect x="208" y="104" width="10" height="20" rx="3" fill="#5b4632"/>`);

export const PLANT = svg('0 0 80 140', `
  <path d="M40 92C30 70 14 64 8 48c16 2 26 14 32 30M40 92c4-26 18-40 30-46-2 18-14 30-28 44M40 92c-6-30-2-54 6-74 8 22 4 48-6 74" fill="#6fae6a" stroke="#4d8a4a" stroke-width="2"/>
  <path d="M22 92h36l-6 42H28z" fill="#d28b5b" stroke="${O}" stroke-width="2"/>`);

export const SHELF = svg('0 0 140 20', `<rect x="0" y="2" width="140" height="10" rx="3" fill="#a87a4f" stroke="${O}" stroke-width="1.5"/><path d="M20 12l8 8M120 12l-8 8" stroke="#8b623d" stroke-width="3"/>`);

export const VASE = svg('0 0 50 70', `<path d="M17 6h16v6c8 6 12 16 10 30-2 16-8 24-18 24S9 58 7 42C5 28 9 18 17 12z" fill="#e0a86c" stroke="${O}" stroke-width="2"/><path d="M9 34h32" stroke="#c4864a" stroke-width="3"/><path d="M25 6c-4-6 2-10 6-6M25 6c2-6 10-6 10 0" stroke="#6fae6a" stroke-width="2.5" fill="none"/>`);

export const SHARDS = svg('0 0 90 30', `<path d="M8 26l10-14 8 14zM30 28l6-18 12 16zM56 27l12-10 6 12zM78 28l4-8 6 8z" fill="#e0a86c" stroke="${O}" stroke-width="1.5"/><path d="M40 26c6-4 10-3 14 0" stroke="#6fae6a" stroke-width="2.5" fill="none"/>`);

export const WINDOW = svg('0 0 120 110', `
  <rect x="4" y="4" width="112" height="96" rx="6" fill="#bfe3f5" stroke="#8b623d" stroke-width="6"/>
  <circle cx="86" cy="30" r="10" fill="#fff3b0"/>
  <path d="M10 76c18-14 32-14 52-2s34 8 48-4v30H10z" fill="#a8d5a2"/>
  <path d="M60 4v96M4 52h112" stroke="#8b623d" stroke-width="4"/>
  <rect x="0" y="98" width="120" height="10" rx="3" fill="#a87a4f"/>`);

export function bowlSVG(kind, level) {
  // level 0..1
  const fill = kind === 'water' ? '#6fb6e8' : '#b5793f';
  const color = kind === 'water' ? '#5b9bd5' : '#e86f5c';
  const h = 10 * level;
  return svg('0 0 70 34', `
    ${level > 0 ? `<ellipse cx="35" cy="${14 - h * 0.2}" rx="${24}" ry="5" fill="${fill}"/>` : ''}
    ${level > 0 && kind !== 'water' ? '<circle cx="28" cy="12" r="3" fill="#8f5a2a"/><circle cx="38" cy="11" r="3" fill="#8f5a2a"/><circle cx="44" cy="14" r="3" fill="#8f5a2a"/>' : ''}
    <path d="M6 14h58l-6 16H12z" fill="${color}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
    <text x="35" y="26" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">${kind === 'water' ? 'WATER' : 'FOOD'}</text>`);
}

// ---- people & buildings ---------------------------------------------------
export const VET = svg('0 0 120 200', `
  <circle cx="60" cy="40" r="26" fill="#f1c7a3" stroke="${O}" stroke-width="2"/>
  <path d="M34 36c0-20 12-28 26-28s26 8 26 28c-6-8-16-12-26-12s-20 4-26 12z" fill="#5a3d2b"/>
  <circle cx="51" cy="42" r="3" fill="#2a1d17"/><circle cx="69" cy="42" r="3" fill="#2a1d17"/>
  <path d="M52 54q8 6 16 0" stroke="#8a4b3a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M22 196V100c0-22 16-34 38-34s38 12 38 34v96z" fill="#fdfdfd" stroke="${O}" stroke-width="2"/>
  <path d="M60 66v130" stroke="${O}" stroke-width="1.5"/>
  <path d="M44 70c-6 28 0 46 16 46s22-18 16-46" stroke="#4a6fa5" stroke-width="3.5" fill="none"/>
  <circle cx="60" cy="118" r="6" fill="#9db4d6" stroke="#4a6fa5" stroke-width="2"/>
  <rect x="70" y="128" width="16" height="16" rx="2" fill="#e05a5a"/><path d="M78 131v10M73 136h10" stroke="#fff" stroke-width="3"/>`);

export const BUILDINGS = {
  home: svg('0 0 120 110', `
    <path d="M10 52L60 10l50 42" fill="#c8553d" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M20 46h80v58H20z" fill="#f6e3c4" stroke="${O}" stroke-width="2"/>
    <path d="M10 54L60 12l50 42" fill="none" stroke="#a53f2b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="50" y="70" width="20" height="34" rx="3" fill="#8b5a2b"/>
    <rect x="28" y="60" width="16" height="16" rx="2" fill="#bfe3f5" stroke="#8b623d" stroke-width="2"/>
    <rect x="76" y="60" width="16" height="16" rx="2" fill="#bfe3f5" stroke="#8b623d" stroke-width="2"/>`),
  vet: svg('0 0 120 110', `
    <rect x="14" y="30" width="92" height="74" rx="4" fill="#eef4fb" stroke="${O}" stroke-width="2"/>
    <rect x="10" y="22" width="100" height="14" rx="4" fill="#4a90c8"/>
    <circle cx="60" cy="60" r="16" fill="#fff" stroke="#e05a5a" stroke-width="3"/>
    <path d="M60 50v20M50 60h20" stroke="#e05a5a" stroke-width="6"/>
    <rect x="50" y="82" width="20" height="22" rx="2" fill="#9cc3e6" stroke="#4a90c8" stroke-width="2"/>`),
  shop: svg('0 0 120 110', `
    <rect x="12" y="38" width="96" height="66" rx="4" fill="#fff7e8" stroke="${O}" stroke-width="2"/>
    <path d="M8 26h104l-6 18H14z" fill="#5cb85c"/>
    <path d="M14 44c4 8 12 8 16 0 4 8 12 8 16 0 4 8 12 8 16 0 4 8 12 8 16 0 4 8 12 8 16 0" fill="#fff" stroke="#5cb85c" stroke-width="3"/>
    <rect x="22" y="60" width="34" height="26" rx="2" fill="#bfe3f5" stroke="#8b623d" stroke-width="2"/>
    <rect x="68" y="60" width="24" height="44" rx="2" fill="#9ccc9c" stroke="#4d8a4a" stroke-width="2"/>
    <text x="60" y="20" text-anchor="middle" font-size="13" font-weight="800" fill="#3d7a3d">SHOP</text>`),
};

export const LEASH_PERSON = svg('0 0 60 120', `
  <circle cx="30" cy="18" r="12" fill="#f1c7a3" stroke="${O}" stroke-width="2"/>
  <path d="M18 116l6-46h12l6 46" fill="#3a6ea5"/>
  <rect x="16" y="32" width="28" height="42" rx="10" fill="#e86f5c"/>
  <path d="M42 50l16 20" stroke="#f1c7a3" stroke-width="6" stroke-linecap="round"/>`);

// ---- kitchen & bedroom ------------------------------------------------------
export const COUNTER = svg('0 0 300 170', `
  <rect x="0" y="14" width="300" height="156" rx="4" fill="#c98f5a" stroke="${O}" stroke-width="2"/>
  <rect x="-2" y="0" width="304" height="18" rx="4" fill="#ece7df" stroke="${O}" stroke-width="2"/>
  <rect x="10" y="28" width="88" height="130" rx="6" fill="#d9a06a" stroke="${O}" stroke-width="1.5"/>
  <rect x="106" y="28" width="88" height="130" rx="6" fill="#d9a06a" stroke="${O}" stroke-width="1.5"/>
  <rect x="202" y="28" width="88" height="130" rx="4" fill="#4a3020"/>
  <path d="M202 92h88" stroke="#6b4a32" stroke-width="4"/>
  <rect x="214" y="58" width="22" height="32" rx="3" fill="#e86f5c"/><rect x="242" y="64" width="18" height="26" rx="3" fill="#8cc084"/><rect x="264" y="52" width="20" height="38" rx="3" fill="#f2c14e"/>
  <rect x="216" y="124" width="30" height="32" rx="3" fill="#f08a7e"/><rect x="252" y="130" width="26" height="26" rx="3" fill="#f3e2c6"/>
  <circle cx="88" cy="94" r="4" fill="#8b5a2b"/><circle cx="116" cy="94" r="4" fill="#8b5a2b"/>`);

export const UPPER_CABINETS = svg('0 0 300 90', `
  <rect x="0" y="0" width="146" height="86" rx="6" fill="#d9a06a" stroke="${O}" stroke-width="2"/>
  <rect x="154" y="0" width="146" height="86" rx="6" fill="#d9a06a" stroke="${O}" stroke-width="2"/>
  <circle cx="132" cy="68" r="4" fill="#8b5a2b"/><circle cx="168" cy="68" r="4" fill="#8b5a2b"/>`);

export const TABLE = svg('0 0 220 130', `
  <rect x="16" y="14" width="14" height="116" rx="3" fill="#8b5a2b"/><rect x="190" y="14" width="14" height="116" rx="3" fill="#8b5a2b"/>
  <rect x="0" y="0" width="220" height="16" rx="5" fill="#b07a4a" stroke="${O}" stroke-width="2"/>
  <rect x="150" y="-16" width="20" height="16" rx="3" fill="#fff" stroke="${O}" stroke-width="1.5"/><path d="M170 -12c8 0 8 9 0 9" stroke="${O}" stroke-width="2" fill="none"/>
  <ellipse cx="70" cy="-4" rx="28" ry="5" fill="#f3e2c6" stroke="${O}" stroke-width="1.5"/>`);

export const FRIDGE = svg('0 0 130 300', `
  <rect x="2" y="2" width="126" height="296" rx="14" fill="#e8eef2" stroke="${O}" stroke-width="2"/>
  <path d="M2 104h126" stroke="${O}" stroke-width="2"/>
  <rect x="106" y="40" width="8" height="44" rx="4" fill="#a9b6c0"/><rect x="106" y="124" width="8" height="70" rx="4" fill="#a9b6c0"/>
  <rect x="24" y="140" width="46" height="56" fill="#fffdf2" stroke="#d8d3c2" transform="rotate(-6 47 168)"/>
  <circle cx="47" cy="166" r="9" fill="#f2a65a"/><path d="M38 182h18" stroke="#8cc084" stroke-width="4"/>
  <circle cx="30" cy="36" r="6" fill="#e86f5c"/><circle cx="52" cy="30" r="6" fill="#5b9bd5"/>`);

export const BIGBED = svg('0 0 340 170', `
  <rect x="0" y="0" width="34" height="170" rx="8" fill="#8b5a2b" stroke="${O}" stroke-width="2"/>
  <rect x="20" y="118" width="316" height="34" rx="6" fill="#a87a4f" stroke="${O}" stroke-width="2"/>
  <rect x="24" y="152" width="14" height="18" fill="#6b4a32"/><rect x="316" y="152" width="14" height="18" fill="#6b4a32"/>
  <rect x="24" y="70" width="312" height="52" rx="10" fill="#fdfdfd" stroke="${O}" stroke-width="2"/>
  <ellipse cx="78" cy="72" rx="40" ry="16" fill="#fff" stroke="${O}" stroke-width="2"/>
  <path d="M120 64h206c6 0 10 4 10 10v48H120z" fill="#7fa7d9" stroke="${O}" stroke-width="2"/>
  <path d="M120 64v58" stroke="#6a92c4" stroke-width="6"/>`);

export const BOX = svg('0 0 130 100', `
  <polygon points="6,24 20,2 64,10 64,24" fill="#c8945a" stroke="${O}" stroke-width="1.5"/>
  <polygon points="66,24 66,10 110,2 124,24" fill="#c8945a" stroke="${O}" stroke-width="1.5"/>
  <rect x="2" y="22" width="126" height="78" rx="3" fill="#d6a66c" stroke="${O}" stroke-width="2"/>
  <path d="M2 40h126" stroke="#c08b52" stroke-width="2"/>
  <text x="65" y="74" text-anchor="middle" font-size="12" font-weight="800" fill="#a8743e">THIS SIDE UP</text>`);

export const WARDROBE = svg('0 0 180 330', `
  <rect x="0" y="0" width="180" height="318" rx="6" fill="#9c6b43" stroke="${O}" stroke-width="2"/>
  <rect x="8" y="10" width="80" height="300" rx="4" fill="#b07a4a" stroke="${O}" stroke-width="1.5"/>
  <circle cx="78" cy="160" r="5" fill="#6b4a32"/>
  <rect x="94" y="10" width="78" height="300" rx="3" fill="#3d2a1c"/>
  <path d="M98 40h70" stroke="#8b8b8b" stroke-width="3"/>
  <path d="M106 42l-6 50h26l-6-50zM130 42l-8 64h30l-8-64zM152 42l-6 44h20l-6-44z" fill="#e86f5c"/>
  <path d="M130 42l-8 64h30l-8-64z" fill="#7fa7d9"/><path d="M152 42l-6 44h20l-6-44z" fill="#f2c14e"/>
  <rect x="94" y="250" width="78" height="6" fill="#5a3b22"/>
  <rect x="10" y="316" width="16" height="14" fill="#6b4a32"/><rect x="154" y="316" width="16" height="14" fill="#6b4a32"/>`);

export const FRAME = svg('0 0 120 90', `
  <rect x="2" y="2" width="116" height="86" rx="4" fill="#fffaf0" stroke="#8b623d" stroke-width="6"/>
  <path d="M12 76l30-36 20 22 14-14 32 28z" fill="#8cc084"/><circle cx="88" cy="26" r="9" fill="#f2c14e"/>`);
