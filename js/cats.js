// Cat generation and procedural SVG drawing.
import { BREEDS, COATS, PERSONALITIES, NAMES, ALLERGENS, SCARS, RULES } from './data.js';
import { rand, randInt, chance, pick, pickWeighted, clamp, shuffle } from './util.js';

let nextId = Date.now() % 100000;

export function generateCat(usedNames = new Set()) {
  const breed = pickWeighted(Object.entries(BREEDS).map(([k, v]) => [k, v.weight]));
  const b = BREEDS[breed];
  const coat = pick(b.coats);
  const c = COATS[coat];
  const ageYears = pickWeighted([[0, 3], [1, 3], [2, 2], [3, 2], [4, 2], [5, 2], [6, 1.5], [7, 1.5], [8, 1], [9, 1], [10, 1], [11, 0.8], [12, 0.8]]);
  const personality = pick(Object.keys(PERSONALITIES));

  let eyes;
  const eyeChoice = pick(b.eyes || c.eyes);
  if (eyeChoice === 'odd') eyes = ['#5aa9e6', '#e8c547'];
  else eyes = [eyeChoice, eyeChoice];

  let name = null;
  if (chance(0.6)) {
    const free = NAMES.filter((n) => !usedNames.has(n));
    name = pick(free.length ? free : NAMES);
    usedNames.add(name);
  }

  // Younger cats cost more; every cat costs less than RULES.maxCatPrice.
  const purebred = breed !== 'Mixed';
  const price = clamp(Math.round((820 - ageYears * 52 + (purebred ? 60 : 0) + rand(-25, 25)) / 5) * 5, 150, RULES.maxCatPrice);

  const sizeBase = rand(b.size[0], b.size[1]);
  const size = ageYears === 0 ? sizeBase * 0.72 : ageYears === 1 ? sizeBase * 0.88 : sizeBase;

  // Hidden facts the vet reveals.
  const allergies = chance(0.5) ? [] : shuffle(ALLERGENS).slice(0, chance(0.7) ? 1 : 2);
  const scars = chance(0.35 + ageYears * 0.04) ? pick(SCARS) : null;
  const sickRisk = pickWeighted([['low', 5], ['medium', 3], ['high', 2 + ageYears * 0.2]]);

  return {
    id: nextId++,
    name,
    breed,
    coat,
    eyes,
    ageYears,
    ageDays: randInt(0, RULES.daysPerYear - 1),
    personality,
    size: +size.toFixed(2),
    price,
    patches: makePatches(c),
    hidden: { allergies, scars, sickRisk },
    mood: 'calm',
  };
}

function makePatches(c) {
  if (c.patches) {
    const n = randInt(4, 7);
    return Array.from({ length: n }, () => ({
      x: rand(60, 140), y: rand(40, 175), r: rand(10, 22), color: pick(c.patches),
    }));
  }
  if (c.spots) {
    return Array.from({ length: 14 }, () => ({ x: rand(66, 134), y: rand(108, 178), r: rand(3, 5.5) }));
  }
  return [];
}

export function generateShelter() {
  const used = new Set();
  return Array.from({ length: RULES.shelterSize }, () => generateCat(used));
}

export const ageLabel = (cat) => {
  if (cat.ageYears === 0) return 'Under 1 year (kitten)';
  return `${cat.ageYears} year${cat.ageYears === 1 ? '' : 's'}`;
};

export const shortAge = (cat) => (cat.ageYears === 0 ? 'kitten' : `${cat.ageYears} yr${cat.ageYears === 1 ? '' : 's'}`);

export const raceLabel = (cat) => (cat.breed === 'Mixed' ? `Mixed (${COATS[cat.coat].label.toLowerCase()})` : cat.breed);

export const moodFor = (cat) => {
  const p = PERSONALITIES[cat.personality];
  return pickWeighted([['hiss', p.hiss], ['purr', p.purr], ['calm', Math.max(0.15, 1 - p.hiss - p.purr)]]);
};

// ---------------------------------------------------------------------------
// SVG drawing. A front-facing sitting cat in a 200x200 viewBox.
// mood: calm | purr | hiss | sleep | happy
// ---------------------------------------------------------------------------
const OUTLINE = 'rgba(55,35,25,.32)';

export function catSVG(cat, mood = 'calm', uid = '') {
  const b = BREEDS[cat.breed];
  const c = COATS[cat.coat];
  const id = `cat${cat.id}${uid}`;
  const w = b.slim ? 0.86 : b.chubby ? 1.14 : b.fluffy ? 1.1 : 1;
  const ear = b.ears || 1;
  const kitten = cat.ageYears === 0;
  const isDark = ['black', 'tuxedo', 'tortie'].includes(cat.coat);
  const base = c.base;
  const point = c.points;
  const stripe = c.stripes || (cat.coat.startsWith('tabby') ? c.stripes : null);
  const whisker = isDark ? 'rgba(255,255,255,.55)' : 'rgba(60,40,30,.4)';
  const nose = isDark ? '#6b5257' : '#e89aa0';
  const innerEar = isDark ? '#7a5a60' : '#f2b8bd';

  // --- body ---
  const bodyPath = `M${100 - 36 * w} 184 C${100 - 47 * w} 150 ${100 - 33 * w} 104 100 100 C${100 + 33 * w} 104 ${100 + 47 * w} 150 ${100 + 36 * w} 184 Z`;
  const tailW = b.fluffy ? 19 : 12;
  const tailPath = `M${100 + 28 * w} 178 C150 184 178 164 170 130 C166 114 152 106 146 116`;

  let bodyExtras = '';
  if (stripe) {
    for (let i = 0; i < 4; i++) {
      const y = 118 + i * 15;
      bodyExtras += `<path d="M${100 - 42 * w} ${y} Q${100 - 28 * w} ${y + 3} ${100 - 22 * w} ${y + 10}" stroke="${stripe}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      bodyExtras += `<path d="M${100 + 42 * w} ${y} Q${100 + 28 * w} ${y + 3} ${100 + 22 * w} ${y + 10}" stroke="${stripe}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    }
  }
  if (c.patches) {
    bodyExtras += cat.patches.filter((p) => p.y > 100).map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${p.color}"/>`).join('');
  }
  if (c.spots) {
    bodyExtras += cat.patches.map((p) => `<ellipse cx="${p.x}" cy="${p.y}" rx="${p.r * 1.3}" ry="${p.r}" fill="${c.dark}" stroke="${c.spots}" stroke-width="1.6"/>`).join('');
  }
  if (cat.coat === 'tuxedo') {
    bodyExtras += `<ellipse cx="100" cy="120" rx="${16 * w}" ry="20" fill="${c.white}"/>`;
  }

  const pawColor = cat.coat === 'tuxedo' ? c.white : point || base;
  const legs = `
    <rect x="83" y="132" width="15" height="52" rx="7.5" fill="${base}" stroke="${OUTLINE}" stroke-width="1.2"/>
    <rect x="102" y="132" width="15" height="52" rx="7.5" fill="${base}" stroke="${OUTLINE}" stroke-width="1.2"/>
    <ellipse cx="90" cy="183" rx="10" ry="6" fill="${pawColor}" stroke="${OUTLINE}" stroke-width="1.2"/>
    <ellipse cx="110" cy="183" rx="10" ry="6" fill="${pawColor}" stroke="${OUTLINE}" stroke-width="1.2"/>`;

  const haunches = `
    <ellipse cx="${100 - 30 * w}" cy="168" rx="${15 * w}" ry="17" fill="${base}"/>
    <ellipse cx="${100 + 30 * w}" cy="168" rx="${15 * w}" ry="17" fill="${base}"/>`;

  const tailColor = point || base;
  const tailStripes = stripe ? `<path d="${tailPath}" stroke="${stripe}" stroke-width="${tailW}" stroke-dasharray="5 9" fill="none"/>` : '';
  const tail = `
    <g class="tail">
      <path d="${tailPath}" stroke="${OUTLINE}" stroke-width="${tailW + 2.5}" fill="none" stroke-linecap="round"/>
      <path d="${tailPath}" stroke="${tailColor}" stroke-width="${tailW}" fill="none" stroke-linecap="round"/>
      ${tailStripes}
      ${mood === 'sleep' ? '' : `<animateTransform attributeName="transform" type="rotate" values="0 ${100 + 28 * w} 178; ${mood === 'hiss' ? 14 : 7} ${100 + 28 * w} 178; 0 ${100 + 28 * w} 178" dur="${mood === 'hiss' ? 0.5 : 3.2}s" repeatCount="indefinite"/>`}
    </g>`;

  let ruff = '';
  if (b.fluffy) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.15 + (i / 8) * 0.7);
      ruff += `<circle cx="${100 + Math.cos(a) * 34}" cy="${92 + Math.sin(a) * 22}" r="11" fill="${base}"/>`;
    }
  }

  // --- head ---
  const hx = 100, hy = 74;
  const hrx = b.chubby ? 43 : b.flatFace ? 42 : kitten ? 40 : 38;
  const hry = b.flatFace ? 36 : b.chubby ? 39 : kitten ? 38 : 36;
  const flat = mood === 'hiss';
  const earL = flat
    ? [[hx - 36, hy - 6], [hx - 52, hy - 26 * ear], [hx - 14, hy - 30]]
    : [[hx - 36, hy - 8], [hx - 32, hy - 8 - 40 * ear], [hx - 9, hy - 31]];
  const earR = earL.map(([x, y]) => [200 - x, y]);
  const shrink = (pts, f) => {
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    return pts.map(([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * f + 2]);
  };
  const poly = (pts) => pts.map((p) => p.join(',')).join(' ');
  const earColor = point || base;
  const ears = `
    <polygon points="${poly(earL)}" fill="${earColor}" stroke="${OUTLINE}" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="${poly(earR)}" fill="${earColor}" stroke="${OUTLINE}" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="${poly(shrink(earL, 0.55))}" fill="${innerEar}"/>
    <polygon points="${poly(shrink(earR, 0.55))}" fill="${innerEar}"/>
    ${b.tufts ? `<path d="M${earL[1][0]} ${earL[1][1]} l-2 -9 M${earR[1][0]} ${earR[1][1]} l2 -9" stroke="${c.dark}" stroke-width="2.5" stroke-linecap="round"/>` : ''}`;

  let headExtras = '';
  if (stripe) {
    headExtras += `<path d="M100 ${hy - 33} L100 ${hy - 20} M91 ${hy - 31} L93 ${hy - 19} M109 ${hy - 31} L107 ${hy - 19}" stroke="${stripe}" stroke-width="3.5" stroke-linecap="round"/>`;
    headExtras += `<path d="M${hx - hrx + 3} ${hy + 2} L${hx - hrx + 15} ${hy + 4} M${hx - hrx + 4} ${hy + 10} L${hx - hrx + 15} ${hy + 10} M${hx + hrx - 3} ${hy + 2} L${hx + hrx - 15} ${hy + 4} M${hx + hrx - 4} ${hy + 10} L${hx + hrx - 15} ${hy + 10}" stroke="${stripe}" stroke-width="3" stroke-linecap="round"/>`;
  }
  if (c.patches) {
    headExtras += cat.patches.filter((p) => p.y <= 100).map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${p.color}"/>`).join('');
  }
  if (point) {
    headExtras += `<ellipse cx="100" cy="${hy + 12}" rx="24" ry="20" fill="url(#${id}-mask)"/>`;
  }
  if (cat.coat === 'tuxedo') {
    headExtras += `<path d="M100 ${hy - 4} C88 ${hy + 4} 80 ${hy + 14} 84 ${hy + 26} C92 ${hy + 34} 108 ${hy + 34} 116 ${hy + 26} C120 ${hy + 14} 112 ${hy + 4} 100 ${hy - 4} Z" fill="${c.white}"/>`;
  }

  // eyes
  const ex = 15, ey = hy - 2;
  const ers = kitten || b.flatFace ? 1.18 : 1;
  const eye = (x, color) => {
    if (mood === 'purr' || mood === 'happy') {
      return `<path d="M${x - 7} ${ey + 2} Q${x} ${ey - 6} ${x + 7} ${ey + 2}" stroke="${c.dark === '#18151a' || isDark ? '#111' : '#3a2a22'}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    }
    if (mood === 'sleep') {
      return `<path d="M${x - 7} ${ey} Q${x} ${ey + 5} ${x + 7} ${ey}" stroke="#2a1d17" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    }
    const ry = (mood === 'hiss' ? 5.5 : 9) * ers;
    const rx = 7.5 * ers;
    const pr = mood === 'hiss' ? 1.6 : 2.6 * ers;
    return `<g class="eye">
      <ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="${color}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>
      <ellipse cx="${x}" cy="${ey}" rx="${pr}" ry="${ry - 1.5}" fill="#111"/>
      <circle cx="${x + 2.5}" cy="${ey - ry / 3}" r="${1.8 * ers}" fill="#fff"/>
    </g>`;
  };
  const brows = mood === 'hiss'
    ? `<path d="M${hx - ex - 9} ${ey - 12} L${hx - ex + 7} ${ey - 7} M${hx + ex + 9} ${ey - 12} L${hx + ex - 7} ${ey - 7}" stroke="${isDark ? '#bbb' : '#3a2a22'}" stroke-width="2.4" stroke-linecap="round"/>`
    : '';
  const ny = b.flatFace ? hy + 8 : hy + 10;
  const noseSvg = `<path d="M${hx - 4.5} ${ny} L${hx + 4.5} ${ny} L${hx} ${ny + 5} Z" fill="${nose}" stroke-linejoin="round"/>`;
  const mouth = mood === 'hiss'
    ? `<ellipse cx="${hx}" cy="${ny + 12}" rx="7.5" ry="6.5" fill="#5a2430"/>
       <path d="M${hx - 5} ${ny + 7} l1.6 5 l1.6 -5 Z M${hx + 5} ${ny + 7} l-1.6 5 l-1.6 -5 Z" fill="#fff"/>`
    : `<path d="M${hx} ${ny + 5} Q${hx} ${ny + 10} ${hx - 5} ${ny + 11} M${hx} ${ny + 5} Q${hx} ${ny + 10} ${hx + 5} ${ny + 11}" stroke="${isDark ? '#aaa' : '#5a3d33'}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  const whiskers = `
    <g stroke="${whisker}" stroke-width="1.3" stroke-linecap="round">
      <path d="M${hx - 12} ${ny + 6} L${hx - 40} ${ny + 1}"/><path d="M${hx - 12} ${ny + 9} L${hx - 40} ${ny + 10}"/><path d="M${hx - 12} ${ny + 12} L${hx - 37} ${ny + 18}"/>
      <path d="M${hx + 12} ${ny + 6} L${hx + 40} ${ny + 1}"/><path d="M${hx + 12} ${ny + 9} L${hx + 40} ${ny + 10}"/><path d="M${hx + 12} ${ny + 12} L${hx + 37} ${ny + 18}"/>
    </g>`;

  const bodyTransform = kitten ? 'transform="translate(100 184) scale(0.85) translate(-100 -184)"' : '';
  const headTransform = kitten ? 'transform="translate(0 10)"' : '';

  return `<svg viewBox="0 0 200 200" class="catsvg mood-${mood}" aria-hidden="true">
  <defs>
    <clipPath id="${id}-body"><path d="${bodyPath}"/></clipPath>
    <clipPath id="${id}-head"><ellipse cx="${hx}" cy="${hy}" rx="${hrx}" ry="${hry}"/></clipPath>
    ${point ? `<radialGradient id="${id}-mask"><stop offset="0" stop-color="${point}" stop-opacity=".95"/><stop offset=".65" stop-color="${point}" stop-opacity=".6"/><stop offset="1" stop-color="${point}" stop-opacity="0"/></radialGradient>` : ''}
  </defs>
  <ellipse class="shadow" cx="100" cy="188" rx="${52 * w}" ry="7" fill="rgba(0,0,0,.13)"/>
  <g class="bodygrp" ${bodyTransform}>
    ${tail}
    <path d="${bodyPath}" fill="${base}" stroke="${OUTLINE}" stroke-width="1.5"/>
    ${haunches}
    <g clip-path="url(#${id}-body)">${bodyExtras}</g>
    ${legs}
  </g>
  <g class="headgrp" ${headTransform}>
    ${ruff}
    ${ears}
    <ellipse cx="${hx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="${base}" stroke="${OUTLINE}" stroke-width="1.5"/>
    <g clip-path="url(#${id}-head)">${headExtras}</g>
    ${brows}
    ${eye(hx - ex, cat.eyes[0])}
    ${eye(hx + ex, cat.eyes[1])}
    ${noseSvg}
    ${mouth}
    ${whiskers}
  </g>
</svg>`;
}
