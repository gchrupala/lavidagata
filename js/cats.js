// Cat generation and procedural SVG drawing.
import { BREEDS, COATS, PERSONALITIES, NAMES, ALLERGENS, SCARS, RULES } from './data.js';
import { rand, randInt, chance, pick, pickWeighted, clamp, shuffle } from './util.js';
import { t } from './i18n.js';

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
    sex: chance(0.5) ? 'f' : 'm',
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

// A dream cat, made to order at the asylum (see dreamCat in main.js). `base` is a
// generated cat that supplies the id and the hidden facts the vet finds.
export const DREAM_EYES = [['#5aa9e6', 'Blue'], ['#9bc53d', 'Green'], ['#e8c547', 'Yellow'], ['#d9a62e', 'Amber'], ['#d98a2e', 'Copper'], ['odd', 'Odd eyes']];
export const DREAM_SIZES = [['small', 'Small', 0], ['average', 'Average', 0.5], ['big', 'Big', 1]];
export const dreamCoats = (breed) => (breed === 'Mixed' ? Object.keys(COATS).filter((k) => k !== 'hairless') : BREEDS[breed].coats);
const dreamPatches = {};
export function designCat(base, o) {
  const b = BREEDS[o.breed];
  const f = (DREAM_SIZES.find(([k]) => k === o.size) || DREAM_SIZES[1])[2];
  const sizeBase = b.size[0] + (b.size[1] - b.size[0]) * f;
  const size = o.ageYears === 0 ? sizeBase * 0.72 : o.ageYears === 1 ? sizeBase * 0.88 : sizeBase;
  // Keep the same patches while the coat stays the same, so the preview does not flicker.
  if (!dreamPatches[o.coat]) dreamPatches[o.coat] = makePatches(COATS[o.coat]);
  return {
    ...base,
    breed: o.breed,
    coat: o.coat,
    eyes: o.eyes === 'odd' ? ['#5aa9e6', '#e8c547'] : [o.eyes, o.eyes],
    sex: o.sex,
    ageYears: o.ageYears,
    personality: o.personality,
    size: +size.toFixed(2),
    patches: dreamPatches[o.coat],
    price: RULES.dreamCatPrice,
    dream: true,
    hidden: { ...(base.hidden || {}), scars: null, sickRisk: 'low' },
  };
}

export function generateShelter() {
  const used = new Set();
  return Array.from({ length: RULES.shelterSize }, () => generateCat(used));
}

export const ageLabel = (cat) => {
  if (cat.ageYears === 0) return t('Under 1 year (kitten)');
  return t('{count} years', { count: cat.ageYears });
};

export const shortAge = (cat) => (cat.ageYears === 0 ? t('kitten') : t('{count} yrs', { count: cat.ageYears }));

// The coat is given no cat params: in Polish it agrees with the breed word.
export const raceLabel = (cat) => (cat.breed === 'Mixed'
  ? t('Mixed ({coat})', { coat: t(COATS[cat.coat].label).toLowerCase() })
  : t(cat.breed));

export const moodFor = (cat) => {
  const p = PERSONALITIES[cat.personality];
  return pickWeighted([['hiss', p.hiss], ['purr', p.purr], ['calm', Math.max(0.15, 1 - p.hiss - p.purr)]]);
};

// ---------------------------------------------------------------------------
// SVG drawing, all in a 200x200 viewBox with the ground at y = 186.
//   catSVG(cat, mood)   front-facing sitting cat; mood 'sleep' draws it curled up
//   catWalkSVG(cat)     side view with a walk cycle, facing right
//   realWalkHTML()      the rendered tabby's walk cycle (sprite strip), for cats where hasRealWalk(cat)
// mood: calm | purr | hiss | sleep | happy
// ---------------------------------------------------------------------------
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (c) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A.map((v, i) => v + (B[i] - v) * t)); };
const f1 = (n) => +n.toFixed(1);

// Colours and shape factors shared by all three poses.
function look(cat, uid) {
  const b = BREEDS[cat.breed];
  const c = COATS[cat.coat];
  const dark = ['black', 'tuxedo', 'tortie', 'sable'].includes(cat.coat);
  const base = c.base;
  const p = {
    b, c, dark, base,
    id: `cat${cat.id}${uid}`,
    w: b.slim ? 0.88 : b.chubby ? 1.14 : b.fluffy ? 1.1 : 1,
    ear: b.ears || 1,
    kitten: cat.ageYears === 0,
    light: mix(base, '#ffffff', dark ? 0.16 : 0.42),
    shade: mix(base, c.dark, 0.6),
    line: mix(c.dark, '#1e130d', dark ? 0.1 : 0.35),
    belly: dark && cat.coat !== 'tuxedo' ? mix(base, '#ffffff', 0.12) : mix(base, '#ffffff', 0.55),
    point: c.points,
    stripe: c.stripes,
    white: c.white,
    nose: dark ? '#7d5b62' : cat.coat === 'ginger' || cat.coat.includes('Ginger') ? '#e48a7c' : '#ec9ca6',
    innerEar: dark ? '#8a6268' : '#f5b3bb',
    whisker: dark ? 'rgba(255,255,255,.75)' : 'rgba(70,45,35,.45)',
    lid: dark ? '#0d0a0b' : mix(c.dark, '#000000', 0.55),
  };
  p.muzzle = cat.coat === 'tuxedo' ? c.white : p.belly;
  p.tailColor = p.point || base;
  p.pawColor = cat.coat === 'tuxedo' ? c.white : p.point || base;
  p.earColor = p.point || base;
  return p;
}

function defs(p, cat) {
  const iris = (i) => {
    const e = cat.eyes[i];
    return `<radialGradient id="${p.id}-iris${i}" cx=".5" cy=".55" r=".6">
      <stop offset="0" stop-color="${mix(e, '#ffffff', 0.45)}"/><stop offset=".55" stop-color="${e}"/><stop offset="1" stop-color="${mix(e, '#000000', 0.4)}"/></radialGradient>`;
  };
  return `<defs>
    <linearGradient id="${p.id}-fur" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.light}"/><stop offset=".45" stop-color="${p.base}"/><stop offset="1" stop-color="${p.shade}"/></linearGradient>
    <radialGradient id="${p.id}-round" cx=".42" cy=".35" r=".75">
      <stop offset="0" stop-color="${p.light}"/><stop offset=".55" stop-color="${p.base}"/><stop offset="1" stop-color="${p.shade}"/></radialGradient>
    <radialGradient id="${p.id}-bib" cx=".5" cy=".45" r=".5">
      <stop offset=".45" stop-color="${p.belly}"/><stop offset="1" stop-color="${p.belly}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${p.id}-leg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.base}"/><stop offset="1" stop-color="${p.point ? p.point : p.shade}"/></linearGradient>
    <linearGradient id="${p.id}-leg2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.white || p.base}" stop-opacity="0"/><stop offset=".35" stop-color="${p.white || p.base}"/><stop offset="1" stop-color="${p.point ? p.point : p.white ? '#e8e2d8' : mix(p.base, p.shade, 0.5)}"/></linearGradient>
    <linearGradient id="${p.id}-ear" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${mix(p.innerEar, '#ffffff', 0.2)}"/><stop offset="1" stop-color="${mix(p.innerEar, '#b0606a', 0.35)}"/></linearGradient>
    <radialGradient id="${p.id}-shadow">
      <stop offset="0" stop-color="#3c2814" stop-opacity=".32"/><stop offset="1" stop-color="#3c2814" stop-opacity="0"/></radialGradient>
    ${p.point ? `<radialGradient id="${p.id}-mask" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${p.point}" stop-opacity=".95"/><stop offset=".6" stop-color="${p.point}" stop-opacity=".7"/><stop offset="1" stop-color="${p.point}" stop-opacity="0"/></radialGradient>` : ''}
    ${iris(0)}${iris(1)}
  </defs>`;
}

// A scalloped fur outline around an ellipse (for ruffs and puffed fur).
function fluff(cx, cy, rx, ry, n, depth, a0 = 0, a1 = Math.PI * 2) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const am = a0 + ((a1 - a0) * (i - 0.5)) / n;
    d += ` Q${f1(cx + Math.cos(am) * rx * (1 + depth))} ${f1(cy + Math.sin(am) * ry * (1 + depth))} ${f1(pts[i][0])} ${f1(pts[i][1])}`;
  }
  return d;
}

// A rounded-tip ear from base-left, tip, base-right.
function earPath([l, t, r]) {
  const k = 0.22;
  const a = [t[0] + (l[0] - t[0]) * k, t[1] + (l[1] - t[1]) * k];
  const z = [t[0] + (r[0] - t[0]) * k, t[1] + (r[1] - t[1]) * k];
  return `M${f1(l[0])} ${f1(l[1])} L${f1(a[0])} ${f1(a[1])} Q${f1(t[0])} ${f1(t[1])} ${f1(z[0])} ${f1(z[1])} L${f1(r[0])} ${f1(r[1])} Z`;
}
const shrinkTo = (pts, f, dy = 0) => {
  const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
  return pts.map(([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * f + dy]);
};

function ears(p, earL, earR, extra = '') {
  const one = (pts, flipX) => `
    <path d="${earPath(pts)}" fill="${p.earColor}" stroke="${p.line}" stroke-opacity=".55" stroke-width="2" stroke-linejoin="round"/>
    <path d="${earPath(shrinkTo(pts, 0.56, 3))}" fill="url(#${p.id}-ear)"/>
    ${(() => {
      const [l, t, r] = shrinkTo(pts, 0.5, 6);
      const bx = (l[0] + r[0]) / 2, by = (l[1] + r[1]) / 2;
      return `<path d="M${f1(bx - 3 * flipX)} ${f1(by)} q${f1(-2 * flipX)} -9 ${f1(-1 * flipX)} -15 M${f1(bx + 2 * flipX)} ${f1(by)} q0 -8 ${f1(2 * flipX)} -12" stroke="${p.light}" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".9"/>`;
    })()}
    ${p.b.tufts ? `<path d="M${f1(pts[1][0] - 3)} ${f1(pts[1][1] + 4)} L${f1(pts[1][0] - 2 * flipX)} ${f1(pts[1][1] - 8)} L${f1(pts[1][0] + 3)} ${f1(pts[1][1] + 4)} Z" fill="${p.c.dark}"/>` : ''}`;
  return `<g class="ears">${one(earL, 1)}${one(earR, -1)}${extra}</g>`;
}

// Front-facing eyes. Returns { eyes, brows }.
function faceEyes(p, mood, hx, ey, ex, scale = 1) {
  const ers = (p.kitten || p.b.flatFace ? 1.15 : 1) * scale;
  const eye = (x, i, tilt) => {
    if (mood === 'purr' || mood === 'happy') {
      return `<path d="M${x - 8 * ers} ${ey + 2} Q${x} ${ey - 7 * ers} ${x + 8 * ers} ${ey + 2}" stroke="${p.lid}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    if (mood === 'sleep') {
      return `<path d="M${x - 7 * ers} ${ey} Q${x} ${ey + 5 * ers} ${x + 7 * ers} ${ey}" stroke="${p.lid}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    }
    if (mood === 'sick') {
      // Droopy, half-closed eyes.
      const rx = 8.5 * ers, ry = 6 * ers;
      return `<g transform="rotate(${tilt * 1.6} ${x} ${ey})">
        <path d="M${f1(x - rx)} ${ey} Q${x} ${f1(ey + ry * 1.5)} ${f1(x + rx)} ${ey} Z" fill="url(#${p.id}-iris${i})"/>
        <ellipse cx="${x}" cy="${f1(ey + ry * 0.45)}" rx="${f1(2.4 * ers)}" ry="${f1(ry * 0.5)}" fill="#120c0a"/>
        <path d="M${f1(x - rx - 1)} ${ey} H${f1(x + rx + 1)}" stroke="${p.lid}" stroke-width="2.6" stroke-linecap="round"/></g>`;
    }
    const rx = 9.5 * ers;
    const ry = (mood === 'hiss' ? 5.2 : 9) * ers;
    const pr = mood === 'hiss' ? 1.5 : p.kitten ? 4.2 * ers : 2.8 * ers;
    const almond = `M${f1(x - rx)} ${f1(ey)} C${f1(x - rx * 0.6)} ${f1(ey - ry * 1.15)} ${f1(x + rx * 0.6)} ${f1(ey - ry * 1.15)} ${f1(x + rx)} ${f1(ey)} C${f1(x + rx * 0.6)} ${f1(ey + ry * 1.1)} ${f1(x - rx * 0.6)} ${f1(ey + ry * 1.1)} ${f1(x - rx)} ${f1(ey)} Z`;
    return `<g transform="rotate(${tilt} ${x} ${ey})"><g class="eye">
      <path d="${almond}" fill="url(#${p.id}-iris${i})"/>
      <ellipse cx="${x}" cy="${ey + 0.5}" rx="${f1(pr)}" ry="${f1(ry * 0.8)}" fill="#120c0a"/>
      <circle cx="${f1(x + 3 * ers)}" cy="${f1(ey - ry * 0.38)}" r="${f1(2.6 * ers)}" fill="#fff"/>
      <circle cx="${f1(x - 2.8 * ers)}" cy="${f1(ey + ry * 0.4)}" r="${f1(1.2 * ers)}" fill="#fff" opacity=".8"/>
      <path d="M${f1(x - rx - 1)} ${f1(ey + 0.5)} C${f1(x - rx * 0.6)} ${f1(ey - ry * 1.2)} ${f1(x + rx * 0.6)} ${f1(ey - ry * 1.2)} ${f1(x + rx + 1.5)} ${f1(ey - 1)}" stroke="${p.lid}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    </g></g>`;
  };
  const browInk = p.dark ? '#ddd' : p.lid;
  const brows = mood === 'hiss'
    ? `<path d="M${hx - ex - 11} ${ey - 13} L${hx - ex + 7} ${ey - 7} M${hx + ex + 11} ${ey - 13} L${hx + ex - 7} ${ey - 7}" stroke="${browInk}" stroke-width="2.6" stroke-linecap="round"/>`
    : mood === 'sick'
      ? `<path d="M${hx - ex - 9} ${ey - 8} L${hx - ex + 6} ${ey - 13} M${hx + ex + 9} ${ey - 8} L${hx + ex - 6} ${ey - 13}" stroke="${browInk}" stroke-width="2.2" stroke-linecap="round"/>`
      : '';
  return { eyes: eye(hx - ex, 0, -7) + eye(hx + ex, 1, 7), brows };
}

function noseMouth(p, mood, hx, ny, s = 1) {
  const nose = `<path d="M${hx - 5.5 * s} ${ny} C${hx - 5.5 * s} ${ny - 2 * s} ${hx + 5.5 * s} ${ny - 2 * s} ${hx + 5.5 * s} ${ny} L${hx + 1.2 * s} ${ny + 4.6 * s} Q${hx} ${ny + 5.6 * s} ${hx - 1.2 * s} ${ny + 4.6 * s} Z" fill="${p.nose}" stroke="${mix(p.nose, '#000000', 0.3)}" stroke-width=".8" stroke-linejoin="round"/>
    <ellipse cx="${hx - 1.6 * s}" cy="${ny + 0.4 * s}" rx="${1.8 * s}" ry="${1 * s}" fill="#fff" opacity=".55"/>`;
  const ink = p.dark ? '#c9b8b8' : mix(p.c.dark, '#3a2219', 0.5);
  let mouth;
  if (mood === 'hiss') {
    mouth = `<path d="M${hx - 8 * s} ${ny + 9 * s} Q${hx} ${ny + 4 * s} ${hx + 8 * s} ${ny + 9 * s} Q${hx + 6 * s} ${ny + 19 * s} ${hx} ${ny + 19 * s} Q${hx - 6 * s} ${ny + 19 * s} ${hx - 8 * s} ${ny + 9 * s} Z" fill="#6a2633"/>
      <path d="M${hx - 4 * s} ${ny + 15 * s} Q${hx} ${ny + 12 * s} ${hx + 4 * s} ${ny + 15 * s} Q${hx} ${ny + 18 * s} ${hx - 4 * s} ${ny + 15 * s} Z" fill="#e07f8c"/>
      <path d="M${hx - 6 * s} ${ny + 8.5 * s} l${1.8 * s} ${5.5 * s} l${1.8 * s} ${-5 * s} Z M${hx + 6 * s} ${ny + 8.5 * s} l${-1.8 * s} ${5.5 * s} l${-1.8 * s} ${-5 * s} Z" fill="#fff"/>`;
  } else if (mood === 'happy') {
    mouth = `<path d="M${hx - 6 * s} ${ny + 7 * s} Q${hx} ${ny + 9 * s} ${hx + 6 * s} ${ny + 7 * s} Q${hx + 4 * s} ${ny + 15 * s} ${hx} ${ny + 15 * s} Q${hx - 4 * s} ${ny + 15 * s} ${hx - 6 * s} ${ny + 7 * s} Z" fill="#7a3040"/>
      <path d="M${hx - 3.5 * s} ${ny + 12.5 * s} Q${hx} ${ny + 10 * s} ${hx + 3.5 * s} ${ny + 12.5 * s} Q${hx} ${ny + 15 * s} ${hx - 3.5 * s} ${ny + 12.5 * s} Z" fill="#ec8c98"/>`;
  } else if (mood === 'sick') {
    mouth = `<path d="M${hx} ${ny + 5 * s} V${ny + 7 * s} M${hx - 6 * s} ${ny + 11 * s} Q${hx} ${ny + 6.5 * s} ${hx + 6 * s} ${ny + 11 * s}" stroke="${ink}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  } else {
    mouth = `<path d="M${hx} ${ny + 5 * s} Q${hx - 0.3 * s} ${ny + 9.5 * s} ${hx - 5.5 * s} ${ny + 9.5 * s} Q${hx - 8 * s} ${ny + 9.2 * s} ${hx - 8.5 * s} ${ny + 7 * s} M${hx} ${ny + 5 * s} Q${hx + 0.3 * s} ${ny + 9.5 * s} ${hx + 5.5 * s} ${ny + 9.5 * s} Q${hx + 8 * s} ${ny + 9.2 * s} ${hx + 8.5 * s} ${ny + 7 * s}" stroke="${ink}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  }
  return nose + mouth;
}

function whiskers(p, hx, ny, spread = 1) {
  const side = (d) => [0, 1, 2].map((i) => {
    const y0 = ny + 7 + i * 3;
    return `<path d="M${hx + d * 11} ${y0} Q${hx + d * 28 * spread} ${y0 - 3 + i * 2} ${hx + d * 46 * spread} ${y0 - 5 + i * 6}"/>`;
  }).join('');
  return `<g stroke="${p.whisker}" stroke-width="1.3" stroke-linecap="round" fill="none">${side(-1)}${side(1)}</g>`;
}

// Patches and spots are stored for the sitting pose; map them onto another pose's body box.
const remap = (cat, box) => cat.patches.map((q) => ({
  ...q,
  x: box.x + ((q.x - 60) / 80) * box.w,
  y: box.y + ((q.y - 40) / 140) * box.h,
}));

function coatMarks(p, cat, list, kind = 'body') {
  let out = '';
  if (p.c.patches) out += list.map((q) => `<circle cx="${f1(q.x)}" cy="${f1(q.y)}" r="${f1(q.r * (kind === 'side' ? 1.15 : 1))}" fill="${q.color}" opacity=".95"/>`).join('');
  if (p.c.spots) out += list.map((q) => `<ellipse cx="${f1(q.x)}" cy="${f1(q.y)}" rx="${f1(q.r * 1.3)}" ry="${f1(q.r)}" fill="${p.c.dark}" stroke="${p.c.spots}" stroke-width="1.8"/>`).join('');
  return out;
}

// A collar with a bell along a path, and a bandage wrapped around a leg.
const COLLARS = { red: ['#d9534f', '#a8322f'], blue: ['#3a7bd5', '#28589c'], pink: ['#e86f9c', '#b84a74'], green: ['#4f9d69', '#357049'] };
function collarSVG(color, d, bx, by) {
  const [c, dk] = COLLARS[color] || COLLARS.red;
  return `<g class="collar"><path d="${d}" stroke="${dk}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="${d}" stroke="${c}" stroke-width="5.5" fill="none" stroke-linecap="round"/>
    <circle cx="${bx}" cy="${by}" r="6" fill="#f2c14e" stroke="#b8862a" stroke-width="1.5"/>
    <path d="M${bx - 3.5} ${by + 1.5} h7" stroke="#8a6414" stroke-width="1.4"/><circle cx="${bx - 2}" cy="${by - 2}" r="1.6" fill="#fff" opacity=".7"/></g>`;
}
function bandageAt(cx, cy, w) {
  return `<g class="bandage"><rect x="${cx - w / 2}" y="${cy - 10}" width="${w}" height="20" rx="4" fill="#fbfbf8" stroke="#c9c2b6" stroke-width="1.4"/>
    <path d="M${cx - w / 2} ${cy - 4} l${w} 4 M${cx - w / 2} ${cy + 3} l${w} 4" stroke="#d8d0c4" stroke-width="1.4"/>
    <path d="M${cx - 2} ${cy - 3} h4 M${cx} ${cy - 5} v4" stroke="#e05a5a" stroke-width="1.6"/></g>`;
}

// ---- the sitting cat ---------------------------------------------------------------------------
export function catSVG(cat, mood = 'calm', uid = '') {
  if (mood === 'sleep') return catSleepSVG(cat, uid);
  const p = look(cat, uid);
  const { b, c, w, id } = p;
  const L = `stroke="${p.line}" stroke-opacity=".55" stroke-width="2"`;
  const hiss = mood === 'hiss';

  // body
  const bodyPath = `M${f1(100 - 35 * w)} 186 C${f1(100 - 49 * w)} 150 ${f1(100 - 33 * w)} 104 100 100 C${f1(100 + 33 * w)} 104 ${f1(100 + 49 * w)} 150 ${f1(100 + 35 * w)} 186 Z`;
  const tailW = (b.fluffy ? 19 : 12) * (hiss ? 1.5 : 1);
  const tx = f1(100 + 28 * w);
  const tailPath = `M${tx} 178 C150 186 180 166 172 132 C168 114 153 106 147 117`;
  let tailMarks = '';
  if (p.stripe) tailMarks = `<path d="${tailPath}" stroke="${p.stripe}" stroke-width="${tailW}" stroke-dasharray="5 9" fill="none"/>`;
  else if (cat.coat === 'tuxedo' || cat.coat === 'calico') tailMarks = `<path d="M150.5 112 C152 108 147 110 147 117" stroke="${cat.coat === 'tuxedo' ? p.white : p.base}" stroke-width="${tailW}" fill="none" stroke-linecap="round"/>`;
  const tail = `
    <g class="tail">
      <path d="${tailPath}" stroke="${p.line}" stroke-opacity=".5" stroke-width="${tailW + 4}" fill="none" stroke-linecap="round"/>
      <path d="${tailPath}" stroke="${p.tailColor}" stroke-width="${tailW}" fill="none" stroke-linecap="round"/>
      ${tailMarks}
      <path d="M${tx} 175 C148 181 175 164 168 134" stroke="${p.light}" stroke-width="${f1(tailW * 0.28)}" fill="none" stroke-linecap="round" opacity=".55"/>
      <animateTransform attributeName="transform" type="rotate" values="0 ${tx} 178; ${hiss ? 12 : 6} ${tx} 178; 0 ${tx} 178" dur="${hiss ? 0.45 : 3.4}s" repeatCount="indefinite"/>
    </g>`;

  let bodyMarks = '';
  if (p.stripe) {
    for (let i = 0; i < 4; i++) {
      const y = 116 + i * 16;
      bodyMarks += `<path d="M${f1(100 - 46 * w)} ${y} Q${f1(100 - 30 * w)} ${y + 2} ${f1(100 - 22 * w)} ${y + 11} M${f1(100 + 46 * w)} ${y} Q${f1(100 + 30 * w)} ${y + 2} ${f1(100 + 22 * w)} ${y + 11}" stroke="${p.stripe}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
    }
  }
  bodyMarks += coatMarks(p, cat, cat.patches.filter((q) => q.y > 100));
  const bib = cat.coat === 'tuxedo'
    ? `<path d="M100 104 C86 112 80 132 84 160 C90 172 110 172 116 160 C120 132 114 112 100 104 Z" fill="${p.white}"/>`
    : `<ellipse cx="100" cy="134" rx="${f1(21 * w)}" ry="34" fill="url(#${id}-bib)"/>`;
  const puff = hiss ? `<path d="${fluff(100, 146, 44 * w, 46, 14, 0.09, Math.PI * 1.02, Math.PI * 1.98)}" fill="${p.base}" ${L}/>` : '';

  const haunch = (s) => `<ellipse cx="${f1(100 + s * 30 * w)}" cy="166" rx="${f1(17 * w)}" ry="19" fill="url(#${id}-round)"/>
    <path d="M${f1(100 + s * 18 * w)} 156 Q${f1(100 + s * 34 * w)} 148 ${f1(100 + s * 45 * w)} 164" stroke="${p.line}" stroke-opacity=".25" stroke-width="1.6" fill="none"/>
    <ellipse cx="${f1(100 + s * 38 * w)}" cy="183" rx="${f1(13 * w)}" ry="6" fill="${p.pawColor}" ${L}/>`;

  const leg = (x0, s) => {
    const outer = s < 0 ? x0 : x0 + 15;
    const marks = p.stripe ? `<path d="M${outer} 154 q${-s * 6} 1 ${-s * 8} 5 M${outer} 166 q${-s * 6} 1 ${-s * 8} 5" stroke="${p.stripe}" stroke-width="3.2" fill="none" stroke-linecap="round"/>` : '';
    return `<path d="M${x0} 128 C${x0 - 1} 150 ${x0} 168 ${x0 - 0.5} 181 L${x0 + 15} 181 C${x0 + 15} 168 ${x0 + 16} 150 ${x0 + 14} 128 Z" fill="url(#${id}-leg2)"/>
      <path d="M${outer} 142 C${outer + s * 0.6} 158 ${outer} 170 ${outer + s * 0.4} 180" stroke="${p.line}" stroke-opacity=".32" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      ${marks}
      <ellipse cx="${x0 + 7}" cy="182.5" rx="10" ry="5.8" fill="${p.pawColor}" ${L}/>
      <path d="M${x0 + 4} 179.5 v4.5 M${x0 + 10} 179.5 v4.5" stroke="${p.line}" stroke-opacity=".45" stroke-width="1.3" stroke-linecap="round"/>`;
  };
  const legSplit = `<path d="M100 148 C100.4 162 99.8 172 100 179" stroke="${p.line}" stroke-opacity=".4" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;

  // head
  const hx = 100, hy = 74;
  const hrx = b.chubby ? 45 : b.flatFace ? 44 : p.kitten ? 42 : b.slim ? 37 : 40;
  const hry = b.flatFace ? 35 : b.chubby ? 37 : p.kitten ? 37 : 34;
  const headPath = (() => {
    const side = (s) => {
      const X = (dx) => f1(hx + s * dx);
      return [
        `C${X(hrx * 0.62)} ${f1(hy - hry)} ${X(hrx)} ${f1(hy - hry * 0.6)} ${X(hrx)} ${f1(hy - hry * 0.05)}`,
        `L${X(hrx + 7)} ${f1(hy + hry * 0.24)} L${X(hrx - 2)} ${f1(hy + hry * 0.3)} L${X(hrx + 4)} ${f1(hy + hry * 0.5)}`,
        `C${X(hrx * 0.72)} ${f1(hy + hry * 0.98)} ${X(hrx * 0.36)} ${f1(hy + hry)} ${X(0)} ${f1(hy + hry)}`,
      ];
    };
    const r = side(1);
    // the left side is drawn backwards: reverse each segment's control points
    const back = (s) => {
      const X = (dx) => f1(hx + s * dx);
      return [
        `C${X(hrx * 0.36)} ${f1(hy + hry)} ${X(hrx * 0.72)} ${f1(hy + hry * 0.98)} ${X(hrx + 4)} ${f1(hy + hry * 0.5)}`,
        `L${X(hrx - 2)} ${f1(hy + hry * 0.3)} L${X(hrx + 7)} ${f1(hy + hry * 0.24)} L${X(hrx)} ${f1(hy - hry * 0.05)}`,
        `C${X(hrx)} ${f1(hy - hry * 0.6)} ${X(hrx * 0.62)} ${f1(hy - hry)} ${X(0)} ${f1(hy - hry)}`,
      ];
    };
    return `M${hx} ${f1(hy - hry)} ${r.join(' ')} ${back(-1).join(' ')} Z`;
  })();

  const earL = hiss
    ? [[hx - 34, hy - 10], [hx - 56, hy - 24 * p.ear], [hx - 15, hy - 30]]
    : mood === 'sick'
      ? [[hx - 36, hy - 6], [hx - 52, hy - 12 - 22 * p.ear], [hx - 12, hy - 30]]
      : [[hx - 37, hy - 8], [hx - 33, hy - 9 - 41 * p.ear], [hx - 8, hy - 31]];
  const earR = earL.map(([x, y]) => [200 - x, y]);

  let headMarks = '';
  if (p.stripe) {
    const t = hy - hry;
    headMarks += `<path d="M${hx - 12} ${t + 19} Q${hx - 9} ${t + 9} ${hx - 6} ${t + 9} Q${hx - 3} ${t + 9} ${hx} ${t + 16} Q${hx + 3} ${t + 9} ${hx + 6} ${t + 9} Q${hx + 9} ${t + 9} ${hx + 12} ${t + 19}" stroke="${p.stripe}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M${hx} ${t + 1} v8 M${hx - 6} ${t + 2} l1 7 M${hx + 6} ${t + 2} l-1 7" stroke="${p.stripe}" stroke-width="3" stroke-linecap="round"/>
      <path d="M${hx - hrx + 2} ${hy + 2} Q${hx - hrx + 11} ${hy + 1} ${hx - hrx + 17} ${hy + 5} M${hx - hrx + 3} ${hy + 10} Q${hx - hrx + 11} ${hy + 9} ${hx - hrx + 16} ${hy + 12} M${hx + hrx - 2} ${hy + 2} Q${hx + hrx - 11} ${hy + 1} ${hx + hrx - 17} ${hy + 5} M${hx + hrx - 3} ${hy + 10} Q${hx + hrx - 11} ${hy + 9} ${hx + hrx - 16} ${hy + 12}" stroke="${p.stripe}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  headMarks += coatMarks(p, cat, cat.patches.filter((q) => q.y <= 100));
  if (p.point) headMarks += `<ellipse cx="${hx}" cy="${hy + 12}" rx="27" ry="23" fill="url(#${id}-mask)"/>`;
  if (cat.coat === 'tuxedo') headMarks += `<path d="M${hx} ${hy - 6} C${hx - 12} ${hy + 2} ${hx - 22} ${hy + 14} ${hx - 18} ${hy + 30} C${hx - 8} ${hy + 38} ${hx + 8} ${hy + 38} ${hx + 18} ${hy + 30} C${hx + 22} ${hy + 14} ${hx + 12} ${hy + 2} ${hx} ${hy - 6} Z" fill="${p.white}"/>`;

  const ny = b.flatFace ? hy + 10 : hy + 12;
  const muzzle = `<g opacity="${p.point ? 0.35 : 0.95}"><circle cx="${hx - 7}" cy="${ny + 8}" r="8.5" fill="${p.muzzle}"/><circle cx="${hx + 7}" cy="${ny + 8}" r="8.5" fill="${p.muzzle}"/><ellipse cx="${hx}" cy="${ny + 15}" rx="6" ry="4" fill="${p.muzzle}"/></g>`;
  const blushA = mood === 'purr' || mood === 'happy' ? 0.6 : 0.32;
  const blush = `<ellipse cx="${hx - 25}" cy="${ny + 3}" rx="7.5" ry="4.2" fill="#f28f9c" opacity="${p.dark ? blushA * 0.5 : blushA}"/><ellipse cx="${hx + 25}" cy="${ny + 3}" rx="7.5" ry="4.2" fill="#f28f9c" opacity="${p.dark ? blushA * 0.5 : blushA}"/>`;
  const { eyes, brows } = faceEyes(p, mood, hx, hy + 1, 16);

  const ruff = b.fluffy ? `<path d="${fluff(100, 104, 40 * w, 17, 12, 0.22)}" fill="${p.base}" ${L}/>` : '';
  const shine = `<path d="M${hx - hrx * 0.55} ${hy - hry * 0.62} Q${hx - hrx * 0.2} ${hy - hry * 0.9} ${hx + hrx * 0.15} ${hy - hry * 0.86}" stroke="#fff" stroke-opacity="${p.dark ? 0.18 : 0.35}" stroke-width="5" fill="none" stroke-linecap="round"/>`;

  const bodyTransform = p.kitten ? 'transform="translate(100 186) scale(0.86) translate(-100 -186)"' : '';
  const headTransform = p.kitten ? 'transform="translate(0 10)"' : '';

  return `<svg viewBox="0 0 200 200" class="catsvg mood-${mood}" aria-hidden="true">
  ${defs(p, cat)}
  <defs>
    <clipPath id="${id}-body"><path d="${bodyPath}"/></clipPath>
    <clipPath id="${id}-head"><path d="${headPath}"/></clipPath>
  </defs>
  <ellipse class="shadow" cx="100" cy="187" rx="${f1(62 * w)}" ry="9" fill="url(#${id}-shadow)"/>
  <g class="bodygrp"><g ${bodyTransform}>
    ${tail}
    ${puff}
    <path d="${bodyPath}" fill="url(#${id}-fur)" ${L}/>
    <g clip-path="url(#${id}-body)">${bib}${bodyMarks}</g>
    ${haunch(-1)}${haunch(1)}
    <g class="leg-l">${leg(84, -1)}</g>${legSplit}
    <g class="leg-r">${leg(101, 1)}${cat.bandage ? bandageAt(108, 168, 17) : ''}</g>
  </g></g>
  <g class="headgrp"><g ${headTransform}>
    ${cat.collar ? collarSVG(cat.collar, `M${f1(100 - 30 * w)} 104 Q100 124 ${f1(100 + 30 * w)} 104`, 100, 118) : ''}
    ${ruff}
    ${ears(p, earL, earR)}
    <path d="${headPath}" fill="url(#${id}-round)" ${L} stroke-linejoin="round"/>
    <g clip-path="url(#${id}-head)">${headMarks}${shine}</g>
    ${blush}
    ${muzzle}
    ${brows}
    ${eyes}
    ${noseMouth(p, mood, hx, ny)}
    ${whiskers(p, hx, ny)}
  </g></g>
</svg>`;
}

// ---- curled up asleep -------------------------------------------------------------------------
function catSleepSVG(cat, uid = '') {
  const p = look(cat, uid + 's');
  const { b, w, id } = p;
  const L = `stroke="${p.line}" stroke-opacity=".55" stroke-width="2"`;
  const s = p.kitten ? 0.86 : 1;
  const bodyPath = `M${f1(100 - 64 * w)} 186 C${f1(100 - 70 * w)} 150 ${f1(100 - 34 * w)} 116 ${f1(104)} 115 C${f1(100 + 46 * w)} 114 ${f1(100 + 72 * w)} 146 ${f1(100 + 68 * w)} 186 Z`;
  const tailW = b.fluffy ? 20 : 13;
  const tailPath = `M${f1(100 + 62 * w)} 172 C${f1(100 + 58 * w)} 196 ${f1(100 - 30 * w)} 198 ${f1(100 - 52 * w)} 184`;
  let marks = '';
  if (p.stripe) {
    for (let i = 0; i < 5; i++) {
      const x = 74 + i * 18;
      marks += `<path d="M${f1(100 + (x - 100) * w)} 118 Q${f1(100 + (x - 100) * w + 6)} 136 ${f1(100 + (x - 100) * w + 2)} 152" stroke="${p.stripe}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
  }
  marks += coatMarks(p, cat, remap(cat, { x: 100 - 60 * w, y: 116, w: 120 * w, h: 66 }), 'side');
  if (p.point) marks += `<path d="${bodyPath}" fill="url(#${id}-leg)" opacity=".35"/>`;

  const hx = f1(100 - 34 * w), hy = 150;
  const hrx = 30, hry = 25;
  const earL = [[hx - 26, hy - 8], [hx - 28, hy - 8 - 30 * p.ear], [hx - 6, hy - 24]];
  const earR = [[hx + 4, hy - 25], [hx + 22, hy - 6 - 34 * p.ear], [hx + 28, hy - 6]];
  let headMarks = '';
  if (p.stripe) headMarks += `<path d="M${hx - 9} ${hy - hry + 16} L${hx - 5} ${hy - hry + 8} L${hx} ${hy - hry + 13} L${hx + 5} ${hy - hry + 8} L${hx + 9} ${hy - hry + 16}" stroke="${p.stripe}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  headMarks += coatMarks(p, cat, remap(cat, { x: hx - 30, y: hy - 40, w: 60, h: 60 }).filter((q) => q.y < hy), 'side');
  if (p.point) headMarks += `<ellipse cx="${hx}" cy="${hy + 8}" rx="22" ry="18" fill="url(#${id}-mask)"/>`;
  if (cat.coat === 'tuxedo') headMarks += `<path d="M${hx} ${hy - 4} C${hx - 10} ${hy + 2} ${hx - 18} ${hy + 10} ${hx - 14} ${hy + 24} L${hx + 14} ${hy + 24} C${hx + 18} ${hy + 10} ${hx + 10} ${hy + 2} ${hx} ${hy - 4} Z" fill="${p.white}"/>`;
  const ny = hy + 7;
  const { eyes } = faceEyes(p, 'sleep', hx, hy + 1, 12, 0.85);

  return `<svg viewBox="0 0 200 200" class="catsvg catsleep mood-sleep" aria-hidden="true">
  ${defs(p, cat)}
  <defs>
    <clipPath id="${id}-body"><path d="${bodyPath}"/></clipPath>
    <clipPath id="${id}-head"><ellipse cx="${hx}" cy="${hy}" rx="${hrx}" ry="${hry}"/></clipPath>
  </defs>
  <ellipse class="shadow" cx="100" cy="188" rx="${f1(82 * w)}" ry="9" fill="url(#${id}-shadow)"/>
  <g ${p.kitten ? `transform="translate(100 186) scale(${s}) translate(-100 -186)"` : ''}>
    <g class="breath">
      <path d="${bodyPath}" fill="url(#${id}-round)" ${L}/>
      <g clip-path="url(#${id}-body)">${marks}
        <path d="M${f1(100 - 40 * w)} 128 Q100 112 ${f1(100 + 40 * w)} 128" stroke="#fff" stroke-opacity="${p.dark ? 0.15 : 0.3}" stroke-width="6" fill="none" stroke-linecap="round"/></g>
      <ellipse cx="${f1(100 + 40 * w)}" cy="160" rx="${f1(26 * w)}" ry="22" fill="url(#${id}-round)" stroke="${p.line}" stroke-opacity=".3" stroke-width="2"/>
    </g>
    <path d="${tailPath}" stroke="${p.line}" stroke-opacity=".5" stroke-width="${tailW + 4}" fill="none" stroke-linecap="round"/>
    <path d="${tailPath}" stroke="${p.tailColor}" stroke-width="${tailW}" fill="none" stroke-linecap="round"/>
    ${p.stripe ? `<path d="${tailPath}" stroke="${p.stripe}" stroke-width="${tailW}" stroke-dasharray="5 9" fill="none"/>` : ''}
    <ellipse cx="${f1(hx + 22)}" cy="180" rx="15" ry="7" fill="${p.pawColor}" ${L}/>
    <g class="headgrp"><g transform="rotate(-8 ${hx} ${hy})">
      ${ears(p, earL, earR)}
      <ellipse cx="${hx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="url(#${id}-round)" ${L}/>
      <g clip-path="url(#${id}-head)">${headMarks}</g>
      <g opacity="${p.point ? 0.35 : 0.95}"><circle cx="${hx - 6}" cy="${ny + 6}" r="7" fill="${p.muzzle}"/><circle cx="${hx + 6}" cy="${ny + 6}" r="7" fill="${p.muzzle}"/></g>
      <ellipse cx="${hx - 20}" cy="${ny + 2}" rx="6" ry="3.5" fill="#f28f9c" opacity="${p.dark ? 0.2 : 0.4}"/><ellipse cx="${hx + 20}" cy="${ny + 2}" rx="6" ry="3.5" fill="#f28f9c" opacity="${p.dark ? 0.2 : 0.4}"/>
      ${eyes}
      ${noseMouth(p, 'calm', hx, ny, 0.85)}
    </g></g>
  </g>
</svg>`;
}

// ---- walking, rendered (test) -------------------------------------------------------------------
// A furry 3D brown tabby rendered in Blender (art/blender-cat/walk.py): one walk cycle, 16 frames
// side by side in one strip, cat facing right, feet on the same line as the SVG cats.
// stride: how far the body travels per cycle, as a fraction of the frame width.
// Add ?realcat to the URL to give every cat at home this walk.
export const REAL_WALK = { src: 'img/cat-walk-tabby.webp', frames: 16, stride: 0.56 };
const forceRealWalk = new URLSearchParams(globalThis.location?.search || '').has('realcat');
export const hasRealWalk = (cat) => !!cat && (cat.coat === 'tabbyBrown' || forceRealWalk);
export const realWalkHTML = () => `<div class="real-walk"><img src="${REAL_WALK.src}" alt="" draggable="false"></div>`;

// ---- walking, side view (faces right; flip with CSS to walk left) ------------------------------
export function catWalkSVG(cat, uid = '') {
  const p = look(cat, uid + 'w');
  const { b, w, id } = p;
  const L = `stroke="${p.line}" stroke-opacity=".55" stroke-width="2"`;
  const h = b.chubby ? 1.12 : b.slim ? 0.92 : 1;
  const top = f1(128 - 24 * h), bot = f1(128 + 22 * h);
  const bodyPath = `M58 ${top + 4} C80 ${top - 3} 120 ${top - 3} 140 ${top + 2} C160 ${top + 8} 162 ${bot - 4} 142 ${bot} C120 ${bot + 3} 80 ${bot + 3} 60 ${bot} C38 ${bot - 4} 38 ${top + 10} 58 ${top + 4} Z`;
  const tailW = b.fluffy ? 17 : 11;
  const tailPath = `M52 ${top + 12} C30 ${top + 6} 20 ${top - 20} 30 ${top - 42} C34 ${top - 50} 43 ${top - 52} 46 ${top - 46}`;

  const leg = (x, far, cls, back) => {
    const fill = far ? p.shade : `url(#${id}-leg)`;
    const pc = far ? mix(p.pawColor, '#000000', 0.15) : p.pawColor;
    const d = back
      ? `M${x - 9} 128 C${x - 11} 150 ${x - 1} 158 ${x - 4} 180 Q${x + 1} 183 ${x + 6} 180 C${x + 8} 160 ${x + 4} 150 ${x + 10} 128 Z`
      : `M${x - 7} 126 C${x - 7} 150 ${x - 5} 166 ${x - 5} 180 Q${x} 183 ${x + 5} 180 C${x + 5} 166 ${x + 6} 150 ${x + 7} 126 Z`;
    const ring = p.stripe && !far ? `<path d="M${x - 5} 160 q5 -2 10 0 M${x - 5} 170 q5 -2 10 0" stroke="${p.stripe}" stroke-width="3" fill="none" stroke-linecap="round"/>` : '';
    return `<g class="${cls}" style="transform-origin:${x}px 128px">
      <path d="${d}" fill="${fill}" ${L}/>
      ${ring}
      <ellipse cx="${x + 2.5}" cy="181.5" rx="8.5" ry="4.8" fill="${pc}" ${L}/>
    </g>`;
  };

  let marks = '';
  if (p.stripe) {
    for (let i = 0; i < 5; i++) {
      const x = 66 + i * 17;
      marks += `<path d="M${x} ${top - 2} Q${x + 5} ${top + 14} ${x + 1} ${top + 28}" stroke="${p.stripe}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
  }
  marks += coatMarks(p, cat, remap(cat, { x: 44, y: top - 4, w: 112, h: 52 * h }), 'side');
  if (cat.coat === 'tuxedo') marks += `<ellipse cx="138" cy="${bot - 6}" rx="22" ry="14" fill="${p.white}"/>`;
  else marks += `<ellipse cx="100" cy="${bot + 2}" rx="46" ry="12" fill="url(#${id}-bib)"/>`;
  if (p.point) marks += `<rect x="30" y="${top - 6}" width="140" height="70" fill="url(#${id}-leg)" opacity=".35"/>`;

  // head, three-quarter view looking right
  const hx = 152, hy = top - 6;
  const hrx = b.chubby ? 34 : b.slim ? 29 : 31;
  const hry = b.chubby ? 30 : 28;
  const earL = [[hx - 26, hy - 6], [hx - 22, hy - 8 - 30 * p.ear], [hx - 3, hy - 24]];
  const earR = [[hx + 6, hy - 25], [hx + 22, hy - 8 - 30 * p.ear], [hx + 28, hy - 2]];
  let headMarks = '';
  if (p.stripe) headMarks += `<path d="M${hx - 4} ${hy - hry + 15} L${hx + 1} ${hy - hry + 7} L${hx + 6} ${hy - hry + 12} L${hx + 11} ${hy - hry + 7} L${hx + 15} ${hy - hry + 15}" stroke="${p.stripe}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M${hx - hrx + 2} ${hy + 3} Q${hx - hrx + 10} ${hy + 2} ${hx - hrx + 15} ${hy + 6}" stroke="${p.stripe}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  headMarks += coatMarks(p, cat, remap(cat, { x: hx - 32, y: hy - 44, w: 64, h: 64 }).filter((q) => q.y < hy), 'side');
  if (p.point) headMarks += `<ellipse cx="${hx + 6}" cy="${hy + 8}" rx="22" ry="19" fill="url(#${id}-mask)"/>`;
  if (cat.coat === 'tuxedo') headMarks += `<path d="M${hx + 6} ${hy - 4} C${hx - 4} ${hy + 2} ${hx - 12} ${hy + 12} ${hx - 8} ${hy + 26} L${hx + 22} ${hy + 26} C${hx + 26} ${hy + 12} ${hx + 16} ${hy + 2} ${hx + 6} ${hy - 4} Z" fill="${p.white}"/>`;
  const fx = hx + 7;
  const ny = hy + 9;
  const { eyes } = faceEyes(p, 'calm', fx, hy + 1, 12, 0.82);
  const ruff = b.fluffy ? `<path d="${fluff(138, top + 14, 20, 22, 9, 0.25, -Math.PI * 0.6, Math.PI * 0.75)}" fill="${p.base}" ${L}/>` : '';

  return `<svg viewBox="0 0 200 200" class="catsvg catwalk" aria-hidden="true">
  ${defs(p, cat)}
  <defs>
    <clipPath id="${id}-body"><path d="${bodyPath}"/></clipPath>
    <clipPath id="${id}-head"><ellipse cx="${hx}" cy="${hy}" rx="${hrx}" ry="${hry}"/></clipPath>
  </defs>
  <ellipse class="shadow" cx="100" cy="186" rx="74" ry="8" fill="url(#${id}-shadow)"/>
  <g class="stride">
    ${leg(132, true, 'lg2')}${leg(72, true, 'lg1', true)}
    <g class="tail">
      <path d="${tailPath}" stroke="${p.line}" stroke-opacity=".5" stroke-width="${tailW + 4}" fill="none" stroke-linecap="round"/>
      <path d="${tailPath}" stroke="${p.tailColor}" stroke-width="${tailW}" fill="none" stroke-linecap="round"/>
      ${p.stripe ? `<path d="${tailPath}" stroke="${p.stripe}" stroke-width="${tailW}" stroke-dasharray="5 9" fill="none"/>` : ''}
    </g>
    <path d="${bodyPath}" fill="url(#${id}-fur)" ${L}/>
    <g clip-path="url(#${id}-body)">${marks}
      <path d="M64 ${top + 6} Q100 ${top - 2} 136 ${top + 4}" stroke="#fff" stroke-opacity="${p.dark ? 0.15 : 0.3}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <ellipse cx="64" cy="${top + 22}" rx="${f1(21 * w)}" ry="${f1(22 * h)}" fill="url(#${id}-round)" stroke="${p.line}" stroke-opacity=".3" stroke-width="2"/>
    ${leg(142, false, 'lg1')}${leg(62, false, 'lg2', true)}
    ${cat.bandage ? `<g class="lg1" style="transform-origin:142px 128px">${bandageAt(142, 166, 15)}</g>` : ''}
    ${ruff}
    ${cat.collar ? collarSVG(cat.collar, `M${hx - 20} ${hy + 8} Q${hx - 14} ${hy + 30} ${hx - 2} ${hy + 26}`, hx - 10, hy + 30) : ''}
    <g class="headgrp">
      ${ears(p, earL, earR)}
      <ellipse cx="${hx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="url(#${id}-round)" ${L}/>
      <g clip-path="url(#${id}-head)">${headMarks}</g>
      <g opacity="${p.point ? 0.35 : 0.95}"><circle cx="${fx - 5}" cy="${ny + 6}" r="7" fill="${p.muzzle}"/><circle cx="${fx + 7}" cy="${ny + 6}" r="7" fill="${p.muzzle}"/></g>
      <ellipse cx="${fx + 21}" cy="${ny + 1}" rx="5" ry="3.4" fill="#f28f9c" opacity="${p.dark ? 0.2 : 0.4}"/>
      ${eyes}
      ${noseMouth(p, 'calm', fx + 1, ny, 0.85)}
      ${whiskers(p, fx + 1, ny, 0.8)}
    </g>
  </g>
</svg>`;
}
