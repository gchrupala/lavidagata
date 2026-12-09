// Kocie dni: the lake. Runaway cats end up here. You can also come just for
// fun: skip stones, go fishing from the jetty, feed the ducks and look for
// treasures on the shore, while herons, swans, turtles, dragonflies and a
// fisherman in his boat come and go. The sky follows the game clock.
import { catSVG, catWalkSVG } from './cats.js';
import { ICONS, BUILDINGS, TREE, DOCK, REEDS, DUCK, FISH, FROG, LILY, ownerSVG } from './art.js';
import {
  HERON, DUCKLING, DRAGONFLY, BUTTERFLY, SWAN, KINGFISHER, TURTLE, BOAT, LOG, WILLOW, DOG, BOBBER, STONE, RAINBOW, ROD,
  fishSVG, BOOT, WEED, TREASURE_ART, SPARKLE, BREAD,
} from './lake-art.js';
import { save, notify, track } from './state.js';
import { $, every, later, onCleanup, burst, modal, sceneEl } from './ui.js';
import { chance, clamp, rand, randInt, pick, pickWeighted, euro } from './util.js';
import { t, catP, sx } from './i18n.js';

let S, go, carryHome, refresh;
const HEART = `<span class="fx-heart">${ICONS.heart}</span>`;
const STAR = `<span class="fx-star">★</span>`;

// What a runaway cat is doing, and where it is (% from the left).
const ACTS = {
  fish:      { at: 60, text: '{n} is crouching at the water, hunting for fish.', line: '*swipe!*' },
  duck:      { at: 56, text: '{n} is stalking a duck along the shore.', line: '*wiggle wiggle*' },
  frog:      { at: 66, text: '{n} is chasing a frog in the reeds.', line: 'ribbit?' },
  dock:      { at: 80, text: '{n} is sitting at the end of the jetty, watching the fish.', line: '*chatters*' },
  butterfly: { at: 38, text: '{n} is chasing butterflies in the long grass.', line: '*pounce!*' },
  tree:      { at: 52, text: '{n} has climbed the willow tree and is watching the birds.', line: '*chirp chirp*' },
  log:       { at: 46, text: '{n} is balancing on a floating log, and the log is drifting away!', line: '*wobble*' },
  boat:      { at: 50, text: '{n} is snoozing in an old rowing boat on the shore.', line: 'zzz…' },
};

// Things to find on the shore. Each kind counts once in the collection.
export const TREASURES = [
  { id: 'shell', name: 'a spiral shell' },
  { id: 'pebble', name: 'a smooth pebble' },
  { id: 'heart', name: 'a heart-shaped stone' },
  { id: 'feather', name: 'a duck feather' },
  { id: 'cone', name: 'a pine cone' },
  { id: 'glass', name: 'a piece of green glass, worn smooth by the water' },
  { id: 'coin', name: 'an old coin' },
  { id: 'toyboat', name: 'a little toy boat' },
  { id: 'mouse', name: 'a lost toy mouse' },
  { id: 'bottle', name: 'a message in a bottle' },
  { id: 'key', name: 'a rusty key' },
  { id: 'snail', name: 'an empty snail shell' },
];
const treasure = (id) => TREASURES.find((x) => x.id === id);

const BOTTLE_NOTES = [
  'Ahoy! Whoever finds this: give your cat an extra cuddle today. — Captain Whiskers',
  'The fish bite best in the evening. Shh, don\'t tell the heron.',
  'I am a duck. I cannot write. — The Duck',
  'Roses are red, the lake is blue, my cat ate my homework, so this note is for you.',
  'If you find a rusty key on this shore, it opens nothing. I tried everything.',
  'Day 12 on the island. The frogs have made me their king. Send more crackers.',
];

// What can bite when you fish. Fish go into the treat jar.
const CATCHES = [
  { id: 'roach', name: 'a little roach', cm: [12, 18], w: 5, art: () => fishSVG('#b8c4cc', '#e8eef2') },
  { id: 'perch', name: 'a striped perch', cm: [15, 26], w: 4, art: () => fishSVG('#9ab85a', '#e8d27a', true) },
  { id: 'carp', name: 'a big golden carp', cm: [30, 52], w: 2, art: () => fishSVG('#d9a24a', '#f2d48a') },
  { id: 'pike', name: 'a huge pike', cm: [55, 85], w: 0.8, art: () => fishSVG('#6f8f4a', '#d8e0a0', false, true) },
  { id: 'boot', name: 'an old boot', junk: true, w: 1.4, art: () => BOOT },
  { id: 'weed', name: 'a clump of waterweed', junk: true, w: 1.4, art: () => WEED },
  { id: 'bottle', name: 'a message in a bottle', junk: true, w: 0.7, art: () => TREASURE_ART.bottle },
];
const FISH_PER_DAY = 5;

const FISHER = { hair: 'short', hairColor: '#8a8a86', skin: '#e8b48c', face: 'grin', glasses: 'none', topStyle: 'tee', pattern: 'plain', top: '#5a8f4a', bottom: 'trousers', bottomColor: '#4a4a3a', shoes: 'boots', shoeColor: '#3b2f2a', hat: 'cap', accent: '#e0b040' };

export function renderLake(ctx) {
  ({ S, go, carryHome } = ctx);
  refresh = ctx.updateChrome || (() => {});
  if (S.lake.fishDay !== S.day) { S.lake.fishDay = S.day; S.lake.fish = 0; }
  drawLake();
}

function timeOfDay(clock) {
  if (clock < 10 * 60) return 'morning';
  if (clock < 17 * 60) return 'day';
  if (clock < 19 * 60 + 30) return 'evening';
  return 'dusk';
}

let scene, mode = null;
const msg = (text) => { const m = $('#lk-msg'); if (m) m.innerHTML = text; };
const alive = (el) => el && el.isConnected;

function drawLake() {
  const cat = S.cats.find((c) => c.away);
  const act = cat ? (ACTS[cat.away.activity] ? cat.away.activity : 'fish') : null;
  const tod = timeOfDay(S.clock);
  mode = null;
  sceneEl.innerHTML = `
    <div class="lake-scene tod-${tod} ${act ? `act-${act}` : 'calm'}">
      <div class="lk-sky"><div class="lk-stars"></div><div class="lk-sun"></div><div class="lk-moon"></div><div class="clouds" aria-hidden="true"><i></i><i></i><i></i></div></div>
      <div class="lk-rainbow">${RAINBOW}</div>
      <div class="lk-hills"></div>
      <div class="lk-trees">${[0, 1, 0, 1, 0, 0, 1].map((k) => `<i>${TREE(k)}</i>`).join('')}</div>
      <div class="lk-water"><i></i><i></i><i></i><i></i></div>
      <div class="lk-mist"></div>
      <div class="lk-lily l1">${LILY}</div><div class="lk-lily l2">${LILY}</div>
      <div class="lk-duck d1" data-tap="duck">${DUCK}</div><div class="lk-duck d2" data-tap="duck">${DUCK}</div>
      <div class="lk-life"></div>
      ${act === 'log' ? `<div class="lk-log">${LOG}</div>` : ''}
      <div class="lk-dock">${DOCK}</div>
      <div class="lk-shore"></div>
      ${act === 'tree' ? `<div class="lk-willow">${WILLOW}</div>` : ''}
      ${act === 'boat' ? `<div class="lk-rowboat">${BOAT}</div>` : ''}
      <div class="lk-reeds r1">${REEDS}</div><div class="lk-reeds r2">${REEDS}</div>
      <div class="lk-fish">${FISH}</div>
      <div class="lk-frog" data-tap="frog">${FROG}</div>
      ${act === 'butterfly' ? `<div class="lk-bflies">${['#f6a5c0', '#9ad0f5', '#f8d36a'].map((c, i) => `<i class="b${i}">${BUTTERFLY(c)}</i>`).join('')}</div>` : ''}
      <div class="lk-bobber">${BOBBER}</div>
      <svg class="lk-line" aria-hidden="true"><line/></svg>
      <div class="lk-owner"><div class="lo-in">${ownerSVG(S.owner)}</div></div>
      ${cat ? `<div class="lk-cat" style="left:${ACTS[act].at}%;--s:${cat.size}">
          <div class="lc-alert">!</div><div class="say"></div>
          <div class="lc-busy">${act === 'boat' ? catSVG(cat, 'sleep', 'lk') : catWalkSVG(cat, 'lk')}</div><div class="lc-look">${catSVG(cat, 'calm', 'lk')}</div>
        </div>` : ''}
      <div class="lk-rain"></div>
      ${tod === 'dusk' ? `<div class="lk-fireflies">${Array.from({ length: 14 }, () => `<i style="left:${rand(4, 96).toFixed(1)}%;top:${rand(30, 80).toFixed(1)}%;animation-delay:${rand(-6, 0).toFixed(2)}s"></i>`).join('')}</div>` : ''}
      <div class="lake-sign">${BUILDINGS.lake}<span>${t('Lake')}</span></div>
    </div>
    <div class="card lake-panel" id="lake-panel"></div>`;
  scene = $('.lake-scene');
  scene.addEventListener('click', onTap);
  startLife(tod, !!cat);
  const panel = $('#lake-panel');
  if (cat) lakeRescue(cat, act, panel);
  else calmPanel(panel, tod);
}

// ---------------------------------------------------------------------------
// Life at the lake: something happens every few seconds.
// ---------------------------------------------------------------------------
function addLife(cls, html, ms, tap) {
  const el = document.createElement('div');
  el.className = `lk-life-el ${cls}`;
  if (tap) el.dataset.tap = tap;
  el.innerHTML = html;
  $('.lk-life', scene).appendChild(el);
  if (ms) later(ms, () => el.remove());
  return el;
}

// A speech bubble over an element of the scene.
function pop(el, text) {
  if (!alive(el)) return;
  const r = el.getBoundingClientRect(), s = scene.getBoundingClientRect();
  const b = document.createElement('div');
  b.className = 'lk-bubble';
  b.textContent = text;
  b.style.left = `${r.left - s.left + r.width / 2}px`;
  b.style.top = `${r.top - s.top}px`;
  scene.appendChild(b);
  later(1500, () => b.remove());
}

// Rings on the water at a point (px inside the scene).
function rings(x, y, big = false) {
  const r = document.createElement('i');
  r.className = `lk-ring${big ? ' big' : ''}`;
  r.style.left = `${x}px`;
  r.style.top = `${y}px`;
  scene.appendChild(r);
  later(1000, () => r.remove());
}

function fishJump() {
  const f = $('.lk-fish', scene);
  if (!f) return;
  f.classList.remove('jump'); void f.offsetWidth; f.classList.add('jump');
}

const LIFE = {
  heron: { w: 2, run: () => addLife('lk-heron', HERON, 12000, 'heron') },
  ducklings: { w: 3, run: () => addLife('lk-ducklings', `<i class="mum">${DUCK}</i>${[0, 1, 2].map((i) => `<i class="kid k${i}">${DUCKLING}</i>`).join('')}`, 17000, 'ducklings') },
  dragonfly: { w: 3, run: () => { addLife('lk-dragonfly a', DRAGONFLY, 7000); later(500, () => addLife('lk-dragonfly b', DRAGONFLY, 7000)); } },
  boat: { w: 2, run: () => fisherBoat() },
  turtle: { w: 2, run: () => addLife('lk-turtle', TURTLE, 11000, 'turtle') },
  butterflies: { w: 2, day: true, run: () => addLife('lk-butterflies', ['#f6a5c0', '#9ad0f5', '#f8d36a'].map((c, i) => `<i class="b${i}">${BUTTERFLY(c)}</i>`).join(''), 10000) },
  swan: { w: 2, run: () => addLife('lk-swan', SWAN, 20000, 'swan') },
  kingfisher: { w: 2, day: true, run: () => kingfisher() },
  fish: { w: 3, run: () => fishJump() },
};

function fisherBoat(close = false) {
  const el = addLife(`lk-fisher${close ? ' close' : ''}`, `<div class="fb-man">${ownerSVG(FISHER)}</div><div class="fb-rod"></div><div class="fb-boat">${BOAT}</div>`, close ? 9000 : 26000, 'fisher');
  return el;
}

function kingfisher() {
  const el = addLife('lk-kingfisher', KINGFISHER, 3200);
  later(1300, () => {
    if (!alive(el)) return;
    const s = scene.getBoundingClientRect(), r = el.getBoundingClientRect();
    rings(r.left - s.left + r.width / 2, s.height * 0.62);
  });
}

function startLife(tod, rescuing) {
  let lastKind = null;
  const kinds = Object.entries(LIFE).filter(([, v]) => !(v.day && tod === 'dusk'));
  const next = () => {
    if (!alive(scene)) return;
    const choices = kinds.filter(([k]) => k !== lastKind).map(([k, v]) => [k, v.w]);
    lastKind = pickWeighted(choices);
    LIFE[lastKind].run();
    later(rand(rescuing ? 7000 : 4500, rescuing ? 11000 : 8000), next);
  };
  later(1200, next);
  every(5200, () => { if (chance(0.5)) fishJump(); });
  // Now and then a summer shower, and then a rainbow.
  if (tod !== 'dusk' && chance(0.18)) {
    later(rand(8000, 20000), () => {
      if (!alive(scene)) return;
      scene.classList.add('raining');
      if (!mode && !S.cats.some((c) => c.away)) msg(t('A summer shower! The ducks don\'t mind at all.'));
      later(9000, () => {
        scene.classList.remove('raining');
        $('.lk-rainbow', scene)?.classList.add('show');
        if (!mode && !S.cats.some((c) => c.away)) msg(t('The rain stopped, and look: a rainbow over the lake!'));
        later(12000, () => $('.lk-rainbow', scene)?.classList.remove('show'));
      });
    });
  }
}

// Tapping the animals.
function onTap(e) {
  const el = e.target.closest('[data-tap]');
  if (!el) return;
  const kind = el.dataset.tap;
  if (kind === 'duck' || kind === 'ducklings') {
    pop(el, t('Quack!'));
    el.classList.remove('dive'); void el.offsetWidth; el.classList.add('dive');
  } else if (kind === 'frog') {
    pop(el, t('Ribbit!'));
    el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
  } else if (kind === 'heron') {
    if (el.classList.contains('fly')) return;
    pop(el, t('Kraak!'));
    el.classList.add('fly');
    later(1600, () => el.remove());
  } else if (kind === 'turtle') {
    el.classList.add('hide');
    later(900, () => el.remove());
  } else if (kind === 'swan') {
    pop(el, t('Hiss!'));
    el.classList.remove('flap'); void el.offsetWidth; el.classList.add('flap');
  } else if (kind === 'fisher') {
    fisherGift(el);
  } else if (kind === 'sparkle') {
    collect(el);
  }
}

function fisherGift(el) {
  const man = el.querySelector('.fb-man');
  man.innerHTML = ownerSVG(FISHER, 'wave');
  later(1500, () => { if (alive(man)) man.innerHTML = ownerSVG(FISHER); });
  if (S.lake.gift === S.day || S.cats.some((c) => c.away)) { pop(el, t('Hello there!')); return; }
  S.lake.gift = S.day;
  S.pantry.treats++;
  save(S);
  pop(el, t('For your cats!'));
  flyTo(el, $('.lk-owner', scene), fishSVG('#b8c4cc', '#e8eef2'));
  msg(t('The fisherman waves and tosses you a fish for your cats. It goes in the treat jar (+1 treat).'));
}

// Something flies in an arc from one element to another.
function flyTo(fromEl, toEl, html, cls = 'lk-flyer') {
  const s = scene.getBoundingClientRect(), a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
  const x0 = a.left - s.left + a.width / 2, y0 = a.top - s.top + a.height / 2;
  const x1 = b.left - s.left + b.width / 2, y1 = b.top - s.top + b.height * 0.4;
  const f = document.createElement('div');
  f.className = cls;
  f.innerHTML = html;
  scene.appendChild(f);
  const mid = { x: (x0 + x1) / 2, y: Math.min(y0, y1) - 70 };
  f.animate([
    { transform: `translate(${x0}px, ${y0}px) rotate(0deg)` },
    { transform: `translate(${mid.x}px, ${mid.y}px) rotate(180deg)`, offset: 0.5 },
    { transform: `translate(${x1}px, ${y1}px) rotate(360deg)` },
  ], { duration: 900, easing: 'ease-in-out', fill: 'forwards' });
  later(950, () => f.remove());
}

// ---------------------------------------------------------------------------
// A visit without a runaway cat: things to do.
// ---------------------------------------------------------------------------
const INTRO = {
  morning: 'Morning mist hangs over the lake. The ducks are just waking up.',
  day: 'The lake glitters in the sun. Ducks paddle by, and now and then a fish jumps.',
  evening: 'The sun is going down and the water glows orange. The fish are hungry now.',
  dusk: 'It is getting dark. Fireflies blink over the reeds and the frogs are singing.',
};

function calmPanel(panel, tod) {
  panel.innerHTML = `
    <p>${t(INTRO[tod])} ${t('None of your cats is here, so the lake is all yours.')}</p>
    <div class="lake-acts">
      <button class="btn" data-lk="stone">${STONE}<span>${t('Skip stones')}</span></button>
      <button class="btn" data-lk="fish">${BOBBER}<span>${t('Go fishing')}</span></button>
      <button class="btn" data-lk="ducks">${BREAD}<span>${t('Feed the ducks')}</span></button>
      <button class="btn" data-lk="finds">${TREASURE_ART.shell}<span id="lk-finds-label"></span></button>
    </div>
    <div class="lake-sub" id="lk-sub"></div>
    <p class="mg-msg" id="lk-msg"></p>
    <p class="small muted">${t('Tap the animals. Keep an eye on the shore, too: sometimes something glitters there.')}</p>
    <div class="row-end"><button class="btn primary" data-map>${t('Back to the map')}</button></div>`;
  findsLabel();
  panel.querySelector('[data-map]').onclick = () => go('map');
  panel.querySelector('.lake-acts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lk]');
    if (!b) return;
    const k = b.dataset.lk;
    if (k === 'finds') return showFinds();
    if (mode) stopMode();
    if (k === 'stone') stoneGame();
    else if (k === 'fish') fishing();
    else if (k === 'ducks') feedDucks();
  });
  // Treasures turn up on the shore now and then.
  let nextSparkle = performance.now() + rand(3000, 7000);
  every(1000, () => {
    if (!alive(scene) || $('.lk-sparkle', scene) || performance.now() < nextSparkle) return;
    nextSparkle = performance.now() + rand(9000, 16000);
    const sp = addLife('lk-sparkle', SPARKLE, 11000, 'sparkle');
    sp.style.left = `${rand(14, 62).toFixed(1)}%`;
    sp.style.bottom = `${rand(3, 15).toFixed(1)}%`;
    sp.setAttribute('role', 'button');
    sp.setAttribute('aria-label', t('Something glitters'));
  });
}

function findsLabel() {
  const l = $('#lk-finds-label');
  if (l) l.textContent = t('Treasures {k}/{all}', { k: S.lake.found.length, all: TREASURES.length });
}

let stopFn = null;
function stopMode() {
  if (stopFn) stopFn();
  stopFn = null;
  mode = null;
  const sub = $('#lk-sub');
  if (sub) sub.innerHTML = '';
}

function ownerPose(pose) {
  const o = $('.lk-owner .lo-in', scene);
  if (o) o.innerHTML = ownerSVG(S.owner, pose) + (mode === 'fish' ? ROD : '');
}

// ---- skipping stones ----------------------------------------------------------
function stoneGame() {
  mode = 'stone';
  const sub = $('#lk-sub');
  sub.innerHTML = `
    <p class="small">${t('Throw when the marker is in the green: the better the throw, the more times the stone skips.')}</p>
    <div class="lk-meter"><i class="ok"></i><i class="sweet"></i><b></b></div>
    <div class="lake-controls"><button class="btn primary" id="lk-throw">${t('Throw!')}</button><button class="btn ghost" id="lk-stop">${t('Done')}</button>
      <span class="small muted" id="lk-best">${S.lake.best ? t('Your record: {count} skips', { count: S.lake.best }) : ''}</span></div>`;
  let x = 0, dir = 1, last = performance.now(), flying = false, live = true;
  const needle = sub.querySelector('.lk-meter b');
  const step = (now) => {
    if (!live || !alive(needle)) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!flying) {
      x += dir * dt * 1.3;
      if (x > 1) { x = 1; dir = -1; }
      if (x < 0) { x = 0; dir = 1; }
      needle.style.left = `${x * 100}%`;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  stopFn = () => { live = false; };
  $('#lk-stop').onclick = stopMode;
  $('#lk-throw').onclick = () => {
    if (flying) return;
    flying = true;
    const a = 1 - Math.abs(x - 0.5) * 2;
    const skips = clamp(Math.round(Math.pow(a, 1.5) * 7 + rand(-0.6, 0.6)), 0, 8);
    throwStone(skips, (n) => {
      flying = false;
      if (!live) return;
      if (n === 0) msg(t('Plop! The stone sank straight away.'));
      else if (n > S.lake.best) {
        S.lake.best = n;
        save(S);
        msg(`<b>${t('New record: {count} skips!', { count: n })}</b>`);
        const b = $('#lk-best'); if (b) b.textContent = t('Your record: {count} skips', { count: n });
        burst(scene, scene.clientWidth * 0.5, scene.clientHeight * 0.5, STAR, 'star', 6);
      } else msg(t('{count} skips!', { count: n }));
      if (n >= 5) track(S, 'bigSkips');
    });
  };
}

function throwStone(skips, done) {
  const W = scene.clientWidth, H = scene.clientHeight;
  const s = scene.getBoundingClientRect(), o = $('.lk-owner', scene).getBoundingClientRect();
  ownerPose('reach');
  later(500, () => { if (mode === 'stone') ownerPose('stand'); });
  const x0 = o.left - s.left + o.width * 0.8, y0 = o.top - s.top + o.height * 0.42;
  const pts = [{ x: x0, y: y0, t: 0 }];
  let x = x0 + W * 0.16, y = H * 0.74, tt = 450, len = W * 0.11, dur = 330;
  pts.push({ x, y, t: tt, apex: H * 0.18 });
  let n = 0;
  for (let i = 0; i < skips; i++) {
    const nx = x + len;
    if (nx > W * 0.6) break; // the jetty is in the way after that
    x = nx; y -= H * 0.012; tt += dur;
    pts.push({ x, y, t: tt, apex: Math.max(6, len * 0.3) });
    len *= 0.8; dur *= 0.86; n++;
  }
  const total = tt + 350;
  const frames = [{ transform: `translate(${x0}px, ${y0}px)`, opacity: 1, offset: 0 }];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], q = pts[i - 1];
    frames.push({ transform: `translate(${(p.x + q.x) / 2}px, ${Math.min(p.y, q.y) - p.apex}px)`, opacity: 1, offset: ((p.t + q.t) / 2) / total });
    frames.push({ transform: `translate(${p.x}px, ${p.y}px)`, opacity: 1, offset: p.t / total });
  }
  frames.push({ transform: `translate(${x}px, ${y + 6}px) scale(.5)`, opacity: 0, offset: 1 });
  const st = document.createElement('div');
  st.className = 'lk-stone';
  st.innerHTML = STONE;
  scene.appendChild(st);
  st.animate(frames, { duration: total, easing: 'linear', fill: 'forwards' });
  for (let i = 1; i < pts.length; i++) later(pts[i].t, () => alive(scene) && rings(pts[i].x, pts[i].y + 4, i === pts.length - 1));
  later(total + 50, () => { st.remove(); done(n); });
}

// ---- fishing from the jetty -----------------------------------------------------------
function fishing() {
  if (S.lake.fish >= FISH_PER_DAY) return msg(t('The fish have stopped biting for today. Come back tomorrow!'));
  mode = 'fish';
  const sub = $('#lk-sub');
  const ownerEl = $('.lk-owner', scene), bob = $('.lk-bobber', scene), line = $('.lk-line', scene);
  ownerEl.classList.add('fishing');
  ownerPose('reach');
  sub.innerHTML = `
    <p class="small">${t('Wait for the float to be pulled right under, then reel in! If you pull while a fish is only nibbling, it gets away.')}</p>
    <div class="lake-controls"><button class="btn primary" id="lk-reel" disabled>${t('Reel in!')}</button><button class="btn" id="lk-cast" hidden>${t('Cast again')}</button><button class="btn ghost" id="lk-stop">${t('Stop fishing')}</button>
      <span class="small muted" id="lk-left"></span></div>
    <div class="lk-catch" id="lk-catch"></div>`;
  const reel = $('#lk-reel'), castBtn = $('#lk-cast');
  const left = () => { $('#lk-left').textContent = t('Fish left today: {count}', { count: FISH_PER_DAY - S.lake.fish }); };
  left();
  let state = 'walk', timers = [], live = true;
  const T = (ms, fn) => { timers.push(setTimeout(() => live && fn(), ms)); };
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  onCleanup(() => { live = false; clear(); });
  // Keep the fishing line between the rod tip and the float.
  const drawLine = () => {
    if (!live || !alive(line)) return;
    const s = scene.getBoundingClientRect();
    const tip = scene.querySelector('.rod-tip');
    const l = line.querySelector('line');
    if (tip && bob.classList.contains('out')) {
      const a = tip.getBoundingClientRect(), b = bob.getBoundingClientRect();
      line.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`);
      l.setAttribute('x1', a.left - s.left); l.setAttribute('y1', a.top - s.top);
      l.setAttribute('x2', b.left - s.left + b.width / 2); l.setAttribute('y2', b.top - s.top + 2);
      line.style.display = 'block';
    } else line.style.display = 'none';
    requestAnimationFrame(drawLine);
  };
  requestAnimationFrame(drawLine);
  const setBob = (cls) => { bob.classList.remove('nibble', 'bite'); void bob.offsetWidth; if (cls) bob.classList.add(cls); };
  const bobRings = (big) => { const s = scene.getBoundingClientRect(), b = bob.getBoundingClientRect(); rings(b.left - s.left + b.width / 2, b.top - s.top + b.height * 0.7, big); };

  function cast() {
    clear();
    $('#lk-catch').innerHTML = '';
    castBtn.hidden = true;
    reel.disabled = false;
    state = 'cast';
    bob.classList.remove('out'); void bob.offsetWidth; bob.classList.add('out');
    msg(t('Swish! The float lands on the water. Now wait…'));
    T(700, () => { state = 'wait'; bobRings(false); });
    // A few nibbles, then a real bite.
    let at = rand(1800, 3200);
    for (let i = randInt(0, 3); i > 0; i--) {
      T(at, () => { state = 'nibble'; setBob('nibble'); msg(t('Something is nibbling…')); });
      T(at + 600, () => { if (state === 'nibble') { state = 'wait'; setBob(''); } });
      at += rand(1300, 2600);
    }
    T(at, () => { state = 'bite'; setBob('bite'); bobRings(true); msg(`<b>${t('It\'s biting!')}</b>`); reel.classList.add('urgent'); });
    T(at + 1000, () => { if (state === 'bite') { state = 'over'; setBob(''); reel.classList.remove('urgent'); msg(t('Too slow! The fish nibbled off the bait and swam away.')); roundOver(); } });
  }
  function roundOver() {
    reel.disabled = true;
    reel.classList.remove('urgent');
    bob.classList.remove('out', 'nibble', 'bite');
    if (S.lake.fish >= FISH_PER_DAY) { castBtn.hidden = true; msgAdd(t('That was the last fish for today.')); return; }
    castBtn.hidden = false;
  }
  const msgAdd = (text) => { const m = $('#lk-msg'); if (m) m.innerHTML += ` ${text}`; };
  reel.onclick = () => {
    if (state === 'wait' || state === 'nibble') {
      clear(); state = 'over'; setBob('');
      msg(t('Too early! The fish got scared and swam off.'));
      roundOver();
    } else if (state === 'bite') {
      clear(); state = 'over';
      landCatch();
      roundOver();
    }
  };
  castBtn.onclick = cast;
  $('#lk-stop').onclick = stopMode;
  stopFn = () => {
    live = false; clear();
    ownerEl.classList.remove('fishing');
    bob.classList.remove('out', 'nibble', 'bite');
    line.style.display = 'none';
    mode = null;
    ownerPose('stand');
  };
  T(900, cast);

  function landCatch() {
    const opts = CATCHES.map((c) => [c, c.id === 'bottle' && S.lake.found.includes('bottle') ? 0.25 : c.w]);
    const c = pickWeighted(opts);
    const s = scene.getBoundingClientRect(), b = bob.getBoundingClientRect();
    rings(b.left - s.left + b.width / 2, b.top - s.top + b.height * 0.7, true);
    flyTo(bob, ownerEl, c.art(), 'lk-flyer big');
    const box = $('#lk-catch');
    if (!c.junk) {
      const cm = randInt(c.cm[0], c.cm[1]);
      S.lake.fish++;
      S.pantry.treats++;
      track(S, 'fish');
      save(S);
      left();
      box.innerHTML = `<div class="catch-card">${c.art()}<div><b>${t(c.name)}</b><span>${cm} cm</span></div></div>`;
      msg(t('You caught {fish}! It goes in the treat jar for your cats (+1 treat).', { fish: t(c.name) }));
      if (c.id === 'pike') burst(scene, scene.clientWidth * 0.75, scene.clientHeight * 0.4, STAR, 'star', 6);
    } else if (c.id === 'bottle') {
      box.innerHTML = `<div class="catch-card">${c.art()}<div><b>${t(c.name)}</b></div></div>`;
      msg(t('Something heavy… a message in a bottle!'));
      gainTreasure('bottle');
    } else {
      box.innerHTML = `<div class="catch-card">${c.art()}<div><b>${t(c.name)}</b></div></div>`;
      msg(c.id === 'boot' ? t('Oh no, an old boot! No fish in it, either.') : t('Just a clump of slimy waterweed. Yuck!'));
    }
  }
}

// ---- feeding the ducks --------------------------------------------------------------
function feedDucks() {
  mode = 'ducks';
  const ownerEl = $('.lk-owner', scene);
  scene.classList.add('ducks-fed');
  ownerPose('reach');
  const s = scene.getBoundingClientRect(), o = ownerEl.getBoundingClientRect();
  const x0 = o.left - s.left + o.width * 0.8, y0 = o.top - s.top + o.height * 0.42;
  for (let i = 0; i < 9; i++) {
    later(i * 120, () => {
      if (!alive(scene)) return;
      const c = document.createElement('div');
      c.className = 'lk-crumb';
      c.innerHTML = BREAD;
      scene.appendChild(c);
      const x1 = s.width * rand(0.12, 0.34), y1 = s.height * rand(0.6, 0.7);
      c.animate([
        { transform: `translate(${x0}px, ${y0}px)` },
        { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 40}px)`, offset: 0.5 },
        { transform: `translate(${x1}px, ${y1}px)`, opacity: 1, offset: 0.85 },
        { transform: `translate(${x1}px, ${y1 + 4}px)`, opacity: 0 },
      ], { duration: 900, easing: 'ease-out', fill: 'forwards' });
      later(950, () => { c.remove(); if (alive(scene)) rings(x1, y1); });
    });
  }
  const kids = addLife('lk-ducklings fed', [0, 1, 2].map((i) => `<i class="kid k${i}">${DUCKLING}</i>`).join(''), 9000, 'ducklings');
  later(2600, () => { for (const d of scene.querySelectorAll('.lk-duck')) pop(d, t('Quack!')); });
  later(3400, () => pop(kids, t('Peep peep!')));
  msg(t(pick([
    'The ducks come paddling over and gobble up the crumbs. Quack quack!',
    'A whole duck family hurries over for the bread, ducklings and all.',
    'Splash! The ducks race each other for the biggest crumb.',
  ])));
  const end = later(9000, () => stopMode());
  stopFn = () => { clearTimeout(end); scene.classList.remove('ducks-fed'); kids.remove(); ownerPose('stand'); mode = null; };
  later(700, () => { if (mode === 'ducks') ownerPose('stand'); });
}

// ---- treasures on the shore -------------------------------------------------------------
function collect(el) {
  el.remove();
  const unfound = TREASURES.filter((x) => !S.lake.found.includes(x.id) && x.id !== 'bottle');
  const id = unfound.length && chance(0.75) ? pick(unfound).id : pick(TREASURES.filter((x) => x.id !== 'bottle')).id;
  gainTreasure(id);
}

function gainTreasure(id) {
  const tr = treasure(id);
  const fresh = !S.lake.found.includes(id);
  if (fresh) S.lake.found.push(id);
  track(S, 'treasures');
  let extra = '';
  if (id === 'coin') { S.money += 10; extra = ` ${t('It is worth {price}!', { price: euro(10) })}`; refresh(); }
  if (id === 'mouse') { for (const c of S.cats) c.happiness = clamp(c.happiness + 3, 0, 100); extra = ` ${t('Your cats will love it.')}`; }
  save(S);
  findsLabel();
  const note = id === 'bottle' ? `<p class="bottle-note">“${t(pick(BOTTLE_NOTES))}”</p>` : '';
  const head = fresh ? t('New treasure: {thing}!', { thing: t(tr.name) }) : t('Another one: {thing}. You already have one in your collection.', { thing: t(tr.name) });
  msg(`<span class="find">${TREASURE_ART[id]}<span><b>${head}</b>${extra}</span></span>${note}`);
  if (fresh) burst(scene, scene.clientWidth * 0.4, scene.clientHeight * 0.8, STAR, 'star', 5);
  if (fresh && S.lake.found.length === TREASURES.length) {
    S.money += 100;
    refresh();
    notify(S, t('You found every treasure at the lake! The lake keeper gave you €100 for your collection.'), 'good');
    save(S);
  }
}

function showFinds() {
  modal(`<h2>${t('Lake treasures')}</h2>
    <p>${t('Things found on the shore and in the water: {k} of {all}.', { k: S.lake.found.length, all: TREASURES.length })}</p>
    <div class="finds-grid">${TREASURES.map((x) => S.lake.found.includes(x.id)
    ? `<div class="find-cell">${TREASURE_ART[x.id]}<span>${t(x.name)}</span></div>`
    : '<div class="find-cell unknown"><b>?</b><span>???</span></div>').join('')}</div>
    <p class="small muted">${S.lake.best ? t('Your stone skipping record: {count} skips.', { count: S.lake.best }) : ''}</p>
    <div class="row-end"><button class="btn primary" data-close>${t('Close')}</button></div>`, { cls: 'finds-modal' });
}

// ---------------------------------------------------------------------------
// Rescue: sneak up while the cat is busy, freeze when it looks around, or call
// it, then carry it home.
// ---------------------------------------------------------------------------
function lakeRescue(cat, act, panel) {
  const p = catP(cat);
  const n = p.n;
  const A = ACTS[act];
  const catEl = $('.lk-cat', scene), ownerEl = $('.lk-owner', scene), sayEl = catEl.querySelector('.say');
  const catLeft = A.at;
  panel.innerHTML = `
    <p><b>${t('There\'s {n}!', p)}</b> ${t(A.text, p)}</p>
    <div class="lake-hud"><span>${t('Distance')}</span><span class="bar wide"><i id="lk-dist" style="width:100%"></i></span></div>
    <div class="lake-controls">
      <button class="btn primary sneak-btn" id="lk-sneak">${t('Hold to sneak closer')}</button>
      <button class="btn" id="lk-call">${t('Call {n}', p)}</button>
      ${S.pantry.treats ? `<button class="btn" id="lk-shake">${t('Shake the treats ({count})', { count: S.pantry.treats })}</button>` : ''}
    </div>
    <p class="mg-msg" id="lk-msg"></p>
    <p class="small muted">${t(S.pantry.treats ? 'Hold the button to sneak up while {n} is busy. When {n} pricks up the ears, let go and freeze! You can also try calling {n} or shaking the treat bag.' : 'Hold the button to sneak up while {n} is busy. When {n} pricks up the ears, let go and freeze! You can also try calling {n}.', p)}</p>`;
  const say = (text) => { sayEl.textContent = text; sayEl.classList.remove('show'); void sayEl.offsetWidth; sayEl.classList.add('show'); };
  const slow = act === 'boat' ? 1.7 : 1; // a sleepy cat stays busy longer
  let d = 1, holding = false, state = 'busy', switchAt = performance.now() + rand(2000, 3500) * slow, startles = 0, done = false, calledAt = 0, last = performance.now(), live = true, drifted = false, minD = 1;
  onCleanup(() => { live = false; });
  const setState = (st) => { state = st; catEl.classList.toggle('warn', st === 'warn'); catEl.classList.toggle('look', st === 'look'); };
  const ownerAt = () => 4 + (catLeft - 14 - 4) * (1 - d);
  const place = () => {
    ownerEl.style.left = `${ownerAt()}%`;
    $('#lk-dist').style.width = `${d * 100}%`;
  };
  const sneakBtn = $('#lk-sneak');
  const start = (e) => { e.preventDefault(); if (done) return; holding = true; ownerEl.classList.add('sneaking'); ownerEl.querySelector('.lo-in').innerHTML = ownerSVG(S.owner, 'sneak'); };
  const stop = () => { holding = false; ownerEl.classList.remove('sneaking'); if (!done) ownerEl.querySelector('.lo-in').innerHTML = ownerSVG(S.owner); };
  sneakBtn.addEventListener('pointerdown', start);
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) sneakBtn.addEventListener(ev, stop);
  sneakBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  function startle(text) {
    startles++;
    cat.trust = clamp(cat.trust - 1, 0, 100);
    d = Math.min(1, d + 0.3);
    say(t('Mrrrow!'));
    catEl.classList.add('dash');
    later(600, () => catEl.classList.remove('dash'));
    msg(text || t('{n} saw you creeping up and jumped away! Freeze when {n} pricks up the ears.', p));
    setState('busy');
    switchAt = performance.now() + rand(2500, 4000) * slow;
  }
  function caught(came) {
    if (done) return;
    done = true;
    holding = false;
    setState('look');
    d = 0; place();
    ownerEl.classList.remove('sneaking');
    ownerEl.querySelector('.lo-in').innerHTML = ownerSVG(S.owner, 'reach');
    catEl.style.transition = 'left .6s ease, bottom .6s ease';
    catEl.style.left = `${catLeft - 8}%`;
    if (act === 'tree' || act === 'log' || act === 'dock' || act === 'boat') catEl.style.bottom = '8%';
    if (act === 'log') { const lg = $('.lk-log', scene); if (lg) lg.classList.add('ashore'); }
    catEl.querySelector('.lc-look').innerHTML = catSVG(cat, 'happy', 'lk');
    catEl.classList.add('got');
    sayEl.classList.remove('show');
    burst(scene, scene.clientWidth * (catLeft - 6) / 100, scene.clientHeight * 0.55, HEART, 'heart', 4);
    const fish = act === 'fish' && chance(0.5);
    cat.away = null;
    cat.trust = clamp(cat.trust + (startles ? 1 : 3), 0, 100);
    cat.happiness = clamp(cat.happiness + 6 + (fish ? 5 : 0), 0, 100);
    track(S, 'rescues');
    notify(S, t('{n} was found at the lake and is coming home.', catP(cat, { n: cat.name })), 'info');
    save(S);
    const parts = [came ? t('{n} came running to you!', p) : act === 'tree' ? t('{n} jumped down from the willow right into your arms!', p) : t('You scooped {n} up!', p)];
    if (act === 'log') parts.push(t('The log bumped into the shore just in time.'));
    if (act === 'boat') parts.push(t('{n} was so sleepy that {n} hardly noticed.', p));
    if (fish) parts.push(t('{n} even caught a little fish. So proud!', p));
    msg(parts.join(' '));
    $('.lake-controls').innerHTML = `<button class="btn primary" id="lk-home">${t('Take {n} home', p)}</button>`;
    $('#lk-home').onclick = () => carryHome(cat);
  }
  $('#lk-call').onclick = () => {
    const now = performance.now();
    if (done || now - calledAt < 2500) return;
    calledAt = now;
    if (act !== 'boat' && chance(0.12 + (cat.trust / 100) * 0.55)) { say(t('Mrrp!')); return comeToYou(); }
    say('…');
    if (act === 'boat') return msg(t('{n} is fast asleep and doesn\'t hear you. Sneak up quietly instead.', p));
    msg(`${t('{n} flicks an ear and ignores you.', p)} ${cat.trust < 50 ? t('{n} doesn\'t trust you enough yet to come when called.', p) : t('Try again in a moment.')}`);
  };
  const shake = $('#lk-shake');
  if (shake) shake.onclick = () => {
    if (done || !S.pantry.treats) return;
    S.pantry.treats--;
    shake.textContent = t('Shake the treats ({count})', { count: S.pantry.treats });
    if (chance(0.5 + (cat.trust / 100) * 0.45)) { say('!!!'); msg(t('*rattle rattle* {n} hears the treats…', p)); comeToYou(); }
    else { say('…'); msg(t('{n} looks… but the lake is more interesting.', p)); }
    if (!S.pantry.treats) shake.remove();
  };
  function comeToYou() {
    done = true;
    catEl.classList.add('come');
    catEl.style.transition = 'left 1.2s ease-in, bottom 1.2s ease-in';
    catEl.style.left = `${ownerAt() + 8}%`;
    if (act === 'tree' || act === 'dock' || act === 'log') catEl.style.bottom = '8%';
    if (act === 'log') { const lg = $('.lk-log', scene); if (lg) lg.classList.add('ashore'); }
    later(1250, () => { done = false; catEl.style.transition = ''; caught(true); });
  }

  // Something may happen while you sneak up.
  if (chance(0.55)) {
    later(rand(5000, 9000), () => {
      if (done || !live) return;
      const ev = pick(['dog', 'ducks', 'fisher']);
      if (ev === 'dog') {
        const dog = addLife('lk-dog', DOG, 3200);
        later(400, () => pop(dog, t('Woof woof!')));
        later(900, () => { if (!done) startle(t('A dog ran past barking! {n} got a fright and jumped back.', p)); say(t('Hiss!')); });
      } else if (ev === 'ducks') {
        for (const dk of scene.querySelectorAll('.lk-duck')) { pop(dk, t('Quack quack!')); dk.classList.add('dive'); later(1300, () => dk.classList.remove('dive')); }
        setState('busy');
        switchAt = performance.now() + 5000;
        msg(t('The ducks start a noisy squabble and {n} can\'t take their eyes off them. Sneak closer now!', p));
      } else {
        const boat = fisherBoat(true);
        later(2500, () => {
          if (done || !alive(boat)) return;
          pop(boat, t('Here, kitty!'));
          flyTo(boat, catEl, fishSVG('#b8c4cc', '#e8eef2'));
          setState('busy');
          switchAt = performance.now() + 5500;
          later(900, () => say(t('*munch munch*')));
          msg(t('A fisherman tossed {n} a little fish. {n} is busy munching. Quick, sneak closer!', p));
        });
      }
    });
  }

  function frame(now) {
    if (!live || !alive(scene)) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!done) {
      if (holding) {
        if (state === 'look') startle();
        else d = Math.max(0, d - dt * 0.12);
        if (d <= 0.03) caught(false);
      }
      if (act === 'log' && !holding) {
        d = Math.min(1, d + dt * 0.012);
        minD = Math.min(minD, d);
        if (d - minD > 0.1 && !drifted) { drifted = true; msg(t('The log is drifting further out. Hurry!')); }
      }
      if (now > switchAt && !done) {
        if (state === 'busy') { setState('warn'); say('?'); switchAt = now + 650; }
        else if (state === 'warn') { setState('look'); switchAt = now + rand(1000, 1900) / slow; }
        else { setState('busy'); say(t(A.line)); switchAt = now + rand(1800, 4200) * slow * (cat.personality === 'shy' ? 0.7 : 1); if (act === 'fish' || act === 'dock') fishJump(); }
      }
      place();
    }
    requestAnimationFrame(frame);
  }
  place();
  say(t(A.line));
  msg('');
  requestAnimationFrame(frame);
}
