// Kocie dni: scenes, UI and player actions.
import { RULES, PERSONALITIES, SHOP_ITEMS, TRICKS, trickByName, itemById, NAMES, ILLNESSES, VET_TOOLS, CHECKUP_TOOLS, CLOCK, MEALS, TIME_COST, LAKE_ACTIVITIES, OWNER_OPTIONS, OWNER_DEFAULT, HOUSE_ROOMS } from './data.js';
import { catSVG, catWalkSVG, ageLabel, shortAge, raceLabel, moodFor } from './cats.js';
import {
  ICONS, itemSVG, SOFA, PLANT, SHELF, VASE, SHARDS, WINDOW, bowlSVG, VET, BUILDINGS, LEASH_PERSON, COUNTER, UPPER_CABINETS, TABLE, FRIDGE,
  BIGBED, BOX, WARDROBE, FRAME, frameSVG, windowSVG, FLOOR_LAMP, WALL_CLOCK, PENDANT, STRING_LIGHTS, TREE, POND,
  FURNITURE, TOOLS, SIGNALS, BROOM, JUG, PUDDLE, TREAT, KIBBLE, CARRIER, CARRIER_BARS,
  ownerSVG, ANGER, BROKEN_HEART, CLOCK_ICON, SCOOP, BATHTUB, SINK, MIRROR, PAPER, PAPER_TRAIL, litterSVG, WASHER, TOWELS,
  FENCE, GATE, GARDEN_TREE, FLOWER_BED, BIRDBATH, PATIO, DOCK, REEDS, DUCK, FISH, FROG, LILY,
  BUNTING, CLIMB_WALL, BALL_PIT, CAT_WHEEL, DANGLE_TOY, FERN, DAYBED, FEEDER, LEMON_TREE, ROUND_WINDOW, BEAM, LADDER, TRUNK, ATTIC_BOXES, CUSHIONS,
  BOOKSHELF, FIREPLACE, ARMCHAIR, GLOBE, SCAFFOLD, HAMMER, NAIL, CAKE, PARTY_HAT,
} from './art.js';
import { newState, load, save, clearSave, notify, willing, startWeek, missionDef, track, advanceDay, adoptCat, makeSick, clockStr, mealAt, nextMeal, mealsFor, due, runAway, capacity } from './state.js';
import { $, sceneEl, modalRoot, modal, closeModal, toast, systemNotify, every, later, runCleanup, onCleanup, burst, wait, confetti } from './ui.js';
import { trainTrick, playSession, strokeSession, medicineGame, vetTool, vetTreat } from './minigames.js';
import { pick, chance, clamp, euro, escapeHtml as h, todayStr, daysBetween, cap, listJoin, rand, randInt } from './util.js';

let S = null;
// The selected cat: the one the panel, the object menu and care actions apply to.
const cur = () => S.cats.find((c) => c.id === S.sel) || S.cats[0] || null;
const catById = (id) => S.cats.find((c) => c.id === id);
const select = (id) => { S.sel = id; save(S); };
const firstCat = () => S.cats[0];
const HEART = `<span class="fx-heart">${ICONS.heart}</span>`;
const needsCare = (c) => !c.away && (!c.daily.played || due(S, c, 'food') || due(S, c, 'water'));
const home = () => S.cats.filter((c) => !c.away);
const needsVet = (c) => c.sick || !c.vetDone || (c.nextVetDay && c.nextVetDay <= S.day && c.lastVetDay !== S.day);

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
function boot() {
  S = load() || newState();
  layoutHouse();
  setupNav();
  const away = catchUpRealDays();
  if (S.scene === 'intro') {
    intro();
  } else {
    go(S.scene);
    if (away) showMorning(away, true);
  }
  registerServiceWorker();
  setInterval(tick, 1000);
}

// ---------------------------------------------------------------------------
// The day clock: one game minute passes every real second while you play.
// Food and water are given at three meal times; cats may run off to the lake.
// ---------------------------------------------------------------------------
let ticks = 0;
function tick() {
  if (!S || document.hidden) return;
  // Annoyed cats calm down over time.
  for (const a of actors) a.el.classList.toggle('annoyed', annoyLevel(a.cat) >= 40);
  if (S.phase !== 'free' || S.clock >= CLOCK.end) return;
  passTime(1);
  if (++ticks % 15 === 0) save(S);
}

function passTime(min) {
  if (S.phase !== 'free' || !min) return;
  const t0 = S.clock;
  const t1 = Math.min(CLOCK.end, t0 + min);
  if (t1 === t0) return;
  S.clock = t1;
  let changed = false;
  MEALS.forEach((m, i) => {
    if (t0 < m.to && t1 >= m.to) {
      changed = true;
      const missed = home().filter((c) => mealsFor(c).includes(i) && (!c.daily.meals.includes(i) || !c.daily.drinks.includes(i)));
      if (missed.length) toast(`${m.name} time is over. ${listJoin(missed.map((c) => h(c.name)))} missed ${m.name.toLowerCase()}.`, 'warn');
    }
    if (t0 < m.from && t1 >= m.from && t1 < m.to) {
      changed = true;
      const who = home().filter((c) => mealsFor(c).includes(i));
      if (who.length) toast(`${ICONS.bell} ${m.name} time! Food and water for ${listJoin(who.map((c) => h(c.name)))}.`, 'good');
    }
  });
  if (t0 < CLOCK.bedtime && t1 >= CLOCK.bedtime) { changed = true; toast(`It's ${clockStr(CLOCK.bedtime)}: time for bed. Tap Sleep when you're done.`); }
  for (const c of S.cats) {
    const at = c.daily.escapeAt;
    if (at != null && !c.daily.escaped && at > t0 && at <= t1) tryEscape(c);
  }
  updateClock();
  if (changed) { save(S); renderHomePanel(); updateChrome(); }
}

function updateClock() {
  const el = $('#hud-day');
  if (!el) return;
  const wk = `Day ${S.day} · Week ${Math.floor((S.day - 1) / 7) + 1}`;
  if (S.phase !== 'free') { el.textContent = wk; return; }
  const i = mealAt(S.clock);
  const part = i >= 0 ? MEALS[i].name : S.clock >= CLOCK.bedtime ? 'Bedtime' : '';
  el.innerHTML = `${wk} <span class="hud-clock ${S.clock >= CLOCK.bedtime ? 'late' : ''}">${CLOCK_ICON}${clockStr(S.clock)}${part ? ` <small>${part}</small>` : ''}</span>`;
}

// Days pass in real life too: each new calendar day advances the game by one day.
function catchUpRealDays() {
  const today = todayStr();
  const diff = daysBetween(S.lastRealDate, today);
  S.lastRealDate = today;
  if (diff <= 0) { save(S); return null; }
  const n = Math.min(diff, 30);
  let msgs = [];
  for (let i = 0; i < n; i++) msgs = msgs.concat(advanceDay(S));
  save(S);
  const salary = msgs.filter((m) => m.startsWith('Your job paid')).length;
  const rest = [...new Set(msgs.filter((m) => !m.startsWith('Your job paid')))];
  const out = [`${n} day${n === 1 ? '' : 's'} passed while you were away.`, `Your job paid ${euro(salary * RULES.dailyIncome)}.`, ...rest.slice(-8)];
  const urgent = rest.filter((m) => /vet|unwell|sick|Emergency/i.test(m));
  if (urgent.length) systemNotify(urgent[urgent.length - 1]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene switching and chrome (HUD, nav, objective)
// ---------------------------------------------------------------------------
const SCENES = { asylum: renderAsylum, map: renderMap, vet: renderVet, shop: renderShop, home: renderHome, lake: renderLake };

function go(name) {
  runCleanup();
  closeModal();
  S.scene = name;
  save(S);
  sceneEl.className = `scene scene-${name}`;
  sceneEl.innerHTML = '';
  SCENES[name]();
  updateChrome();
  sceneEl.scrollTop = 0;
}

let lastMoney = null;
function updateChrome() {
  const cat = cur();
  $('#hud').hidden = false;
  updateClock();
  $('#hud-owner').innerHTML = ownerSVG(S.owner, 'stand', 'head');
  const more = S.cats.length > 1 ? ` · +${S.cats.length - 1} more` : '';
  $('#hud-cat').innerHTML = cat
    ? `${h(cat.name)} · ${shortAge(cat)}${cat.sick ? ' · <span class="sick-tag">sick</span>' : ''}${cat.away ? ' · <span class="sick-tag">ran away</span>' : ''}${more}`
    : 'No cat yet';
  const money = $('#hud-money');
  money.innerHTML = `${ICONS.coin}<span>${euro(S.money)}</span>`;
  if (lastMoney !== null && lastMoney !== S.money) {
    money.classList.remove('pulse');
    void money.offsetWidth;
    money.classList.add('pulse');
  }
  lastMoney = S.money;

  $('#nav').hidden = !cat;
  $('#nav-missions').disabled = S.phase !== 'free';
  const badge = $('#badge');
  badge.hidden = !S.unread;
  badge.textContent = S.unread > 9 ? '9+' : S.unread;

  const obj = $('#objective');
  const text = objectiveText();
  obj.hidden = !text;
  obj.innerHTML = text;
}

function objectiveText() {
  const c = S.phase === 'free' ? cur() : firstCat();
  const n = c ? h(c.name) : '';
  switch (S.phase) {
    case 'asylum': return 'Walk past the cages and click a cat to meet it.';
    case 'toVet': return S.scene === 'vet' ? `Help the vet examine ${n}.` : `Take ${n} to the vet. Pick the vet on the map.`;
    case 'toHome': return `Take ${n} home.`;
    case 'toShop': return S.scene === 'shop' ? 'Buy food, a cat bed and a toy, then pay.' : `Leave ${n} at home and go to the supermarket.`;
    case 'unpack': return S.scene === 'home' ? 'Put down your stuff.' : 'Go home and put down your stuff.';
    case 'free': {
      const d = c.daily;
      const chip = (ok, label) => `<span class="chip ${ok ? 'ok' : ''}">${ok ? ICONS.check : ''}${label}</span>`;
      const meal = (kind, label) => {
        const list = kind === 'food' ? d.meals : d.drinks;
        const total = mealsFor(c).length;
        if (due(S, c, kind)) return `<span class="chip due">${label} ${list.length}/${total}</span>`;
        return chip(list.length >= total, `${label} ${list.length}/${total}`);
      };
      if (c.away) {
        return `<span class="obj-label">${n}</span><button class="chip warn" data-lake>${n} ran away to the lake: go and find ${n}</button>`;
      }
      let extra = '';
      const nx = nextMeal(S.clock);
      if (mealAt(S.clock) < 0 && nx >= 0) extra += `<span class="chip soft">${MEALS[nx].name} at ${clockStr(MEALS[nx].from)}</span>`;
      const gone = S.cats.filter((x) => x.away && x !== c);
      if (gone.length) extra += `<button class="chip warn" data-lake>${listJoin(gone.map((x) => h(x.name)))} ran away</button>`;
      if (c.sick) extra += `<button class="chip warn" data-vet="${c.id}">${n} is sick: go to the vet</button>`;
      else if (c.meds && !d.medsGiven) extra += `<span class="chip warn">Medicine</span>`;
      else if (!c.vetDone) extra += `<button class="chip warn" data-vet="${c.id}">First vet check-up</button>`;
      else if (c.nextVetDay && c.nextVetDay <= S.day && c.lastVetDay !== S.day) extra += `<button class="chip warn" data-vet="${c.id}">Vet check-up due</button>`;
      const others = S.cats.filter((x) => x !== c && (x.sick || needsCare(x)));
      if (others.length) extra += `<span class="chip warn soft">${listJoin(others.map((x) => h(x.name)))} need${others.length === 1 ? 's' : ''} you too</span>`;
      return `<span class="obj-label">${S.cats.length > 1 ? n : 'Today'}</span>${chip(d.played > 0, `Play${d.played ? ` ×${d.played}` : ''}`)}${meal('food', 'Food')}${meal('water', 'Water')}${extra}`;
    }
    default: return '';
  }
}

function setupNav() {
  $('#nav-map .ico').innerHTML = ICONS.map;
  $('#nav-missions .ico').innerHTML = ICONS.star;
  $('#nav-bag .ico').innerHTML = ICONS.bag;
  $('#nav-news .ico').innerHTML = ICONS.bell;
  $('#nav').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-nav]');
    if (!b || b.disabled) return;
    const k = b.dataset.nav;
    if (k === 'map') {
      if (S.phase === 'asylum') return toast('Choose a cat first.');
      go('map');
    } else if (k === 'missions') showMissions();
    else if (k === 'bag') showBag();
    else if (k === 'news') showNews();
  });
  $('#objective').addEventListener('click', (e) => {
    const v = e.target.closest('[data-vet]');
    if (v) takeToVet(+v.dataset.vet);
    if (e.target.closest('[data-lake]')) travel('lake');
  });
  $('#hud-owner').addEventListener('click', () => showLook());
}

// ---------------------------------------------------------------------------
// Intro: a misty white screen slowly unravels to reveal the cat asylum
// ---------------------------------------------------------------------------
function intro() {
  go('asylum');
  $('#hud').hidden = true;
  $('#objective').hidden = true;
  const mist = document.createElement('div');
  mist.className = 'mist';
  mist.innerHTML = `
    <div class="fog f1"></div><div class="fog f2"></div><div class="fog f3"></div><div class="fog f4"></div>
    <div class="mist-title"><h1>Kocie dni</h1><p>Tap to begin</p></div>`;
  $('#app').appendChild(mist);
  let done = false;
  const unravel = () => {
    if (done) return;
    done = true;
    mist.classList.add('unravel');
    setTimeout(() => { mist.remove(); updateChrome(); }, 3600);
  };
  mist.addEventListener('click', unravel);
  setTimeout(unravel, 2600);
}

// ---------------------------------------------------------------------------
// Cat asylum
// ---------------------------------------------------------------------------
function renderAsylum() {
  for (const c of S.shelter) c.mood = moodFor(c);
  const visiting = S.phase === 'free';
  sceneEl.innerHTML = `
    <div class="asylum">
      <div class="asylum-sign">Cat Asylum</div>
      ${visiting ? `<p class="asylum-note">You have ${S.cats.length} cat${S.cats.length === 1 ? '' : 's'}. Your house fits ${capacity(S)}${S.home.rooms.length < HOUSE_ROOMS.length ? ' (build rooms at home to fit more)' : ''}. ${S.shelter.length} cats are waiting for a home.</p>` : ''}
      <div class="corridor-wrap">
        <button class="walk walk-left" aria-label="Walk left">${ICONS.back}</button>
        <div class="corridor" id="corridor">${S.shelter.length ? S.shelter.map(cageHTML).join('') : '<p class="empty-cages">All the cages are empty today. New cats arrive every few days.</p>'}</div>
        <button class="walk walk-right" aria-label="Walk right">${ICONS.fwd}</button>
      </div>
      <p class="hint">Scroll or use the arrows to walk past the cages. Click a cat to meet it.</p>
      ${visiting ? '<div class="row-center"><button class="btn primary" data-map>Back to the map</button></div>' : ''}
    </div>`;
  const corridor = $('#corridor');
  $('.walk-left').onclick = () => corridor.scrollBy({ left: -260, behavior: 'smooth' });
  $('.walk-right').onclick = () => corridor.scrollBy({ left: 260, behavior: 'smooth' });
  const back = sceneEl.querySelector('[data-map]');
  if (back) back.onclick = () => go('map');
  corridor.addEventListener('click', (e) => {
    const cage = e.target.closest('.cage');
    if (!cage) return;
    const cat = S.shelter.find((c) => String(c.id) === cage.dataset.id);
    if (cat) inspectCat(cat, cage);
  });
  // The cats change mood now and then: some hiss, some purr.
  every(2200, () => {
    const cat = pick(S.shelter);
    if (!cat) return;
    cat.mood = moodFor(cat);
    const cage = corridor.querySelector(`.cage[data-id="${cat.id}"]`);
    if (cage) updateCage(cage, cat);
  });
}

function moodText(mood) {
  return mood === 'hiss' ? 'Hsss!' : mood === 'purr' ? 'prrr…' : '';
}

function cageHTML(cat) {
  return `
    <button class="cage" data-id="${cat.id}" aria-label="Meet ${h(cat.name || 'an unnamed cat')}">
      <div class="cage-inner">
        <div class="mood-bubble ${cat.mood}">${moodText(cat.mood)}</div>
        <div class="cage-cat" style="--s:${cat.size}">${catSVG(cat, cat.mood, 'c')}</div>
        <div class="bars"></div>
      </div>
      <div class="plate">${cat.name ? h(cat.name) : '<i>No name yet</i>'}</div>
    </button>`;
}

function updateCage(cage, cat) {
  cage.querySelector('.cage-cat').innerHTML = catSVG(cat, cat.mood, 'c');
  const b = cage.querySelector('.mood-bubble');
  b.className = `mood-bubble ${cat.mood}`;
  b.textContent = moodText(cat.mood);
}

function inspectCat(cat, cage) {
  // Zoom the corridor in on the chosen cage, then show the info bubbles.
  const r = cage.getBoundingClientRect();
  const cr = sceneEl.getBoundingClientRect();
  sceneEl.style.setProperty('--zx', `${r.left + r.width / 2 - cr.left}px`);
  sceneEl.style.setProperty('--zy', `${r.top + r.height / 2 - cr.top + sceneEl.scrollTop}px`);
  sceneEl.classList.add('zoomed');
  const p = PERSONALITIES[cat.personality];
  const mood = cat.mood === 'hiss' ? 'hiss' : 'calm';
  const m = modal(`
    <div class="inspect-stage">
      <div class="inspect-cat">${catSVG(cat, mood, 'z')}</div>
      <div class="bubble b1"><small>Age</small><b>${ageLabel(cat)}</b></div>
      <div class="bubble b2"><small>Name</small><b>${cat.name ? h(cat.name) : 'Unnamed'}</b></div>
      <div class="bubble b3"><small>Race</small><b>${raceLabel(cat)}</b></div>
      <div class="bubble b4"><small>Personality</small><b>${p.label}</b></div>
    </div>
    <div class="inspect-foot">
      <button class="btn ghost" data-close>Back</button>
      <button class="btn primary" data-adopt>Adopt for ${euro(cat.price)}</button>
    </div>`, { cls: 'inspect', onClose: () => sceneEl.classList.remove('zoomed') });
  m.querySelector('[data-adopt]').onclick = () => {
    if (S.cats.length >= capacity(S)) return houseFull();
    if (S.money < cat.price) return toast(`You need ${euro(cat.price)} but have ${euro(S.money)}.`, 'warn');
    if (cat.name) return confirmAdopt(cat, cat.name);
    askName(cat);
  };
}

function askName(cat) {
  const suggestion = pick(NAMES);
  const m = modal(`
    <h2>Name your cat</h2>
    <p>This cat doesn't have a name yet. What will you call them?</p>
    <div class="name-row">
      <input id="cat-name" maxlength="16" placeholder="${suggestion}" autocomplete="off">
      <button class="btn ghost" id="dice" title="Suggest a name">Suggest</button>
    </div>
    <div class="row-end">
      <button class="btn ghost" data-close>Back</button>
      <button class="btn primary" id="name-ok">Adopt</button>
    </div>`, { onClose: () => sceneEl.classList.remove('zoomed') });
  const input = m.querySelector('#cat-name');
  input.focus();
  m.querySelector('#dice').onclick = () => { input.value = pick(NAMES); };
  const ok = () => confirmAdopt(cat, input.value.trim() || input.placeholder);
  m.querySelector('#name-ok').onclick = ok;
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
}

function confirmAdopt(cat, name) {
  sceneEl.classList.remove('zoomed');
  const first = S.cats.length === 0;
  const c = adoptCat(S, cat, name);
  notify(S, `You adopted ${name}.`, 'info');
  save(S);
  if (first) {
    toast(`You adopted <b>${h(name)}</b>! Now take ${h(name)} to the vet.`, 'good');
    go('map');
  } else {
    toast(`<b>${h(name)}</b> is coming home with you! Book a first vet check-up soon.`, 'good');
    arriving = c.id;
    go('home');
  }
}

// ---------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------
const PLACES = { home: 'Your house', vet: 'Vet', shop: 'Supermarket', asylum: 'Cat asylum', lake: 'Lake' };

function lockReason(dest) {
  const n = firstCat()?.name;
  if (dest === 'vet' && S.cats.some((c) => c.sick)) return null;
  switch (S.phase) {
    case 'toVet': return dest === 'vet' ? null : `First, take ${n} to the vet.`;
    case 'toHome': return dest === 'home' ? null : `Take ${n} home first.`;
    case 'toShop': return dest === 'shop' ? null : `Go to the supermarket to buy food, a bed and a toy.`;
    case 'unpack': return dest === 'home' ? null : 'Go home and put down your stuff first.';
    default: return null;
  }
}

// Going somewhere on the map takes a little time.
function travel(dest) {
  passTime(TIME_COST.travel);
  go(dest);
}

function renderMap() {
  const asylum = S.phase === 'free';
  const places = Object.entries(PLACES).filter(([k]) => (k !== 'asylum' && k !== 'lake') || asylum);
  const runaway = S.cats.find((c) => c.away);
  sceneEl.innerHTML = `
    <div class="map ${asylum ? 'has-asylum' : ''}">
      <div class="clouds" aria-hidden="true"><i></i><i></i><i></i></div>
      <svg class="roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${['edge', 'fill', 'dash'].map((c) => `<path class="${c}" d="M22 74 C35 60 40 40 50 28 M50 28 C60 40 66 62 78 74 M22 74 C40 82 60 82 78 74${asylum ? ' M50 28 C62 22 72 26 80 33' : ''}" />`).join('')}
      </svg>
      ${asylum ? '' : `<div class="pond" aria-hidden="true">${POND}</div>`}
      <div class="flowers" aria-hidden="true">${'<i></i>'.repeat(7)}</div>
      <div class="trees" aria-hidden="true">${[0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1].map((k) => `<i>${TREE(k)}</i>`).join('')}</div>
      <h2 class="map-title">Where to?</h2>
      ${places.map(([k, label]) => {
        const lock = lockReason(k);
        const alert = k === 'lake' && runaway ? `<i class="place-alert" title="${h(runaway.name)} is here">${catSVG(runaway, 'calm', 'map')}</i>` : '';
        return `<button class="place place-${k} ${lock ? 'locked' : ''} ${alert ? 'has-alert' : ''}" data-dest="${k}">
          ${BUILDINGS[k]}${alert}<span>${lock ? ICONS.lock : ''}${label}</span></button>`;
      }).join('')}
    </div>`;
  sceneEl.querySelector('.map').addEventListener('click', (e) => {
    const b = e.target.closest('.place');
    if (!b) return;
    const lock = lockReason(b.dataset.dest);
    if (lock) return toast(lock);
    if (b.dataset.dest === 'vet') S.vetFor = (S.cats.find((c) => c.sick && !c.away) || home().find((c) => c.id === S.sel) || home()[0] || cur()).id;
    travel(b.dataset.dest);
  });
}

// Pops a cat into the carrier and walks to the vet.
function takeToVet(id) {
  const cat = catById(id);
  if (!cat) return;
  if (cat.away) return toast(`${h(cat.name)} isn't home. Find ${h(cat.name)} at the lake first.`, 'warn');
  annoy(cat, 8);
  passTime(TIME_COST.travel);
  select(id);
  S.vetFor = id;
  save(S);
  const t = document.createElement('div');
  t.className = 'travel';
  t.innerHTML = `<div class="travel-row"><div class="travel-owner">${ownerSVG(S.owner, 'reach')}</div><div class="travel-carrier"><div class="tc-back">${CARRIER}</div><div class="tc-cat">${catSVG(cat, cat.sick ? 'sick' : 'calm', 'tr')}</div><div class="tc-bars">${CARRIER_BARS}</div></div></div><p>Off to the vet with ${h(cat.name)}…</p>`;
  $('#app').appendChild(t);
  setTimeout(() => { go('vet'); t.classList.add('out'); }, 1700);
  setTimeout(() => t.remove(), 2400);
}

// ---------------------------------------------------------------------------
// Lake: runaway cats end up here. Sneak up while the cat is busy, freeze when
// it looks around, or call it, then carry it home.
// ---------------------------------------------------------------------------
const LAKE_SPOT = { fish: 60, duck: 56, frog: 66, dock: 80 }; // the cat's position, % from the left

function renderLake() {
  const cat = S.cats.find((c) => c.away);
  const act = cat ? cat.away.activity : null;
  sceneEl.innerHTML = `
    <div class="lake-scene ${act ? `act-${act}` : 'calm'}">
      <div class="lk-sky"><div class="lk-sun"></div><div class="clouds" aria-hidden="true"><i></i><i></i><i></i></div></div>
      <div class="lk-hills"></div>
      <div class="lk-trees">${[0, 1, 0, 1, 0, 0, 1].map((k) => `<i>${TREE(k)}</i>`).join('')}</div>
      <div class="lk-water"><i></i><i></i><i></i><i></i></div>
      <div class="lk-lily l1">${LILY}</div><div class="lk-lily l2">${LILY}</div>
      <div class="lk-duck d1">${DUCK}</div><div class="lk-duck d2">${DUCK}</div>
      <div class="lk-dock">${DOCK}</div>
      <div class="lk-shore"></div>
      <div class="lk-reeds r1">${REEDS}</div><div class="lk-reeds r2">${REEDS}</div>
      <div class="lk-fish">${FISH}</div>
      <div class="lk-frog">${FROG}</div>
      <div class="lk-owner"><div class="lo-in">${ownerSVG(S.owner)}</div></div>
      ${cat ? `<div class="lk-cat" style="left:${LAKE_SPOT[act]}%;--s:${cat.size}">
          <div class="lc-alert">!</div><div class="say"></div>
          <div class="lc-busy">${catWalkSVG(cat, 'lk')}</div><div class="lc-look">${catSVG(cat, 'calm', 'lk')}</div>
        </div>` : ''}
      <div class="lake-sign">${BUILDINGS.lake}<span>Lake</span></div>
    </div>
    <div class="card lake-panel" id="lake-panel"></div>`;
  const panel = $('#lake-panel');
  if (!cat) {
    panel.innerHTML = `<p>The lake is quiet. Ducks paddle by, and now and then a fish jumps. None of your cats is here.</p>
      <div class="row-end"><button class="btn primary" data-map>Back to the map</button></div>`;
    panel.querySelector('[data-map]').onclick = () => go('map');
    every(3500, () => fishJump());
    return;
  }
  lakeRescue(cat, panel);
}

function fishJump() {
  const f = $('.lk-fish');
  if (!f) return;
  f.classList.remove('jump'); void f.offsetWidth; f.classList.add('jump');
}

function lakeRescue(cat, panel) {
  const n = h(cat.name);
  const act = cat.away.activity;
  const scene = $('.lake-scene');
  const catEl = $('.lk-cat'), ownerEl = $('.lk-owner'), sayEl = catEl.querySelector('.say');
  const catLeft = LAKE_SPOT[act];
  panel.innerHTML = `
    <p><b>There's ${n}!</b> ${n} ${LAKE_ACTIVITIES[act].text}.</p>
    <div class="lake-hud"><span>Distance</span><span class="bar wide"><i id="lk-dist" style="width:100%"></i></span></div>
    <div class="lake-controls">
      <button class="btn primary sneak-btn" id="lk-sneak">Hold to sneak closer</button>
      <button class="btn" id="lk-call">Call ${n}</button>
      ${S.pantry.treats ? `<button class="btn" id="lk-shake">Shake the treats (${S.pantry.treats})</button>` : ''}
    </div>
    <p class="mg-msg" id="lk-msg"></p>
    <p class="small muted">Hold the button to sneak up while ${n} is busy. When ${n} pricks up the ears, let go and freeze! You can also try calling ${n}${S.pantry.treats ? ' or shaking the treat bag' : ''}.</p>`;
  const msg = (t) => { $('#lk-msg').innerHTML = t; };
  const say = (t) => { sayEl.textContent = t; sayEl.classList.remove('show'); void sayEl.offsetWidth; sayEl.classList.add('show'); };
  let d = 1, holding = false, state = 'busy', switchAt = performance.now() + rand(2000, 3500), startles = 0, done = false, calledAt = 0, last = performance.now(), live = true;
  onCleanup(() => { live = false; });
  const setState = (st) => { state = st; catEl.classList.toggle('warn', st === 'warn'); catEl.classList.toggle('look', st === 'look'); };
  const place = () => {
    const ownerLeft = 4 + (catLeft - 14 - 4) * (1 - d);
    ownerEl.style.left = `${ownerLeft}%`;
    $('#lk-dist').style.width = `${d * 100}%`;
  };
  const sneakBtn = $('#lk-sneak');
  const start = (e) => { e.preventDefault(); if (done) return; holding = true; ownerEl.classList.add('sneaking'); ownerEl.querySelector('.lo-in').innerHTML = ownerSVG(S.owner, 'sneak'); };
  const stop = () => { holding = false; ownerEl.classList.remove('sneaking'); if (!done) ownerEl.querySelector('.lo-in').innerHTML = ownerSVG(S.owner); };
  sneakBtn.addEventListener('pointerdown', start);
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) sneakBtn.addEventListener(ev, stop);
  sneakBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  function startle() {
    startles++;
    cat.trust = clamp(cat.trust - 1, 0, 100);
    d = Math.min(1, d + 0.3);
    say('Mrrrow!');
    catEl.classList.add('dash');
    later(600, () => catEl.classList.remove('dash'));
    msg(`${n} saw you creeping up and jumped away! Freeze when ${n} pricks up the ears.`);
    setState('busy');
    switchAt = performance.now() + rand(2500, 4000);
  }
  function caught(came) {
    if (done) return;
    done = true;
    holding = false;
    setState('look');
    d = 0; place();
    ownerEl.classList.remove('sneaking');
    ownerEl.querySelector('.lo-in').innerHTML = ownerSVG(S.owner, 'reach');
    catEl.style.left = `${catLeft - 8}%`;
    catEl.querySelector('.lc-look').innerHTML = catSVG(cat, 'happy', 'lk');
    burst(scene, scene.clientWidth * (catLeft - 6) / 100, scene.clientHeight * 0.55, HEART, 'heart', 4);
    const fish = act === 'fish' && chance(0.5);
    cat.away = null;
    cat.trust = clamp(cat.trust + (startles ? 1 : 3), 0, 100);
    cat.happiness = clamp(cat.happiness + 6 + (fish ? 5 : 0), 0, 100);
    track(S, 'rescues');
    notify(S, `You found ${cat.name} at the lake and brought ${cat.name} home.`, 'info');
    save(S);
    msg(`${came ? `${n} came running to you!` : `You scooped ${n} up!`}${fish ? ` ${n} even caught a little fish. So proud!` : ''}`);
    $('.lake-controls').innerHTML = `<button class="btn primary" id="lk-home">Take ${n} home</button>`;
    $('#lk-home').onclick = () => carryHome(cat);
  }
  $('#lk-call').onclick = () => {
    const now = performance.now();
    if (done || now - calledAt < 2500) return;
    calledAt = now;
    if (chance(0.12 + (cat.trust / 100) * 0.55)) { say('Mrrp!'); return comeToYou(); }
    say('…');
    msg(`${n} flicks an ear and ignores you. ${cat.trust < 50 ? `${n} doesn't trust you enough yet to come when called.` : 'Try again in a moment.'}`);
  };
  const shake = $('#lk-shake');
  if (shake) shake.onclick = () => {
    if (done || !S.pantry.treats) return;
    S.pantry.treats--;
    shake.textContent = `Shake the treats (${S.pantry.treats})`;
    if (chance(0.5 + (cat.trust / 100) * 0.45)) { say('!!!'); msg(`*rattle rattle* ${n} hears the treats…`); comeToYou(); }
    else { say('…'); msg(`${n} looks… but the fish are more interesting.`); }
    if (!S.pantry.treats) shake.remove();
  };
  function comeToYou() {
    done = true;
    catEl.classList.add('come');
    catEl.style.transition = 'left 1.2s ease-in';
    catEl.style.left = `${4 + (catLeft - 14 - 4) * (1 - d) + 8}%`;
    later(1250, () => { done = false; catEl.style.transition = ''; caught(true); });
  }
  function frame(now) {
    if (!live) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!done) {
      if (holding) {
        if (state === 'look') startle();
        else d = Math.max(0, d - dt * 0.12);
        if (d <= 0.03) caught(false);
      }
      if (now > switchAt && !done) {
        if (state === 'busy') { setState('warn'); say('?'); switchAt = now + 650; }
        else if (state === 'warn') { setState('look'); switchAt = now + rand(1000, 1900); }
        else { setState('busy'); say(LAKE_ACTIVITIES[act].line); switchAt = now + rand(1800, 4200) * (cat.personality === 'shy' ? 0.7 : 1); if (act === 'fish' || act === 'dock') fishJump(); }
      }
      place();
    }
    requestAnimationFrame(frame);
  }
  place();
  say(LAKE_ACTIVITIES[act].line);
  msg('');
  requestAnimationFrame(frame);
}

// Carries a found cat home in the carrier.
function carryHome(cat) {
  passTime(TIME_COST.travel);
  const t = document.createElement('div');
  t.className = 'travel';
  t.innerHTML = `<div class="travel-row"><div class="travel-owner">${ownerSVG(S.owner, 'reach')}</div><div class="travel-carrier"><div class="tc-back">${CARRIER}</div><div class="tc-cat">${catSVG(cat, 'calm', 'tr')}</div><div class="tc-bars">${CARRIER_BARS}</div></div></div><p>Back home with ${h(cat.name)}…</p>`;
  $('#app').appendChild(t);
  arriving = cat.id;
  select(cat.id);
  setTimeout(() => { go('home'); t.classList.add('out'); }, 1500);
  setTimeout(() => t.remove(), 2200);
}

// ---------------------------------------------------------------------------
// Vet: help examine the cat with the vet's tools, then do the treatment.
// ---------------------------------------------------------------------------
function renderVet() {
  const atHome = home();
  if (!atHome.length) {
    sceneEl.innerHTML = `<div class="card center-card"><p>None of your cats is home to bring to the vet.</p><button class="btn primary" data-go-map>Open map</button></div>`;
    sceneEl.querySelector('[data-go-map]').onclick = () => go('map');
    return;
  }
  const cat = atHome.find((c) => c.id === S.vetFor) || atHome.find((c) => c.sick) || atHome[0];
  S.vetFor = cat.id;
  const picker = atHome.length > 1
    ? `<div class="vet-pick">Who are you bringing in? ${atHome.map((c) => `<button class="pick-chip ${c.id === cat.id ? 'on' : ''}" data-who="${c.id}">${h(c.name)}${c.sick ? ' <b class="sick-tag">sick</b>' : !c.vetDone ? ' <small>new</small>' : ''}</button>`).join('')}</div>`
    : '';
  sceneEl.innerHTML = `
    <div class="vet-room">
      <div class="vet-sign">${BUILDINGS.vet}<span>Vet clinic</span></div>
      ${picker}
      <div class="vet-view">
        <div class="vet-stage">
          <div class="vet-person">${VET}</div>
          <div class="exam-spot" style="--s:${cat.size}"><div class="exam-cat">${catSVG(cat, cat.sick ? 'sick' : 'calm', 'v')}</div></div>
        </div>
      </div>
      <div class="card vet-panel" id="vet-panel"></div>
    </div>`;
  sceneEl.querySelector('.vet-pick')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-who]');
    if (b) { S.vetFor = +b.dataset.who; select(S.vetFor); go('vet'); }
  });
  const panel = $('#vet-panel');
  panel.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });
  const n = h(cat.name);
  if (!cat.sick && cat.lastVetDay === S.day) {
    panel.innerHTML = `<p class="speech">${n} already had a check-up today and is healthy. Come back on <b>day ${cat.nextVetDay}</b>, or straight away if ${n} gets sick.</p>
      <div class="row-end"><button class="btn primary" data-go="map">Open map</button></div>`;
    return;
  }
  const greet = cat.sick
    ? `Oh dear, ${n} doesn't look well. You say ${n} ${ILLNESSES[cat.sick].hint}? Let's find out what's wrong. Pick a tool to examine ${n}.`
    : cat.vetDone ? `Welcome back! Time for ${n}'s check-up. Use ${CHECKUP_TOOLS} of my tools to examine ${n}.` : `Hello! So this is ${n}. Let's have a good look: use ${CHECKUP_TOOLS} of my tools to examine ${n}.`;
  examStage(cat, panel, greet);
}

function examStage(cat, panel, greet) {
  const used = new Set();
  const findings = [];
  let busy = false;
  const n = h(cat.name);
  const draw = (speech) => {
    panel.innerHTML = `<p class="speech">${speech}</p>
      <div class="tool-tray">${Object.entries(VET_TOOLS).map(([k, t]) => `<button class="tool ${used.has(k) ? 'used' : ''}" data-tool="${k}" ${busy ? 'disabled' : ''}>${TOOLS[k]}<span>${t.verb}</span></button>`).join('')}</div>
      <ul class="findings">${findings.map((f) => `<li class="${f.bad ? 'bad' : ''}">${f.bad ? '⚠️' : '✓'} ${h(f.text)}</li>`).join('')}</ul>
      ${cat.sick ? '' : `<p class="small muted">${used.size}/${CHECKUP_TOOLS} checks done</p>`}`;
  };
  draw(greet);
  panel.onclick = async (e) => {
    const b = e.target.closest('[data-tool]');
    if (!b || busy) return;
    const k = b.dataset.tool;
    busy = true;
    used.add(k);
    draw(`${VET_TOOLS[k].verb}…`);
    const catEl = $('.exam-cat');
    catEl.classList.add('being-examined');
    await vetTool(catEl, k);
    if (!catEl.isConnected) return;
    catEl.classList.remove('being-examined');
    busy = false;
    const ill = cat.sick && ILLNESSES[cat.sick];
    if (ill && k === ill.tool) {
      findings.push({ text: ill.finding, bad: true });
      draw(`Found it! ${n} has <b>${ill.name}</b>. Now you can help with the treatment.`);
      panel.onclick = null;
      panel.querySelectorAll('.tool').forEach((t) => { t.disabled = true; });
      await wait(1400);
      if (catEl.isConnected) treatStage(cat, panel, ill);
      return;
    }
    findings.push({ text: VET_TOOLS[k].normal, bad: false });
    if (!cat.sick && used.size >= CHECKUP_TOOLS) { panel.onclick = null; return checkupReport(cat, panel, findings); }
    draw(cat.sick ? `${VET_TOOLS[k].normal} Hmm, that's not it. Try another tool. (${n} ${ill.hint}.)` : `${VET_TOOLS[k].normal} Next check?`);
  };
}

async function treatStage(cat, panel, ill) {
  const n = h(cat.name);
  const id = cat.sick;
  panel.innerHTML = `<p class="speech">${ill.treat.verb}. Go ahead, ${n} trusts you!</p><p class="treat-msg"></p>`;
  const catEl = $('.exam-cat');
  await vetTreat(catEl, cat, ill.treat, panel.querySelector('.treat-msg'));
  if (!catEl.isConnected) return;
  cat.sick = null;
  cat.sickDays = 0;
  cat.health = clamp(cat.health + 20, 0, 100);
  cat.trust = clamp(cat.trust + 3, 0, 100);
  if (ill.meds) cat.meds = { illness: id, name: ill.meds.name, left: ill.meds.doses };
  if (ill.bandage) cat.bandage = ill.bandage;
  markVisited(cat);
  notify(S, `${cat.name} was treated for ${ill.name}.`, 'vet');
  save(S);
  updateChrome();
  catEl.innerHTML = catSVG(cat, 'happy', 'v');
  burst(catEl, catEl.clientWidth / 2, 20, HEART, 'heart', 4);
  const after = ill.meds
    ? `Give ${n} the <b>${ill.meds.name}</b> once a day for ${ill.meds.doses} days. Don't skip a day, or ${n} may get sick again.`
    : ill.bandage ? `The bandage can come off in ${ill.bandage} days. ${n} will be fine.` : `${n} will feel better soon.`;
  panel.innerHTML = `
    <h3>Treatment done!</h3>
    <p class="speech">Well done, you were a great help. ${after}</p>
    ${paperHTML([cat])}
    <div class="row-end"><button class="btn primary" data-go="${S.phase === 'toHome' ? 'map' : 'home'}">${S.phase === 'toHome' ? `Take ${n} home` : `Take ${n} home`}</button></div>`;
}

function markVisited(cat) {
  cat.vetDone = true;
  cat.lastVetDay = S.day;
  cat.nextVetDay = S.day + RULES.vetInterval;
  if (S.phase === 'toVet') S.phase = 'toHome';
}

function checkupReport(cat, panel, findings) {
  const first = !cat.vetDone;
  markVisited(cat);
  cat.health = clamp(cat.health + 5, 0, 100);
  notify(S, `${cat.name}'s check-up is done. Next visit: day ${cat.nextVetDay}.`, 'vet');
  save(S);
  updateChrome();
  const catEl = $('.exam-cat');
  catEl.innerHTML = catSVG(cat, 'happy', 'v');
  const risk = cat.hidden.sickRisk;
  const canAskNotif = 'Notification' in window && Notification.permission === 'default';
  panel.innerHTML = `
    <h3>Check-up report · Day ${S.day}</h3>
    <ul class="report">
      <li><span>Scars</span><b>${cat.hidden.scars ? h(cat.hidden.scars) : 'No scars'}</b></li>
      <li><span>Likely to get sick?</span><b class="risk risk-${risk}">${{ low: 'Unlikely (low risk)', medium: 'Sometimes (medium risk)', high: 'Likely (high risk)' }[risk]}</b></li>
      <li><span>Today</span><b>Healthy</b></li>
      <li><span>Come back</span><b>Day ${cat.nextVetDay} (every ${RULES.vetInterval} days)</b></li>
    </ul>
    ${first ? `<p class="speech small">Here is a note with ${h(cat.name)}'s allergies. Keep it in mind when you buy food. If ${h(cat.name)} gets sick, come straight here.</p>` : ''}
    ${paperHTML([cat])}
    <div class="row-end">
      ${canAskNotif ? '<button class="btn ghost" id="notif-btn">Turn on reminders</button>' : ''}
      <button class="btn primary" data-go="${S.phase === 'toHome' || S.phase !== 'free' ? 'map' : 'home'}">${S.phase === 'toHome' ? `Take ${h(cat.name)} home` : S.phase === 'free' ? 'Go home' : 'Open map'}</button>
    </div>`;
  const nb = $('#notif-btn');
  if (nb) nb.onclick = async () => {
    const r = await Notification.requestPermission();
    nb.remove();
    toast(r === 'granted' ? 'Reminders are on.' : 'Reminders stay off. You will still see them in News.');
  };
}

function paperHTML(cats = S.cats.filter((c) => c.vetDone)) {
  cats = cats.filter((c) => c.vetDone);
  if (!cats.length) return '';
  const line = (c) => (c.hidden.allergies.length ? `${h(c.name)} is allergic to: <u>${listJoin(c.hidden.allergies)}</u>.` : `${h(c.name)} has no known allergies.`);
  return `<div class="paper"><b>Allergy note${cats.length > 1 ? 's' : ''}</b><br>${cats.map(line).join('<br>')}<span class="sig">Dr. Vet</span></div>`;
}

// ---------------------------------------------------------------------------
// Supermarket
// ---------------------------------------------------------------------------
const singular = (it) => it.kind === 'bed' || it.kind === 'furniture' || it.id === 'brush' || it.id === 'harness';
const ownedItem = (it) => (it.id === 'brush' && S.owned.brush) || (it.id === 'harness' && S.owned.harness)
  || (it.kind === 'furniture' && (S.home.furniture.includes(it.id) || S.bag.includes(it.id)));

function renderShop() {
  const cart = [];
  const sections = [['food', 'Cat food'], ['bed', 'Cat beds'], ['toy', 'Toys'], ['furniture', 'Cat furniture'], ['extra', 'Treats, care and extras']];
  sceneEl.innerHTML = `
    <div class="shop">
      <div class="shop-main">
        <h2 class="shop-title"><span class="shop-name">${BUILDINGS.shop}Supermarket</span></h2>
        <div class="mobile-only">${paperHTML()}</div>
        <nav class="aisles">${sections.map(([k, label]) => `<button data-aisle="${k}">${label}</button>`).join('')}</nav>
        ${sections.map(([k, label]) => `
          <section id="aisle-${k}"><h3>${label}</h3><div class="shelf-row">
            ${SHOP_ITEMS.filter((i) => i.kind === k).map(itemCard).join('')}
          </div></section>`).join('')}
      </div>
      <aside class="card cart">
        ${S.phase === 'toShop' ? '<div class="shoplist"><b>Shopping list</b><ul id="shoplist"></ul></div>' : ''}
        <div class="desktop-only">${paperHTML()}</div>
        <details class="basket" ${matchMedia('(max-width: 760px)').matches ? '' : 'open'}>
          <summary>${ICONS.bag}Basket <span id="cart-count"></span></summary>
          <ul id="cart-items" class="cart-items"></ul>
        </details>
        <div class="pay-row">
          <div class="total" id="cart-total"></div>
          <button class="btn primary" id="pay">Pay</button>
        </div>
      </aside>
    </div>`;

  const refresh = () => {
    const total = cart.reduce((s, id) => s + itemById(id).price, 0);
    $('#cart-items').innerHTML = cart.length
      ? cart.map((id, i) => `<li><span>${h(itemById(id).name)}</span><span>${euro(itemById(id).price)}</span><button class="x" data-rm="${i}" aria-label="Remove">×</button></li>`).join('')
      : '<li class="empty">Your basket is empty.</li>';
    $('#cart-total').innerHTML = `Total <b>${euro(total)}</b>`;
    $('#cart-count').textContent = cart.length ? `(${cart.length})` : '';
    const list = $('#shoplist');
    if (list) {
      const has = (k) => cart.some((id) => itemById(id).kind === k);
      list.innerHTML = [['food', 'Food for the cat'], ['bed', 'A cat bed'], ['toy', 'A toy']]
        .map(([k, l]) => `<li class="${has(k) ? 'ok' : ''}">${has(k) ? ICONS.check : '<i></i>'}${l}</li>`).join('');
    }
    sceneEl.querySelectorAll('.item-card').forEach((card) => {
      const it = itemById(card.dataset.id);
      const owned = ownedItem(it);
      const inCart = singular(it) && cart.includes(it.id);
      const btn = card.querySelector('button');
      btn.disabled = owned || inCart;
      btn.textContent = owned ? 'Owned' : inCart ? 'In basket' : 'Add';
    });
  };

  sceneEl.querySelector('.aisles').addEventListener('click', (e) => {
    const b = e.target.closest('[data-aisle]');
    if (b) $(`#aisle-${b.dataset.aisle}`).scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  sceneEl.querySelector('.shop-main').addEventListener('click', (e) => {
    const b = e.target.closest('.item-card button');
    if (!b) return;
    const card = b.closest('.item-card');
    cart.push(card.dataset.id);
    flyToBasket(card);
    refresh();
  });
  $('#cart-items').addEventListener('click', (e) => {
    const x = e.target.closest('[data-rm]');
    if (!x) return;
    cart.splice(+x.dataset.rm, 1);
    refresh();
  });
  $('#pay').onclick = async () => {
    if (!cart.length) return toast('Your basket is empty.');
    const total = cart.reduce((s, id) => s + itemById(id).price, 0);
    if (S.phase === 'toShop') {
      const missing = ['food', 'bed', 'toy'].filter((k) => !cart.some((id) => itemById(id).kind === k));
      if (missing.length) return toast(`You still need: ${listJoin(missing.map((k) => ({ food: 'food', bed: 'a cat bed', toy: 'a toy' }[k])))}.`, 'warn');
    }
    if (total > S.money) return toast(`That costs ${euro(total)} but you have ${euro(S.money)}.`, 'warn');
    S.money -= total;
    S.bag.push(...cart);
    if (S.phase === 'toShop') S.phase = 'unpack';
    save(S);
    // A little till receipt before leaving.
    const r = modal(`<div class="receipt"><b>SUPERMARKET</b><ul>${cart.map((id) => `<li><span>${h(itemById(id).name)}</span><span>${euro(itemById(id).price)}</span></li>`).join('')}</ul><div class="r-total"><span>TOTAL</span><span>${euro(total)}</span></div><p>Thank you! Meow!</p></div>
      <div class="row-end"><button class="btn primary" data-close>Go</button></div>`, { cls: 'receipt-modal', onClose: () => go('map') });
    cart.length = 0;
    updateChrome();
    toast(`Paid ${euro(total)}. Your things are in your bag: put them down at home.`, 'good');
    r.querySelector('[data-close]').focus();
  };
  refresh();
}

function flyToBasket(card) {
  const art = card.querySelector('.item-art');
  const target = $('.basket summary') || $('#pay');
  const a = art.getBoundingClientRect(), t = target.getBoundingClientRect(), app = $('#app').getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'fly-item';
  f.innerHTML = art.innerHTML;
  f.style.left = `${a.left - app.left}px`; f.style.top = `${a.top - app.top}px`;
  $('#app').appendChild(f);
  requestAnimationFrame(() => {
    f.style.transform = `translate(${t.left - a.left}px, ${t.top - a.top}px) scale(.3)`;
    f.style.opacity = '.3';
  });
  setTimeout(() => f.remove(), 650);
  target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump');
}

function itemCard(it) {
  const extra = it.kind === 'food'
    ? `<small>${it.servings} meals · contains ${listJoin(it.ingredients)}</small>`
    : it.id === 'treats' ? `<small>${it.servings} treats · contains ${listJoin(it.ingredients)}</small>`
    : it.id === 'catnip' ? `<small>${it.servings} pinches · cats go wild</small>`
    : it.id === 'collar' ? '<small>Your cat wears it</small>'
    : it.id === 'harness' ? '<small>Needed for walks</small>'
    : it.id === 'brush' ? '<small>For grooming</small>'
    : it.kind === 'furniture' ? `<small>${h(it.note)} · goes in the ${it.room}</small>`
    : it.id === 'toy-laser' ? '<small>Super fast chasing</small>' : '';
  return `<div class="item-card" data-id="${it.id}">
    <div class="item-art">${itemSVG(it)}</div>
    <div class="item-name">${h(it.name)}</div>${extra}
    <div class="item-price">${euro(it.price)}</div>
    <button class="btn small">Add</button>
  </div>`;
}

// ---------------------------------------------------------------------------
// Home: five rooms side by side. The player walks through the house and
// clicks objects to let the selected cat interact with them.
// ---------------------------------------------------------------------------
// The house is drawn in fixed design units (each room is 1000 x 450) and
// scaled to the screen, so furniture and cat poses line up at any size.
const ROOM_W = 1000;
const HOUSE_H = 450;
const ROOM_NAMES = {
  living: 'Living room', kitchen: 'Kitchen', bedroom: 'Bedroom', bathroom: 'Bathroom', garden: 'Garden',
  ...Object.fromEntries(HOUSE_ROOMS.map((r) => [r.id, r.name])),
};
// Rooms in order along the house. Built rooms go between the bathroom and the garden.
let ROOM_IDS = ['living', 'kitchen', 'bedroom', 'bathroom', 'garden'];
let ROOMS = ROOM_IDS.map((id) => ROOM_NAMES[id]);
const at = (room, x) => room * ROOM_W + x;
const roomOf = (x) => clamp(Math.floor(x / ROOM_W), 0, ROOMS.length - 1);
// Where things are inside their room (x from the room's left edge).
const SPOT_IN = {
  door: ['living', 40],
  window: ['living', 160], plant: ['living', 318], shelf: ['living', 452], toys: ['living', 520], sofa: ['living', 800], hide: ['living', 690],
  post: ['living', 392], treeTop: ['living', 160],
  cupboard: ['kitchen', 286], foodBowl: ['kitchen', 415], waterBowl: ['kitchen', 505], table: ['kitchen', 670], fridge: ['kitchen', 800], tank: ['kitchen', 150],
  ownBed: ['bedroom', 210], bed: ['bedroom', 505], box: ['bedroom', 675], wardrobe: ['bedroom', 922], tunnelL: ['bedroom', 300], tunnelR: ['bedroom', 478],
  tub: ['bathroom', 180], sink: ['bathroom', 470], paper: ['bathroom', 600], litter: ['bathroom', 715], washer: ['bathroom', 895],
  gtreeTop: ['garden', 150], birdbath: ['garden', 325], flowers: ['garden', 485], swing: ['garden', 700], sun: ['garden', 690], gate: ['garden', 895],
  climbTop: ['playroom', 140], pit: ['playroom', 440], wheel: ['playroom', 715], dangle: ['playroom', 896],
  fern: ['sunroom', 115], daybed: ['sunroom', 400], feeder: ['sunroom', 650], lemon: ['sunroom', 790],
  ladder: ['attic', 236], beam: ['attic', 480], trunk: ['attic', 425], boxes: ['attic', 715], cushions: ['attic', 915],
  shelfTop: ['library', 150], bookshelf: ['library', 300], fire: ['library', 460], armchair: ['library', 750], globe: ['library', 860],
};
const SPOT = {};
// Recompute the room order and every spot from the rooms the player has.
function layoutHouse() {
  ROOM_IDS = ['living', 'kitchen', 'bedroom', 'bathroom', ...S.home.rooms, 'garden'];
  ROOMS = ROOM_IDS.map((id) => ROOM_NAMES[id]);
  for (const [k, [room, x]] of Object.entries(SPOT_IN)) {
    const i = ROOM_IDS.indexOf(room);
    SPOT[k] = i < 0 ? -9999 : at(i, x);
  }
}
const FURN_KEY = { 'furn-post': 'post', 'furn-tree': 'tree', 'furn-tank': 'tank', 'furn-tunnel': 'tunnel', 'furn-swing': 'swing' };
const hasFurn = (key) => S.home.furniture.some((id) => FURN_KEY[id] === key);
let actors = [];
let houseScale = 1;
let viewRoom = 0;
let arriving = null; // a newly adopted cat that walks in through the door

// Clickable objects. An option either runs a care action (act) or lets the cat interact (spec).
const interact = (verb, spec) => ({ label: `Let {n} ${verb}`, spec });
const care = (label, act) => ({ label, act });
const OBJECTS = {
  window:    { name: 'Window', options: () => [interact('watch the birds', { spot: 'window', line: '*chatters at the birds*', mood: 'calm', ms: 5000 })] },
  plant:     { name: 'Plant', options: () => [interact('sniff the plant', { spot: 'plant', line: '*nibbles a leaf*', mood: 'calm' })] },
  shelf:     { name: 'Shelf', options: () => (S.home.vaseBroken ? [care('Tidy up the broken vase', 'tidy')] : [interact('jump onto the shelf', { spot: 'shelf', pose: 'on-shelf', trait: 'explore', line: 'mrrp!', knock: true })]) },
  shards:    { name: 'Broken vase', options: () => [care('Tidy up the pieces', 'tidy')] },
  toys:      { name: 'Toys', options: () => [care('Play together', 'play'), interact('play with the toy alone', { spot: 'toys', pose: 'pounce', trait: 'play', line: 'pounce!', toy: true })] },
  sofa:      { name: 'Sofa', options: () => [interact('climb onto the sofa', { spot: 'sofa', pose: 'on-sofa', trait: 'explore', line: 'mrrp?', mood: 'purr' }), interact('scratch the sofa', { spot: 'hide', pose: 'scratching', trait: 'play', line: '*scratch scratch*', sofa: true })] },
  cupboard:  { name: 'Cupboard', options: () => [care('Look in the cupboard', 'pantry'), interact('explore the cupboard', { spot: 'cupboard', pose: 'in-cupboard', trait: 'hide', line: '*sniffs the food*', mood: 'calm' })] },
  foodBowl:  { name: 'Food bowl', options: () => [care('Fill the food bowl', 'feed')] },
  waterBowl: { name: 'Water bowl', options: () => [care('Fill the water bowl', 'water')] },
  table:     { name: 'Kitchen table', options: () => [interact('jump onto the table', { spot: 'table', pose: 'on-table', trait: 'explore', line: '!' })] },
  fridge:    { name: 'Fridge', options: () => [interact('sniff the fridge', { spot: 'fridge', line: '*hopeful meow*', mood: 'calm' })] },
  ownBed:    { name: 'Your bed', options: () => [interact('nap on your bed', { spot: 'ownBed', pose: 'on-bigbed', mood: 'sleep', ms: 8000 }), care('Go to sleep · next day', 'sleep')] },
  bed:       { name: 'Cat bed', options: () => [interact('nap in the cat bed', { spot: 'bed', pose: 'in-bed', mood: 'sleep', ms: 8000 })] },
  box:       { name: 'Cardboard box', options: () => [interact('hide in the box', { spot: 'box', pose: 'in-box', trait: 'hide', line: '*peeks out*', mood: 'calm', trust: 3 })] },
  wardrobe:  { name: 'Wardrobe', options: () => [interact('explore the wardrobe', { spot: 'wardrobe', pose: 'in-wardrobe', trait: 'explore', line: '*rustle rustle*', mood: 'calm' })] },
  post:      { name: 'Scratching post', options: () => [interact('scratch the post', { spot: 'post', pose: 'scratching', line: '*scratch scratch*', mood: 'happy' })] },
  tree:      { name: 'Cat tree', options: () => [interact('climb the cat tree', { spot: 'treeTop', pose: 'on-tree', trait: 'explore', line: 'king of the house!', mood: 'happy', ms: 7000 })] },
  tank:      { name: 'Fish tank', options: () => [interact('watch the fish', { spot: 'tank', line: '*chatters at the fish*', mood: 'calm', ms: 6000, tank: true })] },
  tunnel:    { name: 'Crinkle tunnel', options: () => [interact('zoom through the tunnel', { tunnel: true, trait: 'play' })] },
  mess:      { name: 'Mess', options: () => [care('Clean it up', 'clean')] },
  tub:       { name: 'Bathtub', options: () => [interact('hop into the bathtub', { spot: 'tub', pose: 'in-tub', trait: 'explore', line: '*echo* meow!', mood: 'calm' })] },
  sink:      { name: 'Sink', options: () => [interact('curl up in the sink', { spot: 'sink', pose: 'in-sink', mood: 'sleep', ms: 7000 }), interact('drink from the dripping tap', { spot: 'sink', pose: 'in-sink', line: 'lap lap', mood: 'happy', drip: true })] },
  paper:     { name: 'Toilet paper', options: () => (S.home.paperRoll ? [care('Roll the paper back up', 'tidyPaper')] : [interact('play with the toilet paper', { spot: 'paper', pose: 'paw-up', trait: 'play', line: '*bat bat bat*', mood: 'happy', paper: true })]) },
  trail:     { name: 'Unrolled paper', options: () => [care('Roll the paper back up', 'tidyPaper')] },
  litter:    { name: 'Litter box', options: () => [care(S.home.litter ? 'Clean the litter box' : 'The litter box is clean', 'litter'), interact('use the litter box', { spot: 'litter', pose: 'in-litter', line: '*dig dig*', mood: 'calm', litter: true })] },
  washer:    { name: 'Washing machine', options: () => [interact('watch the washing machine', { spot: 'washer', line: '*stares at the spinning*', mood: 'calm', ms: 6000, washer: true })] },
  gtree:     { name: 'Garden tree', options: () => [interact('climb the tree', { spot: 'gtreeTop', pose: 'on-gtree', trait: 'explore', line: '*chatters at the birds*', mood: 'happy', ms: 7000, birds: true })] },
  birdbath:  { name: 'Bird bath', options: () => [interact('drink from the bird bath', { spot: 'birdbath', pose: 'on-birdbath', line: 'lap lap', mood: 'happy' })] },
  flowers:   { name: 'Flower bed', options: () => [interact('sniff the flowers', { spot: 'flowers', line: '*achoo!* just pollen', mood: 'happy' }), interact('dig in the flower bed', { spot: 'flowers', pose: 'digging', trait: 'play', line: '*dig dig dig*', mood: 'happy' })] },
  sun:       { name: 'Sunny patio', options: () => [interact('sunbathe on the warm stones', { spot: 'sun', pose: 'sunbathe', mood: 'sleep', ms: 8000, line: '*so warm…*' })] },
  swing:     { name: 'Hammock', options: () => [interact('nap in the hammock', { spot: 'swing', pose: 'in-hammock', mood: 'sleep', ms: 8000 })] },
  climb:     { name: 'Climbing wall', options: () => [interact('climb the climbing wall', { spot: 'climbTop', pose: 'on-climb', trait: 'explore', line: 'top of the world!', mood: 'happy', ms: 7000 })] },
  pit:       { name: 'Ball pit', options: () => [interact('dive into the ball pit', { spot: 'pit', pose: 'in-pit', trait: 'play', line: '*splash!*', mood: 'happy', ms: 6000, anim: ['.o-pit', 'splash', 1400] })] },
  wheel:     { name: 'Cat wheel', options: () => [interact('run in the cat wheel', { spot: 'wheel', pose: 'in-wheel', trait: 'play', line: 'zoom zoom!', mood: 'happy', ms: 5000, anim: ['.o-wheel', 'spin', 4500] })] },
  dangle:    { name: 'Dangling mouse', options: () => [interact('bat at the dangling mouse', { spot: 'dangle', pose: 'paw-up', trait: 'play', line: '*bat bat*', mood: 'happy', anim: ['.o-dangle', 'swing', 2600] })] },
  fern:      { name: 'Big fern', options: () => [interact('hide behind the fern', { spot: 'fern', pose: 'behind', trait: 'hide', line: '*peeks out*', mood: 'calm', trust: 2 })] },
  daybed:    { name: 'Daybed', options: () => [interact('nap in the sun on the daybed', { spot: 'daybed', pose: 'on-daybed', mood: 'sleep', ms: 8000, line: '*so warm…*' })] },
  feeder:    { name: 'Bird feeder', options: () => [interact('watch the birds at the feeder', { spot: 'feeder', line: '*chatters at the birds*', mood: 'calm', ms: 5000, anim: ['.o-feeder', 'flutter', 2500] })] },
  lemon:     { name: 'Lemon tree', options: () => [interact('bat at a lemon', { spot: 'lemon', pose: 'paw-up', trait: 'play', line: '*sniff*… sour!', mood: 'happy', anim: ['.o-lemon', 'drop', 3200] })] },
  beam:      { name: 'Wooden beam', options: () => [interact('climb up onto the beam', { spot: 'beam', pose: 'on-beam', trait: 'explore', line: 'nobody can reach me up here!', mood: 'happy', ms: 7000 })] },
  ladder:    { name: 'Rope ladder', options: () => [interact('climb the rope ladder to the beam', { spot: 'beam', pose: 'on-beam', trait: 'explore', line: 'nobody can reach me up here!', mood: 'happy', ms: 7000 })] },
  trunk:     { name: 'Old trunk', options: () => [interact('explore the old trunk', { spot: 'trunk', pose: 'in-trunk', trait: 'explore', line: '*sniffs old treasures*', mood: 'calm', ms: 5500, anim: ['.o-trunk', 'open', 5500] })] },
  boxes:     { name: 'Boxes', options: () => [interact('hide among the boxes', { spot: 'boxes', pose: 'behind', trait: 'hide', line: '*rustle rustle*', mood: 'calm', trust: 2 })] },
  cushions:  { name: 'Cushions', options: () => [interact('curl up on the cushions', { spot: 'cushions', pose: 'on-cushions', mood: 'sleep', ms: 8000 })] },
  bookshelf: { name: 'Bookshelf', options: () => [interact('climb the bookshelf', { spot: 'shelfTop', pose: 'on-bookshelf', trait: 'explore', line: 'mrrp!', mood: 'happy', ms: 7000 }), interact('knock a book off', { spot: 'bookshelf', pose: 'paw-up', trait: 'explore', line: '*pat pat… thud!*', mood: 'happy', anim: ['.o-bookshelf', 'drop', 3200] })] },
  fire:      { name: 'Fireplace', options: () => [interact('warm up by the fire', { spot: 'fire', pose: 'sunbathe', mood: 'sleep', ms: 8000, line: '*toasty…*' })] },
  armchair:  { name: 'Armchair', options: () => [interact('curl up in the armchair', { spot: 'armchair', pose: 'in-armchair', mood: 'sleep', ms: 8000 })] },
  globe:     { name: 'Globe', options: () => [interact('spin the globe', { spot: 'globe', pose: 'paw-up', trait: 'play', line: '*spin!*', mood: 'happy', anim: ['.o-globe', 'spin', 3000] })] },
  gate:      { name: 'Garden gate', options: () => [interact('look through the gate', { spot: 'gate', line: '*stares at the world outside*', mood: 'calm', trait: 'explore' })] },
};
// Objects the cats visit on their own, per room.
const autoExplore = (room) => ({
  living: ['sofa', 'window', 'plant', ...(hasFurn('post') ? ['post'] : []), ...(hasFurn('tree') ? ['tree', 'tree'] : [])],
  kitchen: ['table', 'fridge', 'cupboard', ...(hasFurn('tank') ? ['tank', 'tank'] : [])],
  bedroom: ['ownBed', 'wardrobe', 'box', ...(hasFurn('tunnel') ? ['tunnel'] : [])],
  bathroom: ['tub', 'sink', 'washer', 'litter'],
  garden: ['gtree', 'flowers', 'birdbath', 'sun', 'gate', ...(hasFurn('swing') ? ['swing', 'swing'] : [])],
  playroom: ['climb', 'pit', 'wheel', 'dangle'],
  sunroom: ['daybed', 'daybed', 'feeder', 'fern', 'lemon'],
  attic: ['beam', 'trunk', 'boxes', 'cushions'],
  library: ['bookshelf', 'fire', 'fire', 'armchair', 'globe'],
}[ROOM_IDS[room]] || []);

const obj = (key, cls, html) => `<div class="obj ${cls}" data-obj="${key}" role="button" tabindex="0" aria-label="${OBJECTS[key].name}">${html}</div>`;

// The inside of each room, in room coordinates (1000 x 450).
const ROOM_HTML = {
  living: () => `
      <div class="rm-wall"></div><div class="rm-floor"></div><div class="rug rug-living"></div>
      <div class="deco d-clock">${WALL_CLOCK}</div>
      <div class="deco d-art1">${frameSVG(['#9fd0e8', '#cfe8f3', '#eef7fb'], '#3f7fb0')}</div>
      <div class="deco d-art2">${frameSVG(['#c9b3e6', '#e6d8f3', '#f6effb'], '#6a8f5c')}</div>
      <div class="deco d-lamp">${FLOOR_LAMP}</div>
      ${obj('window', 'o-window', WINDOW)}
      ${obj('shelf', 'o-shelf', `${SHELF}<div class="r-vase">${VASE}</div>`)}
      ${obj('tree', 'o-tree', FURNITURE['furn-tree']())}
      ${obj('plant', 'o-plant', PLANT)}
      ${obj('post', 'o-post', FURNITURE['furn-post']())}
      <div class="obj o-toys" data-obj="toys" id="toys" role="button" tabindex="0" aria-label="Toys"></div>
      ${obj('shards', 'o-shards', SHARDS)}
      ${obj('sofa', 'o-sofa', SOFA)}`,
  kitchen: () => `
      <div class="rm-wall"></div><div class="rm-band"></div><div class="rm-floor"></div>
      <div class="deco d-kwindow">${windowSVG('#7cc4be', '#4f9a96')}</div>
      <div class="deco d-kclock">${WALL_CLOCK}</div>
      <div class="deco d-pendant">${PENDANT}</div>
      <div class="o-upper">${UPPER_CABINETS}</div>
      ${obj('cupboard', 'o-counter', COUNTER)}
      ${obj('tank', 'o-tank', FURNITURE['furn-tank']('0 10 120 94'))}
      <div class="obj o-bowl o-food" data-obj="foodBowl" id="bowl-food" role="button" tabindex="0" aria-label="Food bowl"></div>
      <div class="obj o-bowl o-water" data-obj="waterBowl" id="bowl-water" role="button" tabindex="0" aria-label="Water bowl"></div>
      ${obj('table', 'o-table', TABLE)}
      ${obj('fridge', 'o-fridge', FRIDGE)}`,
  bedroom: () => `
      <div class="rm-wall"></div><div class="rm-band"></div><div class="rm-floor"></div><div class="rug"></div>
      <div class="deco d-bwindow">${windowSVG('#b79ad9', '#8f6fbd')}</div>
      <div class="deco d-lights">${STRING_LIGHTS}</div>
      <div class="o-frame">${FRAME}</div>
      ${obj('ownBed', 'o-bigbed', BIGBED)}
      <div class="obj o-catbed" data-obj="bed" id="bed" role="button" tabindex="0" aria-label="Cat bed"></div>
      ${obj('box', 'o-box', BOX)}
      ${obj('wardrobe', 'o-wardrobe', WARDROBE)}
      ${obj('tunnel', 'o-tunnel', FURNITURE['furn-tunnel']())}`,
  bathroom: () => `
      <div class="rm-wall"></div><div class="rm-floor"></div><div class="bath-mat"></div>
      <div class="deco d-towels">${TOWELS}</div>
      <div class="deco d-mirror">${MIRROR}</div>
      <div class="deco d-bwin">${windowSVG('#9fd0e8', '#6aa6c8')}</div>
      ${obj('tub', 'o-tub', BATHTUB)}
      ${obj('sink', 'o-sink', SINK)}
      ${obj('paper', 'o-paper', PAPER)}
      <div class="obj o-trail" data-obj="trail" role="button" tabindex="0" aria-label="Unrolled paper">${PAPER_TRAIL}</div>
      <div class="obj o-litter" data-obj="litter" id="litter" role="button" tabindex="0" aria-label="Litter box"></div>
      ${obj('washer', 'o-washer', WASHER)}`,
  garden: () => `
      <div class="rm-wall"><div class="g-sun"></div><div class="clouds"><i></i><i></i></div><div class="g-hedge"></div></div>
      <div class="rm-floor"></div>
      <div class="deco d-fence">${FENCE}</div>
      ${obj('gtree', 'o-gtree', GARDEN_TREE)}
      ${obj('birdbath', 'o-birdbath', BIRDBATH)}
      ${obj('sun', 'o-patio', PATIO)}
      ${obj('flowers', 'o-flowers', FLOWER_BED)}
      ${obj('swing', 'o-swing', FURNITURE['furn-swing']())}
      ${obj('gate', 'o-gate', GATE)}`,
  playroom: () => `
      <div class="rm-wall"></div><div class="rm-floor"></div>
      <div class="deco d-bunting">${BUNTING}</div>
      ${obj('climb', 'o-climb', CLIMB_WALL)}
      ${obj('pit', 'o-pit', BALL_PIT)}
      ${obj('wheel', 'o-wheel', CAT_WHEEL)}
      ${obj('dangle', 'o-dangle', DANGLE_TOY)}`,
  sunroom: () => `
      <div class="rm-wall"><div class="sun-glass"></div></div><div class="rm-floor"></div><div class="sunbeams"></div>
      ${obj('feeder', 'o-feeder', FEEDER)}
      ${obj('fern', 'o-fern', FERN)}
      ${obj('daybed', 'o-daybed', DAYBED)}
      ${obj('lemon', 'o-lemon', LEMON_TREE)}`,
  attic: () => `
      <div class="rm-wall"></div><div class="rm-floor"></div><div class="attic-roof"></div>
      <div class="deco d-roundwin">${ROUND_WINDOW}</div>
      ${obj('beam', 'o-beam', BEAM)}
      ${obj('ladder', 'o-ladder', LADDER)}
      ${obj('trunk', 'o-trunk', TRUNK)}
      ${obj('boxes', 'o-boxes', ATTIC_BOXES)}
      ${obj('cushions', 'o-cushions', CUSHIONS)}`,
  library: () => `
      <div class="rm-wall"></div><div class="rm-band"></div><div class="rm-floor"></div><div class="rug rug-library"></div>
      ${obj('bookshelf', 'o-bookshelf', BOOKSHELF)}
      ${obj('fire', 'o-fireplace', FIREPLACE)}
      ${obj('armchair', 'o-armchair', ARMCHAIR)}
      ${obj('globe', 'o-globe', GLOBE)}`,
};
const roomHTML = (id, i) => `<section class="rm rm-${id}" data-room-id="${id}" style="left:${i * ROOM_W}px">${ROOM_HTML[id]()}</section>`;

function renderHome() {
  layoutHouse();
  const first = firstCat();
  if (S.phase === 'toHome') {
    S.phase = 'toShop';
    save(S);
    later(600, () => toast(`${h(first.name)} is home! Leave ${h(first.name)} here and go shopping.`, 'good'));
  }
  const cat = cur();
  sceneEl.innerHTML = `
    <div class="house-nav">
      <button class="walk-btn" data-walk="-1" aria-label="Walk left">${ICONS.back}</button>
      <div class="room-tabs">${ROOMS.map((r, i) => `<button data-room="${i}">${r}<span class="paw">${ICONS.paw}</span></button>`).join('')}</div>
      <button class="walk-btn" data-walk="1" aria-label="Walk right">${ICONS.fwd}</button>
      <button class="btn small find-btn" data-find>Find ${h(cat.name)}</button>
    </div>
    <div class="house-wrap" id="house-wrap">
      <div class="house" id="house">
        <div class="house-sizer" id="house-sizer">
          <div class="track" id="track" style="width:${ROOMS.length * ROOM_W}px">
            ${ROOM_IDS.map((id, i) => roomHTML(id, i)).join('')}
            <div id="messes"></div>
            <div class="house-fx" id="house-fx"></div>
          </div>
        </div>
      </div>
      <div class="obj-menu" id="obj-menu" hidden></div>
    </div>
    <p class="house-hint">Walk through the house and tap things to let ${S.cats.length > 1 ? 'the selected cat' : h(cat.name)} use them. Tap a cat for quick actions.</p>
    <div class="card home-panel" id="home-panel"></div>`;

  drawFurniture();
  actors = [];
  home().forEach((c, i) => {
    const isNew = arriving === c.id;
    const x = isNew ? SPOT.door : SPOT.toys - 120 + i * 170;
    const a = new Actor(c, x);
    actors.push(a);
    if (isNew) later(500, () => { a.investigate(at(0, 420)); a.say('mrrp?'); later(2200, () => a.say('*sniff sniff*')); });
  });
  arriving = null;
  renderHomePanel();
  setupHouse();
  if (S.home.building) later(450, () => startConstruction());
  if (S.birthdays?.length) later(900, celebrateBirthdays);
  every(3000, () => actors.forEach((a, i) => later(i * 700, () => a.brain())));
  later(400, () => actors.forEach((a) => a.brain()));
  onCleanup(() => { actors = []; });
}

const actorOf = (id) => actors.find((a) => a.id === id);
const curActor = () => actorOf(S.sel) || actors[0];

function setupHouse() {
  const house = $('#house');
  const wrap = $('#house-wrap');
  const fit = () => {
    const hgt = clamp(window.innerHeight * 0.5, 250, 470);
    houseScale = hgt / HOUSE_H;
    const track = $('#track');
    if (!track) return;
    track.style.transform = `scale(${houseScale})`;
    track.style.setProperty('--hs', houseScale);
    $('#house-sizer').style.width = `${ROOMS.length * ROOM_W * houseScale}px`;
    $('#house-sizer').style.height = `${hgt}px`;
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(wrap);
  onCleanup(() => ro.disconnect());
  centerOn(at(viewRoom, ROOM_W / 2), false);

  house.addEventListener('scroll', () => {
    const r = roomOf((house.scrollLeft + house.clientWidth / 2) / houseScale);
    if (r !== viewRoom) { viewRoom = r; updateRoomTabs(); }
    // Close the object menu only once the player has really walked away from it.
    const menu = $('#obj-menu');
    if (menu && !menu.hidden && Math.abs(house.scrollLeft - (+menu.dataset.scroll || 0)) > 40) closeObjectMenu();
  }, { passive: true });

  $('.house-nav').addEventListener('click', (e) => {
    const w = e.target.closest('[data-walk]');
    if (w) return centerOn(at(clamp(viewRoom + +w.dataset.walk, 0, ROOMS.length - 1), ROOM_W / 2));
    const r = e.target.closest('[data-room]');
    if (r) return centerOn(at(+r.dataset.room, ROOM_W / 2));
    if (e.target.closest('[data-find]') && curActor()) centerOn(curActor().x);
  });

  wrap.addEventListener('click', (e) => {
    if (e.target.closest('#obj-menu')) return;
    const a = e.target.closest('.actor');
    if (a) return openCatMenu(+a.dataset.cat, a);
    const o = e.target.closest('.obj');
    if (o) openObjectMenu(o.dataset.obj, o);
    else closeObjectMenu();
  });
  wrap.addEventListener('keydown', (e) => {
    const o = e.target.closest('.obj');
    if (o && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openObjectMenu(o.dataset.obj, o); }
  });
  updateRoomTabs();
}

function centerOn(x, smooth = true) {
  const house = $('#house');
  if (!house) return;
  house.scrollTo({ left: x * houseScale - house.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' });
}

function showRoomOf(x) {
  const house = $('#house');
  if (!house) return;
  const left = house.scrollLeft / houseScale;
  const right = left + house.clientWidth / houseScale;
  if (x < left + 80 || x > right - 80) centerOn(x);
}

function updateRoomTabs() {
  const a = curActor();
  const catRoom = a ? roomOf(a.x) : -1;
  sceneEl.querySelectorAll('[data-room]').forEach((b) => {
    b.classList.toggle('on', +b.dataset.room === viewRoom);
    b.classList.toggle('has-cat', +b.dataset.room === catRoom);
  });
}

function drawFurniture() {
  if (!$('#track')) return;
  $('#bowl-food').innerHTML = bowlSVG('food', S.home.foodBowl);
  $('#bowl-water').innerHTML = bowlSVG('water', S.home.waterBowl);
  const bed = $('#bed');
  bed.innerHTML = S.home.bed ? itemSVG(itemById(S.home.bed)) : '';
  bed.hidden = !S.home.bed;
  const toys = $('#toys');
  toys.innerHTML = S.home.toys.filter((id) => id !== 'toy-laser').slice(-3).map((id) => `<div class="toy">${itemSVG(itemById(id))}</div>`).join('');
  toys.hidden = !toys.innerHTML;
  $('.r-vase').classList.toggle('gone', S.home.vaseBroken);
  $('.o-shards').classList.toggle('gone', !S.home.vaseBroken);
  for (const key of ['post', 'tree', 'tank', 'tunnel', 'swing']) $(`.o-${key}`).hidden = !hasFurn(key);
  $('#litter').innerHTML = litterSVG(S.home.litter);
  $('.o-trail').hidden = !S.home.paperRoll;
  $('.o-paper').classList.toggle('empty', S.home.paperRoll);
  $('#messes').innerHTML = S.home.messes.map((m, i) => `<div class="obj o-mess" data-obj="mess" data-i="${i}" style="left:${m.x - 45}px" role="button" tabindex="0" aria-label="Mess">${PUDDLE}</div>`).join('');
}

// ---- object and cat menus -------------------------------------------------
function placeMenu(menu, el) {
  const wrap = $('#house-wrap');
  menu.hidden = false;
  menu.dataset.scroll = $('#house').scrollLeft;
  const r = el.getBoundingClientRect();
  const wr = wrap.getBoundingClientRect();
  const mw = menu.offsetWidth;
  const mh = menu.offsetHeight;
  const left = clamp(r.left - wr.left + r.width / 2 - mw / 2, 8, wr.width - mw - 8);
  let top = r.top - wr.top - mh - 8;
  if (top < 8) top = clamp(r.top - wr.top + r.height / 2 - mh / 2, 8, wr.height - mh - 8);
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

function openObjectMenu(key, el) {
  const def = OBJECTS[key];
  if (!def || !curActor()) return;
  const opts = def.options();
  const menu = $('#obj-menu');
  const n = h(cur().name);
  menu.innerHTML = `<b>${def.name}</b>${opts.map((o, i) => `<button class="btn small ${o.act ? '' : 'let'}" data-opt="${i}">${o.label.replace('{n}', n)}</button>`).join('')}`;
  placeMenu(menu, el);
  menu.onclick = (e) => {
    const b = e.target.closest('[data-opt]');
    if (!b) return;
    closeObjectMenu();
    const o = opts[+b.dataset.opt];
    if (o.act === 'clean') cleanMess(+el.dataset.i);
    else if (o.act) runAction(o.act);
    else letCatInteract(key, o.spec);
  };
}

function openCatMenu(id, el) {
  const cat = catById(id);
  if (!cat) return;
  if (S.sel !== id) { select(id); afterAction(); }
  const actor = actorOf(id);
  if (actor?.escaping) return actor.caughtAtGate();
  if (actor?.mood === 'sleep') {
    // Waking a sleeping cat is annoying.
    actor.pose(); actor.setMood('calm'); actor.say('*yawn*… what?');
    if (annoy(cat, 30)) return;
    loseTrust(cat, cat.personality === 'lazy' ? 2 : 1, `You woke ${h(cat.name)} up.`);
  } else if (annoy(cat, 12)) return;
  const menu = $('#obj-menu');
  const opts = [['pet', 'Pet'], ['play', 'Play'], ...(cat.tricks.length ? [['show', 'Show a trick']] : []), ['teach', 'Teach a trick'],
    ...(S.pantry.treats ? [['treat', 'Give a treat']] : []), ...(cat.meds && !cat.daily.medsGiven ? [['meds', 'Give medicine']] : []), ...(cat.sick ? [['vet', 'Take to the vet']] : [])];
  const lvl = annoyLevel(cat);
  const status = cat.sick ? `<span class="sick-tag">sick: ${ILLNESSES[cat.sick].hint}</span>`
    : lvl >= 40 ? `<span class="sick-tag">Getting annoyed: give ${h(cat.name)} some space</span>` : `${PERSONALITIES[cat.personality].label} · ${shortAge(cat)}`;
  menu.innerHTML = `<b>${h(cat.name)}</b><small class="muted">${status}</small>${opts.map(([k, l]) => `<button class="btn small" data-a="${k}">${l}</button>`).join('')}`;
  placeMenu(menu, el.querySelector('.actor-cat') || el);
  menu.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    closeObjectMenu();
    runAction(b.dataset.a);
  };
}

function closeObjectMenu() {
  const menu = $('#obj-menu');
  if (menu) menu.hidden = true;
}

// Willingness to do something, from personality and trust.
function wantChance(cat, trait) {
  if (!trait) return 0.92;
  if (trait === 'hide') return clamp(Math.max(willing(cat, 'explore'), PERSONALITIES[cat.personality].hide + 0.35), 0, 0.97);
  return Math.max(0.3, willing(cat, trait));
}

function letCatInteract(key, spec) {
  const cat = cur();
  const a = curActor();
  const n = h(cat.name);
  if (cat.away) return toast(`${n} isn't home: ${n} ran off to the lake.`, 'warn');
  if (!a) return;
  if (annoy(cat, 5)) return;
  if (cat.sick && spec.mood !== 'sleep') { a.symptom(); return toast(`${n} is too sick for that. Take ${n} to the vet.`, 'warn'); }
  if (!chance(wantChance(cat, spec.trait))) {
    cat.trust = clamp(cat.trust + 1, 0, 100);
    a.pose(); a.busy(4500);
    if (cat.personality === 'shy') a.hide();
    else if (cat.personality === 'aggressive') { a.setMood('hiss'); a.say('Hsss!'); }
    else { a.setMood('calm'); a.say('…'); }
    toast(`${n} doesn't feel like it right now.`);
    afterAction();
    return;
  }
  if (spec.knock && !S.home.vaseBroken && chance(PERSONALITIES[cat.personality].knock + 0.15)) {
    a.knockVase();
    rewardExplore(cat, key, spec);
    return;
  }
  if (spec.tunnel) { a.zoomTunnel(); rewardExplore(cat, key, spec); return; }
  if (spec.paper) { a.go(SPOT.paper, 3000, () => a.unrollPaper()); rewardExplore(cat, key, spec); return; }
  if (spec.litter) { a.useLitter(); return; }
  if (spec.sofa && hasFurn('post')) toast(`${n} scratches the sofa… there's a scratching post right next to it!`);
  const x = SPOT[spec.spot];
  a.pose(); a.setMood('calm');
  a.busy(a.travelMs(x) + (spec.ms || 4500));
  a.moveTo(x, () => {
    a.pose(spec.pose || '');
    a.setMood(spec.mood || 'happy');
    if (spec.line) a.say(spec.line, 2200);
    if (spec.toy) bounceToy();
    if (spec.tank) $('.o-tank')?.classList.add('watched');
    if (spec.washer) { const w = $('.o-washer'); w?.classList.add('spinning'); later(5000, () => w?.classList.remove('spinning')); }
    if (spec.drip) a.fx('<b></b>', 'splash', 3, 0.4);
    if (spec.birds) { const t = $('.o-gtree'); t?.classList.add('flutter'); later(2500, () => t?.classList.remove('flutter')); }
    if (spec.anim) { const [sel, cls, ms] = spec.anim; const el = $(sel); if (el) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); later(ms, () => el.classList.remove(cls)); } }
    rewardExplore(cat, key, spec);
  });
}

function rewardExplore(cat, key, spec) {
  const firstToday = !cat.daily.explored.includes(key);
  if (firstToday) cat.daily.explored.push(key);
  cat.happiness = clamp(cat.happiness + (firstToday ? 4 : 1), 0, 100);
  cat.trust = clamp(cat.trust + (spec.trust || 1), 0, 100);
  // The weekly mission counts different things explored.
  S.week.explored = S.week.explored || [];
  if (!S.week.explored.includes(key)) {
    S.week.explored.push(key);
    track(S, 'explores');
  }
  afterAction();
}

// ---- the panel under the house ----------------------------------------------
function renderHomePanel() {
  const panel = $('#home-panel');
  if (!panel) return;
  const cat = cur();
  const n = h(cat.name);
  let html = '';

  if (S.bag.length) {
    html += `<div class="unpack"><div class="unpack-head"><h3>Put down your stuff</h3>${S.bag.length > 1 ? '<button class="btn small primary" data-unpack-all>Put everything down</button>' : ''}</div><ul>${S.bag.map((id, i) =>
      `<li>${itemSVG(itemById(id))}<span>${h(itemById(id).name)}</span><button class="btn small" data-unpack="${i}">Put down</button></li>`).join('')}</ul></div>`;
  }

  if (S.phase === 'toShop') {
    html += `<p>${n} is sniffing around the new home. Your cat needs <b>food</b>, a <b>bed</b> and a <b>toy</b>: go to the supermarket.</p>
      <div class="row-end"><button class="btn primary" data-act="map">Open map</button></div>`;
  } else if (S.phase === 'free') {
    const bar = (label, v, cls) => `<div class="stat"><span>${label}</span><div class="bar"><i class="${cls}" style="width:${v}%"></i></div><b>${Math.round(v)}</b></div>`;
    const foodLeft = Object.values(S.pantry.foods).reduce((a, b) => a + b, 0);
    const tabs = S.cats.length > 1 ? `<div class="cat-tabs">${S.cats.map((c) => `<button class="cat-tab ${c.id === cat.id ? 'on' : ''}" data-sel="${c.id}">
        <span class="ct-face">${catSVG(c, c.sick ? 'sick' : 'calm', 'tab')}</span><span>${h(c.name)}</span>
        ${c.away ? '<i class="dot blue" title="Ran away"></i>' : c.sick ? '<i class="dot red" title="Sick"></i>' : needsCare(c) ? '<i class="dot" title="Needs care now"></i>' : ''}</button>`).join('')}</div>` : '';
    const alerts = [];
    if (S.home.building) {
      const r = HOUSE_ROOMS.find((x) => x.id === S.home.building);
      alerts.push(`<div class="alert build-alert"><span><b>Building the ${h(r.name.toLowerCase())}.</b> Tap the nails in the new room to help the builder hammer them in. <span class="bar wide"><i id="build-bar" style="width:${Math.round((buildNails.done / NAILS) * 100)}%"></i></span></span><button class="btn small primary" data-build-go>Show me</button></div>`);
    }
    if (cat.away) {
      alerts.push(`<div class="alert"><span><b>${n} ran away!</b> A neighbour saw ${n} down by the lake. Go and bring ${n} home before dark.</span><button class="btn small primary" data-act="lake">Go to the lake</button></div>`);
    }
    if (cat.sick) {
      const ill = ILLNESSES[cat.sick];
      alerts.push(`<div class="alert"><span><b>${n} is ${cat.sickDays >= 2 ? 'very ' : ''}sick.</b> ${n} ${ill.hint}${cat.sickDays >= 2 ? " and can't get up" : ''}. It gets worse every day.</span><button class="btn small primary" data-act="vet">Take ${n} to the vet</button></div>`);
    }
    if (cat.meds) alerts.push(`<div class="alert soft"><span>${cat.daily.medsGiven ? `${n} had today's ${h(cat.meds.name)}.` : `${n} needs today's <b>${h(cat.meds.name)}</b>`} (${cat.meds.left} dose${cat.meds.left === 1 ? '' : 's'} left).</span>${cat.daily.medsGiven ? '' : '<button class="btn small primary" data-act="meds">Give medicine</button>'}</div>`);
    if (!cat.vetDone && !cat.sick) alerts.push(`<div class="alert soft"><span>${n} needs a first check-up at the vet.</span><button class="btn small" data-act="vet">Go to the vet</button></div>`);
    else if (!cat.sick && cat.nextVetDay && cat.nextVetDay <= S.day && cat.lastVetDay !== S.day) alerts.push(`<div class="alert soft"><span>${n}'s check-up is due.</span><button class="btn small" data-act="vet">Go to the vet</button></div>`);
    if (S.home.messes.length) alerts.push(`<div class="alert soft"><span>There is a mess on the floor.</span><button class="btn small" data-act="clean">Clean up</button></div>`);
    if (S.home.litter >= RULES.litterUses) alerts.push(`<div class="alert soft"><span>The litter box is dirty. Cats won't use a dirty box.</span><button class="btn small" data-act="litter">Clean it</button></div>`);
    if (S.home.paperRoll) alerts.push(`<div class="alert soft"><span>Toilet paper all over the bathroom!</span><button class="btn small" data-act="tidyPaper">Roll it up</button></div>`);
    html += `
      ${tabs}
      <div class="home-grid">
        <div class="stats">
          ${bar('Health', cat.health, 'health')}
          ${bar('Happiness', cat.happiness, 'happy')}
          ${bar('Trust', cat.trust, 'trust')}
          <p class="small muted">${PERSONALITIES[cat.personality].label} · ${foodLeft} meal${foodLeft === 1 ? '' : 's'} left · ${S.pantry.treats} treat${S.pantry.treats === 1 ? '' : 's'}${cat.tricks.length ? ` · knows ${cat.tricks.length} trick${cat.tricks.length === 1 ? '' : 's'}` : ''}</p>
        </div>
        <div class="actions">
          ${alerts.join('')}
          ${mealLine(cat)}
          ${actBtn('play', 'Play')}${actBtn('feed', 'Feed', due(S, cat, 'food'))}${actBtn('water', 'Water', due(S, cat, 'water'))}
          ${actBtn('pet', 'Pet')}${actBtn('teach', 'Teach a trick')}
          ${cat.tricks.length ? actBtn('show', 'Show a trick') : ''}
          ${S.owned.brush ? actBtn('brush', 'Brush') : ''}
          ${S.pantry.treats ? actBtn('treat', 'Give a treat') : ''}
          ${S.pantry.catnip ? actBtn('catnip', 'Give catnip') : ''}
          ${S.owned.harness ? actBtn('walk', 'Go for a walk') : ''}
          ${S.home.vaseBroken ? actBtn('tidy', 'Tidy up') : ''}
          ${S.home.litter >= 2 && S.home.litter < RULES.litterUses ? actBtn('litter', 'Clean the litter box') : ''}
          ${nextMeal(S.clock) >= 0 && S.clock < CLOCK.bedtime ? `<button class="btn act wait" data-act="wait">${CLOCK_ICON} Wait until ${MEALS[nextMeal(S.clock)].name.toLowerCase()}</button>` : ''}
          <button class="btn sleep ${S.clock >= CLOCK.bedtime ? 'late' : ''}" data-act="sleep">${ICONS.moon} Sleep · next day</button>
        </div>
      </div>
      ${houseLine()}`;
  }
  panel.innerHTML = html || `<p>${n} is settling in.</p>`;
  panel.onclick = onHomeClick;
  const find = sceneEl.querySelector('[data-find]');
  if (find) find.textContent = `Find ${cat.name}`;
  actors.forEach((a) => a.el.classList.toggle('selected', a.id === S.sel && S.cats.length > 1));
}

const actBtn = (k, label, hot = false) => `<button class="btn act ${hot ? 'due' : ''}" data-act="${k}">${label}</button>`;

// Where the selected cat is with today's meals.
function mealLine(cat) {
  if (cat.away) return '';
  const n = h(cat.name);
  const i = mealAt(S.clock);
  const nx = nextMeal(S.clock);
  const slots = mealsFor(cat);
  const dots = MEALS.map((m, j) => {
    const food = cat.daily.meals.includes(j), water = cat.daily.drinks.includes(j);
    const state = !slots.includes(j) ? 'skip' : food && water ? 'done' : j === i ? 'now' : m.to <= S.clock ? 'missed' : 'later';
    return `<span class="meal ${state}" title="${m.name}"><b>${m.name}</b><small>${clockStr(m.from)}–${clockStr(m.to)}</small><i><em class="${food ? 'on' : ''}">${food ? '✓ ' : ''}food</em> <em class="${water ? 'on' : ''}">${water ? '✓ ' : ''}water</em></i></span>`;
  }).join('');
  let hint;
  if (i >= 0 && (due(S, cat, 'food') || due(S, cat, 'water'))) hint = `It's ${MEALS[i].name.toLowerCase()} time: ${listJoin([due(S, cat, 'food') && 'food', due(S, cat, 'water') && 'water'].filter(Boolean))} for ${n}.`;
  else if (nx >= 0) hint = `Next meal: ${MEALS[nx].name.toLowerCase()} at ${clockStr(MEALS[nx].from)}.`;
  else hint = S.clock >= CLOCK.bedtime ? 'Bedtime. Sleep to start a new day.' : 'No more meals today.';
  return `<div class="meals">${dots}<p class="small muted">${hint}</p></div>`;
}

function onHomeClick(e) {
  if (e.target.closest('[data-unpack-all]')) return unpackAll();
  const u = e.target.closest('[data-unpack]');
  if (u) return unpack(+u.dataset.unpack);
  const s = e.target.closest('[data-sel]');
  if (s) { select(+s.dataset.sel); afterAction(); const a = curActor(); if (a) { centerOn(a.x); a.say('mrrp?'); } return; }
  if (e.target.closest('[data-build-go]')) return centerOn(at(ROOM_IDS.indexOf(S.home.building), ROOM_W / 2));
  const a = e.target.closest('[data-act]');
  if (a) runAction(a.dataset.act);
}

// Runs a care action and walks the view to where it happens.
// How much each action bothers the cat (treats calm it down).
const ANNOY = { pet: 10, brush: 10, play: 6, teach: 10, show: 8, walk: 5, treat: -25, catnip: -10 };
const NOT_CAT = ['map', 'pantry', 'tidy', 'tidyPaper', 'clean', 'litter', 'sleep', 'wait', 'lake', 'build'];

function runAction(k) {
  const fn = ACTIONS[k];
  if (!fn) return;
  closeObjectMenu();
  const cat = cur();
  if (cat && !NOT_CAT.includes(k)) {
    if (cat.away) return toast(`${h(cat.name)} isn't home: ${h(cat.name)} ran off to the lake.`, 'warn');
    if (ANNOY[k] && annoy(cat, ANNOY[k])) return;
  }
  const a = curActor();
  if (a) {
    if (k === 'feed') showRoomOf(SPOT.foodBowl);
    else if (k === 'water') showRoomOf(SPOT.waterBowl);
    else if (k === 'tidy') showRoomOf(SPOT.shelf);
    else if (['pet', 'brush', 'treat', 'teach', 'walk', 'show', 'catnip', 'meds', 'play'].includes(k)) showRoomOf(a.x);
  }
  fn();
  passTime(TIME_COST[k] || 0); // after fn(), so a mini-game's window is already open
}

function afterAction() {
  save(S);
  renderHomePanel();
  updateChrome();
}

function unpackAll() {
  while (S.bag.length) unpack(0, true);
  toast('You put everything down.', 'good');
}

const COLLAR_COLORS = ['red', 'blue', 'pink', 'green'];
function unpack(i, quiet = false) {
  const id = S.bag[i];
  const it = itemById(id);
  S.bag.splice(i, 1);
  let msg = '';
  let goTo = null;
  if (it.kind === 'food') { S.pantry.foods[id] = (S.pantry.foods[id] || 0) + it.servings; msg = `${it.name} is in the kitchen cupboard.`; }
  else if (it.id === 'treats') { S.pantry.treats += it.servings; msg = 'Treats are in the kitchen cupboard.'; }
  else if (it.id === 'catnip') { S.pantry.catnip += it.servings; msg = 'Catnip is in the kitchen cupboard. Use it for a crazy cat moment.'; }
  else if (it.kind === 'bed') { S.home.bed = id; msg = `You put the ${it.name.toLowerCase()} in the bedroom.`; goTo = SPOT.bed; }
  else if (it.kind === 'toy') { S.home.toys.push(id); msg = `You put the ${it.name.toLowerCase()} in the living room.`; goTo = SPOT.toys; }
  else if (it.kind === 'furniture') {
    S.home.furniture.push(id);
    msg = `You set up the ${it.name.toLowerCase()} in the ${it.room}.`;
    goTo = { post: SPOT.post, tree: at(0, 190), tank: SPOT.tank, tunnel: SPOT.tunnelL }[FURN_KEY[id]];
  } else if (it.id === 'collar') {
    const who = [cur(), ...S.cats].find((c) => !c.collar) || cur();
    who.collar = COLLAR_COLORS.find((c) => !S.cats.some((x) => x.collar === c)) || pick(COLLAR_COLORS);
    msg = `You put the collar on ${who.name}. Jingle jingle!`;
    actorOf(who.id)?.redraw();
  } else if (it.id === 'brush') { S.owned.brush = true; msg = 'The brush is ready for grooming.'; }
  else if (it.id === 'harness') { S.owned.harness = true; msg = 'Harness and leash hung by the door. You can go for walks now.'; }
  if (!quiet) toast(msg);
  drawFurniture();
  if (goTo != null) later(300, () => { const a = curActor(); if (a) { a.investigate(goTo); showRoomOf(goTo); } });
  if (S.phase === 'unpack' && S.bag.length === 0) {
    S.phase = 'free';
    startWeek(S, Math.floor((S.day - 1) / 7) + 1);
    save(S);
    afterAction();
    showWelcomeHome();
    return;
  }
  afterAction();
}

function showWelcomeHome() {
  const cat = firstCat();
  const n = h(cat.name);
  modal(`
    <h2>${n} has a home!</h2>
    <p>Now ${n} can explore the house, or just act like a cat. ${{
      shy: `${n} is shy, so it may take a while before they want to play or explore.`,
      brave: `${n} is brave: expect exploring, and maybe things being knocked over.`,
      aggressive: `${n} can be grumpy. Be patient and trust will grow.`,
      sweet: `${n} is sweet and loves attention.`,
      playful: `${n} is playful and loves toys.`,
      lazy: `${n} is lazy and loves a good nap.`,
      curious: `${n} is curious and will want to check out everything.`,
    }[cat.personality]}</p>
    <p><b>Every day</b>, come back to:</p>
    <ul class="ticks"><li>Play with ${n}: move the toy and let ${n} pounce</li><li>Give ${n} food and water <b>three times a day</b>: at breakfast, lunch and dinner. Not all at once!</li><li>Keep the litter box clean</li></ul>
    <p>Teach tricks with hand signals, pet and brush ${n} by stroking the fur, and tap things in the five rooms of the house. Don't pester ${n} too much, or ${n} gets cross and trusts you less. If ${n} gets sick, take ${n} to the vet. Some cats slip out to the lake: go and find them.</p>
    <p class="small muted">A new day starts each real day, or when you choose Sleep. ${n} ages one year every ${RULES.daysPerYear} days, needs the vet every ${RULES.vetInterval} days, and there are new missions every week. Your house fits ${capacity(S)} cats, and you can build new rooms to fit up to ${RULES.maxCats}.</p>
    <div class="row-end"><button class="btn primary" data-close>Let's go</button></div>`);
}

// ---- cats at home ------------------------------------------------------------
const POSES = ['behind', 'on-sofa', 'on-shelf', 'on-table', 'on-bigbed', 'on-tree', 'in-bed', 'in-box', 'in-wardrobe', 'in-cupboard', 'in-tunnel',
  'eating', 'pounce', 'shake', 'scratching', 'sneeze', 'hunch', 'headshake', 'rub', 'zoomies',
  'in-tub', 'in-sink', 'paw-up', 'in-litter', 'on-gtree', 'on-birdbath', 'digging', 'sunbathe', 'in-hammock', 'in-flowers', 'jump-gate',
  'on-climb', 'in-pit', 'in-wheel', 'on-daybed', 'on-beam', 'in-trunk', 'on-cushions', 'on-bookshelf', 'in-armchair'];
const TRICK_ANIMS = TRICKS.map((t) => `do-${t.anim}`);

class Actor {
  constructor(cat, x) {
    this.id = cat.id;
    this.x = x;
    this.busyUntil = 0;
    this.mood = null;
    this.moveId = 0;
    const el = document.createElement('div');
    el.className = 'actor';
    el.dataset.cat = cat.id;
    el.style.setProperty('--s', cat.size);
    el.style.left = `${x}px`;
    el.innerHTML = `<div class="say"></div><div class="zzz">z z z</div><div class="sick-icon">${TOOLS.thermo}</div><div class="anger">${ANGER}</div><div class="sel-mark">${ICONS.paw}</div>
      <div class="actor-cat"><div class="cat-pose"></div><div class="cat-walk"></div></div><div class="actor-fx"></div>`;
    $('#track').appendChild(el);
    this.el = el;
    this.redraw();
  }
  get cat() { return catById(this.id); }
  alive() { return this.el.isConnected && !!this.cat; }

  redraw() {
    const c = this.cat;
    this.el.querySelector('.cat-walk').innerHTML = catWalkSVG(c, `h${c.id}`);
    const m = this.mood || (c.sick ? 'sick' : 'calm');
    this.mood = null;
    this.setMood(m);
  }
  setMood(m) {
    const c = this.cat;
    if (!c) return;
    if (m === 'calm' && c.sick) m = 'sick';
    this.el.classList.toggle('sick', !!c.sick);
    if (this.mood === m) return;
    this.mood = m;
    this.el.querySelector('.cat-pose').innerHTML = catSVG(c, m, `h${c.id}`);
    this.el.classList.toggle('sleeping', m === 'sleep');
  }
  say(text, ms = 1800) {
    const el = this.el.querySelector('.say');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this.sayT);
    this.sayT = setTimeout(() => el.classList.remove('show'), ms);
  }
  pose(cls = '') {
    this.el.classList.remove(...POSES, ...TRICK_ANIMS);
    if (cls) this.el.classList.add(cls);
  }
  travelMs(x) {
    // Short trips at a stroll, long trips across rooms at a trot. Sick cats are slow.
    const d = Math.abs(x - this.x);
    const ms = Math.max(350, Math.min(d / 0.25, 1200 + d / 0.7));
    return this.cat?.sick ? ms * 1.8 : ms;
  }
  moveTo(x, then) {
    const ms = this.travelMs(x);
    this.el.style.transitionDuration = `${ms}ms`;
    this.el.classList.add('walking');
    this.el.classList.toggle('limp', this.cat?.sick === 'paw' || this.cat?.bandage > 0);
    this.el.classList.toggle('flip', x < this.x);
    this.el.style.left = `${x}px`;
    this.x = x;
    this.busyUntil = Math.max(this.busyUntil, Date.now() + ms + 2500);
    const id = ++this.moveId;
    updateRoomTabs();
    later(ms, () => {
      if (!this.alive() || this.moveId !== id) return;
      this.el.classList.remove('walking');
      then && then();
    });
  }
  busy(ms) { this.busyUntil = Date.now() + ms; }
  go(x, ms, then) { this.busy(this.travelMs(x) + ms); this.moveTo(x, then); }

  // Shy cats hide: behind the sofa, in the cupboard or in the box, whichever room they are in.
  hide() {
    const room = roomOf(this.x);
    const [spot, cls] = {
      living: [SPOT.hide, 'behind'], kitchen: [SPOT.cupboard, 'in-cupboard'], bedroom: [SPOT.box, 'in-box'], bathroom: [SPOT.tub, 'in-tub'],
      garden: [SPOT.flowers, 'in-flowers'], playroom: [SPOT.pit, 'in-pit'], sunroom: [SPOT.fern, 'behind'], attic: [SPOT.boxes, 'behind'], library: [SPOT.armchair, 'behind'],
    }[ROOM_IDS[room]] || [SPOT.hide, 'behind'];
    this.moveTo(spot, () => { this.pose(cls); this.setMood('calm'); });
  }
  investigate(x) {
    this.pose();
    this.setMood('calm');
    this.busy(this.travelMs(x) + 2500);
    this.moveTo(x, () => this.say('sniff sniff'));
  }
  fx(html, cls, n = 1, dy = 0.45) {
    const layer = this.el.querySelector('.actor-fx');
    burst(layer, layer.clientWidth * 0.5, layer.clientHeight * dy, html, cls, n);
  }

  // A sick cat shows what is wrong with it.
  symptom() {
    const c = this.cat;
    const ill = c.sick && ILLNESSES[c.sick];
    if (!ill) return;
    this.pose();
    this.setMood('sick');
    this.busy(3500);
    const line = pick(ill.lines);
    switch (ill.symptom) {
      case 'sneeze':
        this.pose('sneeze'); this.say(line);
        later(350, () => this.fx('<b></b>', 'spray', 5, 0.42));
        break;
      case 'vomit':
        this.pose('hunch'); this.say(line);
        later(1100, () => {
          if (!this.alive()) return;
          if (S.home.messes.length < 3) {
            S.home.messes.push({ x: Math.round(this.x + (this.el.classList.contains('flip') ? -60 : 60)) });
            drawFurniture();
            toast(`${h(c.name)} threw up! Clean up the mess.`, 'warn');
            afterAction();
          }
          this.pose();
        });
        break;
      case 'headshake':
        this.pose('headshake'); this.say(line);
        break;
      case 'scratch':
        this.pose('shake'); this.say(line);
        this.fx('<b></b>', c.sick === 'fleas' ? 'flea' : 'itch', 4, 0.5);
        break;
      case 'limp':
        this.say(line);
        this.go(clamp(this.x + rand(-200, 200), at(roomOf(this.x), 80), at(roomOf(this.x), 920)), 1500);
        break;
      case 'rub':
        this.pose('rub'); this.say(line);
        break;
    }
  }

  brain() {
    if (!this.alive() || Date.now() < this.busyUntil || modalRoot.firstChild) return;
    const cat = this.cat;
    const p = PERSONALITIES[cat.personality];
    const t = cat.trust / 100;
    const sel = this.id === S.sel;
    // Cats often follow you around; shy ones less so.
    let room = chance(cat.personality === 'shy' ? 0.35 + t * 0.4 : sel ? 0.65 : 0.4) ? viewRoom : randInt(0, ROOMS.length - 1);
    if (ROOM_IDS[room] === S.home.building) room = 0; // cats keep out of the building site

    if (cat.sick) {
      // Very sick cats stay in bed. Others rest, but keep showing their symptoms.
      if (cat.sickDays >= 2 || chance(0.4)) {
        const spot = S.home.bed ? SPOT.bed : SPOT.ownBed;
        this.pose();
        this.go(spot, 6000, () => { this.pose(S.home.bed ? 'in-bed' : 'on-bigbed'); this.setMood('sleep'); if (chance(0.5)) this.say(pick(ILLNESSES[cat.sick].lines)); });
      } else this.symptom();
      return;
    }
    if (S.phase === 'free' && (due(S, cat, 'food') || due(S, cat, 'water')) && chance(0.3)) {
      // Meal time: the cat waits by the bowls and asks for food.
      const food = due(S, cat, 'food');
      this.pose(); this.setMood('calm');
      this.go((food ? SPOT.foodBowl : SPOT.waterBowl) + rand(-30, 30), 2500, () => this.say(food ? pick(['Meow! Food?', 'MEOW!', 'mrrrow? (hungry)']) : 'Meow? (thirsty)'));
      return;
    }
    const others = actors.filter((a) => a !== this);
    const options = [
      ['wander', 3],
      ['sit', 2],
      ['hide', p.hide * (1 - t) * 8],
      ['knock', !S.home.vaseBroken && S.phase === 'free' && room === 0 ? p.knock * 2 : 0],
      ['explore', p.explore * 3],
      ['nap', cat.personality === 'lazy' ? 3 : 1],
      ['toy', S.home.toys.length && room === 0 ? p.play * 2 : 0],
      ['hiss', p.hiss * (1 - t) * 1.5],
      ['purr', p.purr * 1.5],
      ['social', others.length ? 1.5 : 0],
      ['litter', S.phase === 'free' ? 0.8 : 0],
      ['paper', !S.home.paperRoll && S.phase === 'free' && room === 3 ? p.knock * 2 : 0],
    ];
    const total = options.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    let choice = 'wander';
    for (const [k, w] of options) { if ((r -= w) < 0) { choice = k; break; } }

    switch (choice) {
      case 'wander':
        this.pose(); this.setMood('calm');
        this.go(at(room, rand(80, 920)), 1500);
        break;
      case 'sit':
        this.pose(); this.setMood(chance(0.5) ? 'calm' : 'purr'); this.busy(3500);
        break;
      case 'hide':
        this.setMood('calm'); this.busy(7000);
        if (roomOf(this.x) !== room) this.go(at(room, 500), 6000, () => this.hide()); else this.hide();
        break;
      case 'knock':
        this.knockVase();
        break;
      case 'explore': {
        const key = pick(autoExplore(room));
        const spec = OBJECTS[key].options().find((o) => o.spec).spec;
        if (spec.tunnel) { this.zoomTunnel(); break; }
        this.pose(); this.setMood('calm');
        this.go(SPOT[spec.spot], spec.ms || 4500, () => { this.pose(spec.pose || ''); this.setMood(spec.mood || 'calm'); if (spec.line) this.say(spec.line, 2200); });
        break;
      }
      case 'nap': {
        const spot = S.home.bed && chance(0.7) ? 'bed' : 'ownBed';
        this.setMood('calm');
        this.go(SPOT[spot], 9000, () => { this.pose(spot === 'bed' ? 'in-bed' : 'on-bigbed'); this.setMood('sleep'); });
        break;
      }
      case 'toy':
        this.pose(); this.setMood('happy');
        this.go(SPOT.toys, 2500, () => { this.pose('pounce'); bounceToy(); });
        break;
      case 'hiss':
        this.pose(); this.setMood('hiss'); this.busy(2500); this.say('Hsss!');
        later(1800, () => this.setMood('calm'));
        break;
      case 'purr':
        this.pose(); this.setMood('purr'); this.busy(3000); this.say('prrr…');
        break;
      case 'litter':
        this.useLitter();
        break;
      case 'paper':
        this.pose(); this.setMood('happy');
        this.go(SPOT.paper, 3500, () => this.unrollPaper());
        break;
      case 'social': {
        // Cats meet each other: a sniff, a head bump, or a grumpy hiss.
        const o = pick(others);
        const side = this.x < o.x ? -1 : 1;
        this.pose(); this.setMood('calm');
        this.go(o.x + side * 95, 3000, () => {
          const grumpy = cat.personality === 'aggressive' && chance(0.6);
          this.setMood(grumpy ? 'hiss' : 'happy');
          this.say(grumpy ? 'Hsss!' : pick(['mrrp!', '*sniff*', '*head bump*']));
          if (!grumpy) this.fx(HEART, 'heart', 1, 0.2);
        });
        break;
      }
    }
  }

  // A runaway sneaks to the garden gate and jumps over it. Tap the cat in time to stop it.
  escape() {
    const c = this.cat;
    this.escaping = true;
    this.pose(); this.setMood('calm');
    this.busy(30000);
    this.say('…');
    toast(`${h(c.name)} is sneaking towards the garden gate! Tap ${h(c.name)} quickly to stop ${h(c.name)}.`, 'warn');
    this.moveTo(SPOT.gate, () => {
      if (!this.escaping) return;
      this.pose('jump-gate');
      this.say('Bye!');
      later(900, () => {
        if (!this.escaping || !this.alive()) return;
        this.escaping = false;
        runAway(S, c);
        this.el.remove();
        actors = actors.filter((x) => x !== this);
        const t = `${c.name} jumped over the garden gate and ran off! A neighbour saw a cat by the lake.`;
        notify(S, t, 'info');
        toast(`${h(t)}`, 'warn');
        afterAction();
      });
    });
  }
  caughtAtGate() {
    const c = this.cat;
    this.escaping = false;
    this.moveId++;
    // Stop right where the cat is now.
    const x = parseFloat(getComputedStyle(this.el).left);
    this.el.style.transitionDuration = '0ms';
    this.el.classList.remove('walking');
    if (!Number.isNaN(x)) { this.x = x; this.el.style.left = `${x}px`; }
    this.pose(); this.setMood('calm'); this.say('mrrp?');
    this.busy(3000);
    toast(`You caught ${h(c.name)} just in time! No running off today.`, 'good');
    afterAction();
  }

  // Cats use the litter box on their own. A dirty box means a mess somewhere else.
  useLitter() {
    this.pose(); this.setMood('calm');
    this.go(SPOT.litter, 4000, () => {
      if (S.home.litter >= RULES.litterUses) {
        this.setMood('hiss'); this.say('Ew! Too dirty!');
        if (chance(0.5) && S.home.messes.length < 3) {
          later(1500, () => {
            if (!this.alive()) return;
            const x = at(roomOf(this.x), rand(150, 450));
            this.moveTo(x, () => {
              S.home.messes.push({ x });
              drawFurniture();
              toast(`The litter box was too dirty, so ${h(this.cat.name)} made a mess on the floor.`, 'warn');
              afterAction();
            });
          });
        }
        return;
      }
      this.pose('in-litter'); this.say('*dig dig*');
      S.home.litter++;
      later(2500, () => { if (!this.alive()) return; this.pose(); drawFurniture(); save(S); renderHomePanel(); });
    });
  }

  unrollPaper() {
    if (S.home.paperRoll) return;
    this.pose('paw-up'); this.say('*bat bat bat*');
    $('.o-paper')?.classList.add('spin');
    later(1400, () => {
      $('.o-paper')?.classList.remove('spin');
      S.home.paperRoll = true;
      drawFurniture();
      this.pose(); this.setMood('happy');
      toast(`${h(this.cat.name)} unrolled all the toilet paper!`, 'warn');
      afterAction();
    });
  }

  knockVase() {
    this.pose(); this.setMood('calm'); this.busy(this.travelMs(SPOT.shelf) + 4500);
    this.moveTo(SPOT.shelf, () => {
      this.pose('on-shelf');
      later(900, () => {
        const vase = $('.r-vase');
        if (!vase || S.home.vaseBroken) return;
        vase.classList.add('falling');
        later(700, () => {
          S.home.vaseBroken = true;
          save(S);
          vase.classList.remove('falling');
          drawFurniture();
          this.say('CRASH!', 1500);
          this.setMood('happy');
          toast(`${h(this.cat.name)} knocked the vase off the shelf!`, 'warn');
          renderHomePanel();
          later(1200, () => this.pose());
        });
      });
    });
  }

  zoomTunnel() {
    const left = this.x < (SPOT.tunnelL + SPOT.tunnelR) / 2;
    const [a, b] = left ? [SPOT.tunnelL, SPOT.tunnelR] : [SPOT.tunnelR, SPOT.tunnelL];
    this.pose(); this.setMood('happy');
    this.go(a, 4000, () => {
      this.pose('in-tunnel');
      const t = $('.o-tunnel');
      t?.classList.add('rustle');
      this.el.style.transitionDuration = '700ms';
      this.el.classList.toggle('flip', b < a);
      this.el.style.left = `${b}px`;
      this.x = b;
      later(750, () => { t?.classList.remove('rustle'); this.pose(); this.say('zoom!'); });
    });
  }

  // Performs a known trick where the cat is.
  doTrick(trick) {
    this.pose();
    this.setMood('happy');
    this.busy(2600);
    void this.el.offsetWidth;
    this.el.classList.add(`do-${trick.anim}`);
    this.say(`${trick.name}!`, 2000);
    later(1800, () => { this.el.classList.remove(`do-${trick.anim}`); this.fx(HEART, 'heart', 2, 0.2); });
  }
}

function bounceToy() {
  const t = $('#toys .toy:last-child');
  if (!t) return;
  t.classList.remove('bounce');
  void t.offsetWidth;
  t.classList.add('bounce');
}

// A prop that does something in the house for a moment (pouring, sweeping, tossing).
function houseProp(html, cls, x, ms) {
  const fx = $('#house-fx');
  if (!fx) return null;
  const el = document.createElement('div');
  el.className = `prop ${cls}`;
  el.innerHTML = html;
  el.style.left = `${x}px`;
  fx.appendChild(el);
  setTimeout(() => el.remove(), ms);
  return el;
}
function pour(kind, color) {
  const x = kind === 'food' ? SPOT.foodBowl : SPOT.waterBowl;
  const el = houseProp(kind === 'food' ? itemSVG({ kind: 'food', color, ingredients: [''] }) : JUG, `pour pour-${kind}`, x - 10, 1500);
  if (!el) return;
  for (let i = 0; i < (kind === 'food' ? 10 : 1); i++) {
    const d = document.createElement('i');
    d.className = kind === 'food' ? 'kibble' : 'stream';
    if (kind === 'food') { d.innerHTML = KIBBLE(color); d.style.animationDelay = `${300 + i * 80}ms`; d.style.setProperty('--dx', `${rand(-14, 14)}px`); }
    el.appendChild(d);
  }
}

// ---- the player in the house ------------------------------------------------
// Shows you for a moment where something happens (pouring food, sweeping...).
function owner(x, pose = 'stand', ms = 1600) {
  const fx = $('#house-fx');
  if (!fx) return;
  fx.querySelectorAll('.house-owner').forEach((e) => e.remove());
  const el = document.createElement('div');
  el.className = 'house-owner';
  el.innerHTML = ownerSVG(S.owner, pose);
  el.style.left = `${x}px`;
  fx.appendChild(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 500);
}

// ---- meal times -------------------------------------------------------------
// Returns true (and shows why) if the cat can't have food or water right now.
function mealRefused(cat, kind) {
  const n = h(cat.name);
  const i = mealAt(S.clock);
  const nx = nextMeal(S.clock);
  const what = kind === 'food' ? 'hungry' : 'thirsty';
  const later_ = nx >= 0 ? ` ${MEALS[nx].name} is at ${clockStr(MEALS[nx].from)}.` : ` ${n} gets breakfast tomorrow.`;
  if (i < 0) {
    toast(nx >= 0 ? `${n} isn't ${what} yet.${later_}` : `It's too late for ${kind === 'food' ? 'dinner' : 'water'} now.${later_}`);
    return true;
  }
  if (!mealsFor(cat).includes(i)) { toast(`${n} only just arrived. Next meal: ${nx >= 0 ? MEALS[nx].name : 'tomorrow'}.`); return true; }
  const list = kind === 'food' ? cat.daily.meals : cat.daily.drinks;
  if (list.includes(i)) {
    // Too much at once: the cat sniffs the bowl and walks off.
    const a = curActor();
    if (a) {
      a.pose(); a.busy(4000);
      a.moveTo((kind === 'food' ? SPOT.foodBowl : SPOT.waterBowl) - 10, () => { a.say('*sniff*… no thanks'); later(1200, () => a.go(a.x + 220, 1500)); });
    }
    toast(`${n} already had ${kind === 'food' ? MEALS[i].name.toLowerCase() : `water at ${MEALS[i].name.toLowerCase()}`}. Cats need small meals spread over the day, never all at once.${later_}`);
    return true;
  }
  return false;
}

// ---- annoyance and trust ------------------------------------------------------
// Every interaction bothers a cat a little; it calms down over time. Keep
// pestering it and it gets cross, and you lose trust.
const annoyance = new Map();
function annoyLevel(cat) {
  const a = cat && annoyance.get(cat.id);
  return a ? Math.max(0, a.v - ((Date.now() - a.t) / 1000) * 1.3) : 0;
}
// Returns true if the cat is too annoyed to go along with it.
function annoy(cat, amount) {
  const mult = { aggressive: 1.6, shy: 1.4, lazy: 1.15 }[cat.personality] || 1;
  const add = amount > 0 ? amount * mult * (1.2 - (cat.trust / 100) * 0.5) : amount;
  const v = clamp(annoyLevel(cat) + add, 0, 120);
  annoyance.set(cat.id, { v, t: Date.now(), warned: annoyance.get(cat.id)?.warned });
  const a = actorOf(cat.id);
  a?.el.classList.toggle('annoyed', v >= 40);
  if (amount <= 0) return false;
  const n = h(cat.name);
  if (v >= 100) {
    annoyance.set(cat.id, { v: 75, t: Date.now() });
    if (a) { a.setMood('hiss'); a.say('HSSS!'); a.busy(9000); later(700, () => a.hide()); }
    loseTrust(cat, cat.personality === 'aggressive' ? 6 : 5, `${n} has had enough of you and runs off to hide.`);
    return true;
  }
  if (v >= 65) {
    if (a) { a.pose('shake'); a.setMood('hiss'); a.say(pick(['Hsss!', '*swat*', 'Grrr…'])); a.busy(2500); later(1500, () => a.alive() && a.pose()); }
    // Trust drops at most every couple of seconds, so a burst of taps isn't a flood of messages.
    const prev = annoyance.get(cat.id);
    if (!prev.warned || Date.now() - prev.warned > 2500) {
      prev.warned = Date.now();
      loseTrust(cat, 2, `${n} is annoyed. Leave ${n} alone for a while.`);
    }
    return true;
  }
  if (v >= 40 && a) { a.say(pick(['…mrrr', '*tail flick*', '*ears back*'])); }
  return false;
}
function loseTrust(cat, amount, why) {
  cat.trust = clamp(cat.trust - amount, 0, 100);
  actorOf(cat.id)?.fx(`<span class="fx-heart">${BROKEN_HEART}</span>`, 'heart', 1, 0.2);
  toast(`${why} <b class="trust-down">Trust −${amount}</b>`, 'warn');
  afterAction();
}

// ---- running away -----------------------------------------------------------
function tryEscape(c) {
  if (c.sick || c.away) { c.daily.escapeAt = null; return; }
  if (S.clock >= CLOCK.bedtime - 30) { c.daily.escapeAt = null; return; }
  const busy = modalRoot.firstChild || (S.scene === 'vet' && S.vetFor === c.id);
  if (busy) { c.daily.escapeAt = S.clock + 20; return; } // try again a bit later
  const a = S.scene === 'home' ? actorOf(c.id) : null;
  if (a && Date.now() < a.busyUntil - 2500 && a.mood !== 'sleep') { c.daily.escapeAt = S.clock + 10; return; }
  if (a) { c.daily.escaped = true; a.escape(); return; }
  runAway(S, c);
  const t = `A neighbour called: ${c.name} got out of the house and is down by the lake!`;
  notify(S, t, 'info');
  toast(h(t), 'warn');
  save(S);
  updateChrome();
  if (S.scene === 'map') go('map');
}

// ---- player actions ---------------------------------------------------------
const ACTIONS = {
  map: () => go('map'),
  vet: () => takeToVet(cur().id),

  pantry() {
    const foods = Object.entries(S.pantry.foods).filter(([, n]) => n > 0);
    modal(`
      <h2>Kitchen cupboard</h2>
      <ul class="supplies">
        ${foods.length ? foods.map(([id, n]) => `<li>${h(itemById(id).name)}: ${n} meal${n === 1 ? '' : 's'}</li>`).join('') : '<li>No cat food</li>'}
        <li>Treats: ${S.pantry.treats}</li>
        <li>Catnip: ${S.pantry.catnip}</li>
      </ul>
      ${paperHTML()}
      <div class="row-end"><button class="btn primary" data-close>Close</button></div>`);
  },

  feed() {
    const cat = cur();
    if (mealRefused(cat, 'food')) return;
    const foods = Object.entries(S.pantry.foods).filter(([, n]) => n > 0);
    if (!foods.length) {
      if (S.bag.some((id) => itemById(id).kind === 'food')) return toast('Put down the food from your bag first.');
      return toast('You are out of cat food. Buy some at the supermarket.', 'warn');
    }
    if (foods.length === 1) return doFeed(foods[0][0]);
    const m = modal(`<h2>Which food for ${h(cat.name)}?</h2>${paperHTML([cat])}<div class="choice-list">${foods.map(([id, n]) => {
      const it = itemById(id);
      return `<button class="choice" data-food="${id}">${itemSVG(it)}<span><b>${h(it.name)}</b><small>Contains ${listJoin(it.ingredients)} · ${n} left</small></span></button>`;
    }).join('')}</div><div class="row-end"><button class="btn ghost" data-close>Cancel</button></div>`);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-food]');
      if (b) { closeModal(); doFeed(b.dataset.food); }
    });
  },

  water() {
    const cat = cur();
    const a = curActor();
    if (mealRefused(cat, 'water')) return;
    cat.daily.drinks.push(mealAt(S.clock));
    cat.health = clamp(cat.health + 3, 0, 100);
    pour('water');
    owner(SPOT.waterBowl - 70, 'reach', 1700);
    later(900, () => { S.home.waterBowl = 1; drawFurniture(); });
    a.pose(); a.setMood('calm'); a.busy(6000);
    later(700, () => a.moveTo(SPOT.waterBowl + 10, () => {
      a.pose('eating'); a.say('lap lap lap');
      a.fx('<b></b>', 'splash', 3, 0.9);
      later(2500, () => { a.pose(); a.setMood('purr'); S.home.waterBowl = 0.6; drawFurniture(); });
    }));
    afterAction();
  },

  async play() {
    const cat = cur();
    const a = curActor();
    const n = h(cat.name);
    if (!S.home.toys.length) return toast('Put a toy down first. You can buy toys at the supermarket.', 'warn');
    if (cat.sick) { a?.symptom(); return toast(`${n} is too sick to play. Take ${n} to the vet.`, 'warn'); }
    const { catches } = await playSession({ cat, toys: S.home.toys.filter((id, i, arr) => arr.indexOf(id) === i), willing: willing(cat, 'play') });
    if (!catches) {
      cat.trust = clamp(cat.trust + 1, 0, 100);
      toast(`${n} didn't catch the toy this time. Wiggle it near the floor, close to ${n}.`);
      return afterAction();
    }
    cat.daily.played++;
    cat.happiness = clamp(cat.happiness + 4 + catches * 2, 0, 100);
    cat.trust = clamp(cat.trust + 2 + catches, 0, 100);
    track(S, 'plays');
    if (cat.daily.played === 3) track(S, 'play3days');
    toast(`You played with ${n}: ${catches} catch${catches === 1 ? '' : 'es'}!`, 'good');
    if (a) { a.setMood('happy'); a.say(pick(['again!', 'mrrrow!', 'prrr'])); a.fx(HEART, 'heart', 2, 0.2); }
    afterAction();
  },

  async pet() {
    const cat = cur();
    const a = curActor();
    const n = h(cat.name);
    const { done, fill, swats } = await strokeSession({ cat, tool: 'hand', willing: willing(cat, 'pet') });
    if (fill > 0.3) {
      cat.happiness = clamp(cat.happiness + Math.round(fill * 6), 0, 100);
      cat.trust = clamp(cat.trust + Math.round(fill * 3) - swats, 0, 100);
      if (done) track(S, 'pets');
      if (a) { a.setMood('purr'); a.say('prrrrr…'); a.fx(HEART, 'heart', 3, 0.2); }
    } else if (swats && a) { a.setMood('hiss'); a.say('Hsss!'); }
    if (done) toast(`${n} loved being petted.`, 'good');
    afterAction();
  },

  async brush() {
    const cat = cur();
    const a = curActor();
    const { done, fill } = await strokeSession({ cat, tool: 'brush', willing: willing(cat, 'pet') });
    if (fill > 0.3) cat.happiness = clamp(cat.happiness + Math.round(fill * 8), 0, 100);
    if (done) {
      track(S, 'brushes');
      toast(`${h(cat.name)}'s coat is shiny!`, 'good');
      if (a) { a.setMood('purr'); a.say('so fluffy…'); a.el.classList.add('shiny'); later(2500, () => a.el.classList.remove('shiny')); }
    }
    afterAction();
  },

  treat() {
    const cat = cur();
    const a = curActor();
    if (!S.pantry.treats || !a) return;
    if ((cat.badFoods || []).includes('treats')) {
      a.say('*sniff*… Hsss!'); a.setMood('hiss');
      return loseTrust(cat, 2, `${h(cat.name)} remembers the treats made ${h(cat.name)} itchy.`);
    }
    S.pantry.treats--;
    track(S, 'treats');
    a.pose(); a.busy(3200);
    owner(clamp(a.x - 240, at(roomOf(a.x), 60), a.x - 120), 'reach', 1300);
    const el = houseProp(TREAT, 'toss', a.x, 900);
    if (el) el.style.setProperty('--from', `${roomOf(a.x) * ROOM_W + ROOM_W * 0.5 - a.x}px`);
    later(700, () => {
      a.pose('pounce');
      if (allergyCheck(cat, itemById('treats'))) { afterAction(); return; }
      cat.happiness = clamp(cat.happiness + 6, 0, 100);
      cat.trust = clamp(cat.trust + 6, 0, 100);
      a.setMood('happy'); a.say('nom!');
      afterAction();
    });
    afterAction();
  },

  catnip() {
    const cat = cur();
    const a = curActor();
    const n = h(cat.name);
    if (!S.pantry.catnip || !a) return;
    if (cat.daily.catnip) return toast(`${n} had catnip today already. Too much isn't good.`);
    if (cat.sick) return toast(`${n} is too sick for catnip.`, 'warn');
    S.pantry.catnip--;
    cat.daily.catnip = true;
    cat.happiness = clamp(cat.happiness + 15, 0, 100);
    cat.trust = clamp(cat.trust + 3, 0, 100);
    afterAction();
    // Zoomies across the room, a roll, then a happy flop.
    const room = roomOf(a.x);
    a.setMood('happy'); a.say('!!!');
    a.busy(9000);
    a.pose('zoomies');
    const path = [at(room, 880), at(room, 120), at(room, 700), at(room, 300)];
    let i = 0;
    const step = () => {
      if (!a.alive()) return;
      if (i < path.length) {
        a.el.style.transitionDuration = '600ms';
        a.el.classList.add('walking');
        a.el.classList.toggle('flip', path[i] < a.x);
        a.el.style.left = `${path[i]}px`;
        a.x = path[i++];
        later(620, step);
      } else {
        a.el.classList.remove('walking');
        a.pose('do-roll');
        a.say('prrrrrr!');
        later(1400, () => { a.pose(); a.setMood('purr'); a.fx(HEART, 'heart', 3, 0.2); });
      }
    };
    step();
    toast(`${n} goes wild for the catnip!`, 'good');
  },

  teach() {
    const cat = cur();
    const n = h(cat.name);
    const left = TRICKS.filter((t) => !cat.tricks.includes(t.name));
    if (!left.length) return toast(`${n} already knows every trick!`);
    if (cat.sick) return toast(`${n} is too sick to learn tricks. Visit the vet first.`, 'warn');
    if (cat.daily.lessons >= RULES.trainingPerDay) return toast(`${n} is tired of lessons. Try again tomorrow.`);
    const prog = cat.trickProgress || (cat.trickProgress = {});
    const m = modal(`
      <h2>Teach ${n} a trick</h2>
      <p class="small muted">Show the hand signals, then praise ${n} the moment ${n} gets it right. Sessions left today: ${RULES.trainingPerDay - cat.daily.lessons}.</p>
      ${cat.tricks.length ? `<p class="small">Known: <b>${listJoin(cat.tricks)}</b></p>` : ''}
      <div class="trick-list">${left.map((t) => `<button class="trick-pick" data-trick="${h(t.name)}">
          <b>${h(t.name)}</b>
          <span class="sig-row">${t.signals.map((s) => `<i style="--c:${SIGNALS[s].color}">${SIGNALS[s].svg}</i>`).join('')}</span>
          <span class="bar"><i style="width:${((prog[t.name] || 0) / t.reps) * 100}%"></i></span>
          <small>${prog[t.name] || 0}/${t.reps} · ${t.signals.length <= 2 ? 'easy' : t.signals.length === 3 ? 'medium' : 'hard'}</small>
        </button>`).join('')}</div>
      <div class="row-end"><button class="btn ghost" data-close>Close</button></div>`);
    m.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-trick]');
      if (!b) return;
      closeModal();
      const trick = trickByName(b.dataset.trick);
      cat.daily.lessons++;
      const res = await trainTrick({ cat, trick, progress: prog[trick.name] || 0, willing: willing(cat, 'learn'), treats: S.pantry.treats });
      prog[trick.name] = res.reps;
      S.pantry.treats -= res.treatsUsed;
      for (let i = 0; i < res.treatsUsed; i++) track(S, 'treats');
      cat.trust = clamp(cat.trust + 2, 0, 100);
      if (res.learned) {
        cat.tricks.push(trick.name);
        delete prog[trick.name];
        track(S, 'tricks');
        notify(S, `${cat.name} learned a new trick: ${trick.name}.`, 'mission');
        toast(`${n} learned <b>${h(trick.name)}</b>! Use “Show a trick” to show it off.`, 'good');
        curActor()?.doTrick(trick);
      }
      afterAction();
    });
  },

  show() {
    const cat = cur();
    const a = curActor();
    const n = h(cat.name);
    if (!cat.tricks.length || !a) return;
    if (cat.sick) return toast(`${n} is too sick to do tricks.`, 'warn');
    const m = modal(`<h2>Which trick should ${n} do?</h2><div class="trick-grid">${cat.tricks.map((t) => `<button class="btn" data-show="${h(t)}">${h(t)}</button>`).join('')}</div>
      <div class="row-end"><button class="btn ghost" data-close>Cancel</button></div>`);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-show]');
      if (!b) return;
      closeModal();
      const trick = trickByName(b.dataset.show);
      showRoomOf(a.x);
      if (!chance(clamp(willing(cat, 'learn') + 0.45, 0, 0.97))) {
        a.setMood('calm'); a.say('…'); a.busy(2500);
        toast(`${n} pretends not to hear you. Cats!`);
        return;
      }
      a.doTrick(trick);
      cat.happiness = clamp(cat.happiness + 2, 0, 100);
      track(S, 'shows');
      afterAction();
    });
  },

  async meds() {
    const cat = cur();
    if (!cat.meds || cat.daily.medsGiven) return;
    const { given } = await medicineGame({ cat, meds: cat.meds });
    if (!given) { cat.trust = clamp(cat.trust - 1, 0, 100); return afterAction(); }
    cat.daily.medsGiven = true;
    cat.meds.left--;
    const a = curActor();
    if (cat.meds.left <= 0) {
      const n = cat.name;
      cat.meds = null;
      cat.happiness = clamp(cat.happiness + 10, 0, 100);
      cat.health = clamp(cat.health + 10, 0, 100);
      toast(`That was the last dose: ${h(n)} is completely better!`, 'good');
      notify(S, `${n} finished the medicine and is healthy again.`, 'vet');
      if (a) { a.setMood('happy'); a.say('prrr!'); a.fx(HEART, 'heart', 4, 0.2); }
    } else {
      toast(`Medicine given. ${cat.meds.left} more day${cat.meds.left === 1 ? '' : 's'} to go.`, 'good');
      if (a) { a.setMood('calm'); a.say('*lick lick*'); }
    }
    afterAction();
  },

  walk() {
    const cat = cur();
    const n = h(cat.name);
    if (cat.daily.walked) return toast(`You already went for a walk with ${n} today.`);
    if (cat.sick) return toast(`${n} is too sick for a walk.`, 'warn');
    const a = curActor();
    if (!chance(willing(cat, 'walk'))) {
      cat.trust = clamp(cat.trust + 2, 0, 100);
      if (a) { a.pose(); a.busy(5000); a.hide(); }
      toast(`${n} doesn't want to go outside yet. Build more trust and try again.`);
      afterAction();
      return;
    }
    cat.daily.walked = true;
    cat.happiness = clamp(cat.happiness + 10, 0, 100);
    cat.health = clamp(cat.health + 3, 0, 100);
    track(S, 'walks');
    afterAction();
    const event = pick([
      ['butterfly', `${n} chased a butterfly!`],
      ['bird', `${n} spotted a bird and made funny chattering noises.`],
      ['flower', `${n} stopped to sniff every flower.`],
    ]);
    modal(`
      <div class="walk-scene ev-${event[0]}">
        <div class="sun"></div><div class="hill h1"></div><div class="hill h2"></div>
        <div class="wtree t1">${TREE(0)}</div><div class="wtree t2">${TREE(1)}</div><div class="wtree t3">${TREE(0)}</div>
        <div class="path"></div><div class="walk-flowers"></div>
        <div class="critter"></div>
        <div class="walkers"><div class="walker-person">${ownerSVG(S.owner, 'leash')}</div><div class="leash"></div><div class="walker-cat">${catWalkSVG(cat, 'w')}</div></div>
      </div>
      <p class="center">${event[1]} ${cat.personality === 'brave' || cat.personality === 'curious' ? `${n} loved exploring.` : `${n} enjoyed the fresh air.`}</p>
      <div class="row-end"><button class="btn primary" data-close>Back home</button></div>`, { cls: 'walk-modal' });
  },

  lake: () => travel('lake'),
  build: () => showBuild(),

  // Skip ahead to the next meal time.
  wait() {
    const nx = nextMeal(S.clock);
    if (nx < 0) return toast('There are no more meal times today. Time to sleep.');
    const left = home().filter((c) => due(S, c, 'food') || due(S, c, 'water'));
    const doWait = () => {
      const t = document.createElement('div');
      t.className = 'night day-skip';
      t.innerHTML = `<div class="night-moon">${CLOCK_ICON}</div><p>Time passes… ${MEALS[nx].name} at ${clockStr(MEALS[nx].from)}</p>`;
      $('#app').appendChild(t);
      setTimeout(() => {
        passTime(MEALS[nx].from - S.clock);
        t.classList.add('out');
        setTimeout(() => t.remove(), 900);
        afterAction();
      }, 1200);
    };
    if (!left.length) return doWait();
    const m = modal(`<h2>Wait until ${MEALS[nx].name.toLowerCase()}?</h2><p>${listJoin(left.map((c) => h(c.name)))} still need${left.length === 1 ? 's' : ''} ${MEALS[mealAt(S.clock)]?.name.toLowerCase() || 'food and water'}. If you wait, ${left.length === 1 ? 'that meal is' : 'those meals are'} missed.</p>
      <div class="row-end"><button class="btn ghost" data-close>Not yet</button><button class="btn primary" id="wait-anyway">Wait anyway</button></div>`);
    m.querySelector('#wait-anyway').onclick = () => { closeModal(); doWait(); };
  },

  litter() {
    if (!S.home.litter) return toast('The litter box is already clean.');
    showRoomOf(SPOT.litter);
    owner(SPOT.litter - 80, 'reach', 1800);
    houseProp(SCOOP, 'scoop', SPOT.litter - 30, 1700);
    later(1600, () => {
      S.home.litter = 0;
      drawFurniture();
      for (const c of home()) c.happiness = clamp(c.happiness + 2, 0, 100);
      toast('You cleaned the litter box. Fresh!', 'good');
      afterAction();
    });
  },

  tidyPaper() {
    showRoomOf(SPOT.paper);
    owner(SPOT.paper - 70, 'reach', 1600);
    $('.o-trail')?.classList.add('rolling');
    later(1500, () => {
      S.home.paperRoll = false;
      $('.o-trail')?.classList.remove('rolling');
      drawFurniture();
      toast('You rolled the toilet paper back up.');
      afterAction();
    });
  },

  tidy() {
    showRoomOf(SPOT.shelf);
    owner(at(0, 380), 'reach', 1700);
    houseProp(BROOM, 'sweep', at(0, 450), 1600);
    later(1500, () => {
      S.home.vaseBroken = false;
      drawFurniture();
      toast('You swept up the pieces and put a new vase on the shelf.');
      afterAction();
    });
  },

  clean() {
    if (S.home.messes.length) cleanMess(0);
  },

  sleep() {
    const missing = [];
    for (const c of S.cats) {
      const d = c.daily;
      const m = [];
      if (c.away) { missing.push(`${h(c.name)} is still out at the lake`); continue; }
      if (!d.played) m.push('play');
      const slots = mealsFor(c);
      const food = slots.filter((i) => !d.meals.includes(i) && MEALS[i].to > S.clock).length;
      const water = slots.filter((i) => !d.drinks.includes(i) && MEALS[i].to > S.clock).length;
      if (food) m.push(`${food} meal${food === 1 ? '' : 's'}`);
      if (water) m.push(`water ${water}×`);
      if (c.meds && !d.medsGiven) m.push('medicine');
      if (m.length) missing.push(`${h(c.name)}: ${listJoin(m)}`);
    }
    const sick = S.cats.filter((c) => c.sick);
    if (!missing.length && !sick.length) return doSleep();
    const m = modal(`
      <h2>Go to sleep?</h2>
      ${missing.length ? `<p>Still to do today:</p><ul class="ticks">${missing.map((x) => `<li>${x}</li>`).join('')}</ul><p>Skipping care makes your cats less healthy and happy.</p>` : ''}
      ${sick.length ? `<p class="warn-line">${listJoin(sick.map((c) => h(c.name)))} ${sick.length === 1 ? 'is' : 'are'} sick and will get worse overnight.</p>` : ''}
      <div class="row-end"><button class="btn ghost" data-close>Not yet</button><button class="btn primary" id="sleep-anyway">Sleep anyway</button></div>`);
    m.querySelector('#sleep-anyway').onclick = () => { closeModal(); doSleep(); };
  },
};

function cleanMess(i) {
  const mess = S.home.messes[i];
  if (!mess) return;
  showRoomOf(mess.x);
  owner(mess.x - 90, 'reach', 1700);
  houseProp(BROOM, 'sweep', mess.x - 10, 1600);
  later(1500, () => {
    S.home.messes.splice(S.home.messes.indexOf(mess), 1);
    drawFurniture();
    toast('All clean!');
    afterAction();
  });
}

function doFeed(id) {
  const cat = cur();
  const a = curActor();
  const it = itemById(id);
  const n = h(cat.name);
  pour('food', it.color);
  owner(SPOT.foodBowl - 70, 'reach', 1700);
  if ((cat.badFoods || []).includes(id)) {
    // The cat remembers food that made it itchy, and doesn't like that you served it again.
    later(1100, () => { S.home.foodBowl = 1; drawFurniture(); });
    a.pose(); a.busy(5000);
    later(900, () => a.moveTo(SPOT.foodBowl - 10, () => {
      a.say('*sniff*… Hsss!'); a.setMood('hiss');
      later(1200, () => { a.go(SPOT.foodBowl + 260, 1500); loseTrust(cat, 3, `${n} remembers that ${h(it.name.toLowerCase())} made ${n} itchy and won't touch it.`); });
    }));
    return;
  }
  S.pantry.foods[id]--;
  if (S.pantry.foods[id] <= 0) delete S.pantry.foods[id];
  cat.daily.meals.push(mealAt(S.clock));
  if (cat.daily.meals.length === 1) track(S, 'fedDays');
  if (mealsFor(cat).every((i) => cat.daily.meals.includes(i))) track(S, 'fullDays');
  later(1100, () => { S.home.foodBowl = 1; drawFurniture(); });
  a.pose(); a.setMood('calm'); a.busy(7000);
  const nibble = cat.sick === 'tummy';
  later(900, () => a.moveTo(SPOT.foodBowl - 10, () => {
    a.pose('eating'); a.say(nibble ? '*sniff*… *nibble*' : 'nom nom');
    if (!nibble) a.fx('<b></b>', 'crumb', 3, 0.9);
    later(2500, () => {
      a.pose();
      S.home.foodBowl = nibble ? 0.7 : 0.25;
      drawFurniture();
      if (nibble) toast(`${h(cat.name)} only nibbles: the upset tummy spoils the appetite.`);
      else if (!allergyCheck(cat, it)) {
        cat.happiness = clamp(cat.happiness + 5, 0, 100);
        cat.health = clamp(cat.health + 4, 0, 100);
        a.setMood('purr');
      }
      afterAction();
    });
  }));
  afterAction();
}

// Returns true if the cat reacted to an allergen.
function allergyCheck(cat, item) {
  const hit = (item.ingredients || []).filter((x) => cat.hidden.allergies.includes(x));
  if (!hit.length) return false;
  const a = actorOf(cat.id);
  cat.health = clamp(cat.health - 15, 5, 100);
  cat.happiness = clamp(cat.happiness - 10, 0, 100);
  cat.badFoods = [...new Set([...(cat.badFoods || []), item.id])];
  later(1200, () => loseTrust(cat, 8, `${h(cat.name)} feels itchy and blames you.`));
  if (a) { a.setMood('hiss'); a.pose('shake'); a.say('*scratch scratch*', 2200); a.fx('<b></b>', 'itch', 4, 0.5); }
  const msg = `${cat.name} is allergic to ${listJoin(hit)}! Check the vet's allergy note.`;
  toast(h(msg), 'warn');
  notify(S, msg, 'sick');
  if (chance(0.5) && makeSick(S, cat, 'allergy')) {
    notify(S, `${cat.name} is sick from an allergic reaction. Visit the vet.`, 'sick');
    later(2400, () => a?.redraw());
  }
  return true;
}

function doSleep() {
  const night = document.createElement('div');
  night.className = 'night';
  night.innerHTML = `<div class="night-moon">${ICONS.moon}</div><p>Good night…</p>`;
  $('#app').appendChild(night);
  setTimeout(() => {
    const msgs = advanceDay(S);
    save(S);
    go('home');
    night.classList.add('out');
    setTimeout(() => night.remove(), 900);
    showMorning(msgs);
    const urgent = msgs.filter((m) => /vet|unwell|sick|Emergency/i.test(m));
    if (urgent.length && document.hidden) systemNotify(urgent[0]);
  }, 1400);
}

function showMorning(msgs, away = false) {
  const sick = S.phase === 'free' ? S.cats.filter((c) => c.sick) : [];
  const m = modal(`
    <h2>Good morning! Day ${S.day}</h2>
    <ul class="morning">${msgs.map((t) => `<li class="${/sick|unwell|Emergency|vet/i.test(t) ? 'bad' : ''}">${h(t)}</li>`).join('')}</ul>
    ${S.cats.length && S.phase === 'free' ? `<p class="small muted">Today: play with ${listJoin(S.cats.map((c) => h(c.name)))}, and give food and water at breakfast, lunch and dinner.</p>` : ''}
    <div class="row-end">${sick.map((c) => `<button class="btn" data-vet="${c.id}">Take ${h(c.name)} to the vet</button>`).join('')}<button class="btn primary" data-close>Start the day</button></div>`, { cls: away ? 'away' : '', onClose: () => setTimeout(celebrateBirthdays, 250) });
  m.addEventListener('click', (e) => {
    const v = e.target.closest('[data-vet]');
    if (v) { closeModal(); takeToVet(+v.dataset.vet); setTimeout(celebrateBirthdays, 2600); }
  });
}

// A cat had a birthday: confetti, a cake and a card.
function celebrateBirthdays() {
  if (!S.birthdays?.length || S.scene === 'intro') return;
  if (modalRoot.firstElementChild) { setTimeout(celebrateBirthdays, 1500); return; }
  const list = S.birthdays.splice(0).map((b) => ({ cat: S.cats.find((c) => c.id === b.id), age: b.age })).filter((x) => x.cat);
  save(S);
  if (!list.length) return;
  for (const { cat } of list) cat.happiness = clamp(cat.happiness + 5, 0, 100);
  confetti(150);
  const one = list.length === 1;
  const m = modal(`
    <div class="bday">
      <div class="bday-cats">${list.map(({ cat, age }) => `<div class="bday-cat"><div class="bday-pic"><div class="bday-hat">${PARTY_HAT}</div>${catSVG(cat, 'happy', `bd${cat.id}`)}</div><b>${h(cat.name)}</b><small>now ${age} year${age === 1 ? '' : 's'} old</small></div>`).join('')}</div>
      <div class="bday-cake">${CAKE}</div>
      <h2>Happy birthday${one ? `, ${h(list[0].cat.name)}` : ', ' + listJoin(list.map((x) => h(x.cat.name)))}!</h2>
      <p>${one ? `${h(list[0].cat.name)} is ${list[0].age} year${list[0].age === 1 ? '' : 's'} old today` : `${list.length === 2 ? 'Two' : list.length} birthdays on the same day`}. Give ${one ? h(list[0].cat.name) : 'them'} some extra cuddles today!</p>
      <div class="row-end"><button class="btn ghost" id="bday-more">More confetti!</button><button class="btn primary" data-close>Hooray!</button></div>
    </div>`, {
    cls: 'bday-modal',
    onClose: () => list.forEach(({ cat }, i) => later(300 + i * 400, () => { const a = actorOf(cat.id); if (a) { a.setMood('happy'); a.say('mrrrow!', 2200); a.fx(HEART, 'heart', 3); } })),
  });
  m.querySelector('#bday-more').onclick = () => confetti(110);
}

// ---------------------------------------------------------------------------
// Missions, bag and news
// ---------------------------------------------------------------------------
function showMissions() {
  const wk = S.week;
  const start = (wk.number - 1) * 7 + 1;
  modal(`
    <h2>Week ${wk.number} missions</h2>
    <p class="small muted">Days ${start} to ${start + 6}. Each mission pays €${RULES.missionReward}. A new list arrives every week.</p>
    <ul class="missions">${wk.missions.map((m) => {
      const def = missionDef(m.id);
      const prog = Math.min(wk.progress[def.metric] || 0, def.target);
      const needsHarness = def.metric === 'walks' && !S.owned.harness;
      const needsBrush = def.metric === 'brushes' && !S.owned.brush;
      const needsTreats = def.metric === 'treats' && !S.pantry.treats;
      return `<li class="${m.done ? 'done' : ''}">
        <div class="m-head">${m.done ? ICONS.check : ICONS.star}<span>${h(def.text)}</span><b>${prog}/${def.target}</b></div>
        <div class="bar"><i style="width:${(prog / def.target) * 100}%"></i></div>
        ${needsHarness ? '<small>Needs a harness &amp; leash from the supermarket.</small>' : ''}
        ${needsBrush ? '<small>Needs a grooming brush from the supermarket.</small>' : ''}
        ${needsTreats ? '<small>Needs treats from the supermarket.</small>' : ''}
      </li>`;
    }).join('')}</ul>
    <div class="row-end"><button class="btn primary" data-close>Close</button></div>`);
}

function catCard(cat) {
  const daysToBirthday = RULES.daysPerYear - cat.ageDays;
  return `<div class="cat-card">
      <div class="cat-card-art">${catSVG(cat, cat.sick ? 'sick' : 'calm', `b${cat.id}`)}</div>
      <dl>
        <dt>Name</dt><dd>${h(cat.name)}</dd>
        <dt>Age</dt><dd>${ageLabel(cat)} · next birthday in ${daysToBirthday} day${daysToBirthday === 1 ? '' : 's'}</dd>
        <dt>Race</dt><dd>${raceLabel(cat)}</dd>
        <dt>Personality</dt><dd>${PERSONALITIES[cat.personality].label}</dd>
        ${cat.sick ? `<dt>Health</dt><dd class="sick-tag">Sick: ${h(ILLNESSES[cat.sick].hint)}</dd>` : ''}
        ${cat.vetDone ? `<dt>Scars</dt><dd>${cat.hidden.scars ? h(cat.hidden.scars) : 'None'}</dd>
        <dt>Sick risk</dt><dd>${cap(cat.hidden.sickRisk)}</dd>
        <dt>Next vet visit</dt><dd>Day ${cat.nextVetDay}</dd>` : '<dt>Vet</dt><dd>Not examined yet</dd>'}
        <dt>Tricks</dt><dd>${cat.tricks.length ? listJoin(cat.tricks) : 'None yet'}</dd>
      </dl>
    </div>`;
}

function showBag() {
  const foods = Object.entries(S.pantry.foods).filter(([, n]) => n > 0);
  const m = modal(`
    <h2>Your bag</h2>
    ${S.cats.map(catCard).join('')}
    ${paperHTML()}
    <h3>Supplies</h3>
    <ul class="supplies">
      ${foods.length ? foods.map(([id, n]) => `<li>${h(itemById(id).name)}: ${n} meal${n === 1 ? '' : 's'}</li>`).join('') : '<li>No cat food</li>'}
      <li>Treats: ${S.pantry.treats}</li>
      ${S.pantry.catnip ? `<li>Catnip: ${S.pantry.catnip}</li>` : ''}
      ${S.owned.brush ? '<li>Grooming brush</li>' : ''}
      ${S.owned.harness ? '<li>Harness &amp; leash</li>' : ''}
      ${S.home.furniture.map((id) => `<li>${h(itemById(id).name)}</li>`).join('')}
      ${S.bag.length ? `<li>Not put down yet: ${listJoin(S.bag.map((id) => itemById(id).name))}</li>` : ''}
    </ul>
    <div class="row-between">
      <button class="btn ghost danger" id="new-game">New game</button>
      <span><button class="btn" id="bag-build">Build a room</button> <button class="btn" id="bag-look">Change your look</button> <button class="btn primary" data-close>Close</button></span>
    </div>`);
  m.querySelector('#bag-look').onclick = () => { closeModal(); showLook(); };
  m.querySelector('#bag-build').onclick = () => { closeModal(); showBuild(); };
  m.querySelector('#new-game').onclick = () => {
    const c = modal(`<h2>Start a new game?</h2><p>This deletes your progress with ${listJoin(S.cats.map((x) => h(x.name)))}.</p>
      <div class="row-end"><button class="btn ghost" data-close>Cancel</button><button class="btn primary danger" id="confirm-new">Start over</button></div>`);
    c.querySelector('#confirm-new').onclick = () => {
      clearSave();
      S = newState();
      lastMoney = null;
      closeModal();
      intro();
    };
  };
}

// Change how you look: hair, skin and clothes. The default is a girl.
// ---------------------------------------------------------------------------
// House upgrades: build a new room to fit one more cat. You help the builder
// by hammering in the nails; then the scaffolding comes down.
// ---------------------------------------------------------------------------
const NAILS = 8;
const NAIL_SPOTS = [[150, 110], [300, 210], [170, 330], [420, 90], [610, 120], [820, 200], [700, 330], [880, 360]];
const BUILDER_LOOK = { hair: 'short', hairColor: '#4a2e1f', skin: '#c18a5e', face: 'grin', topStyle: 'tee', top: '#f2a541', bottom: 'overalls', bottomColor: '#4a6fa5', shoes: 'boots', shoeColor: '#6b4226', hat: 'hardhat' };
let buildNails = { done: 0 };

function houseLine() {
  const cap = capacity(S);
  const more = S.home.rooms.length < HOUSE_ROOMS.length;
  if (S.cats.length < cap) return `<p class="small muted adopt-hint">Room for more cats: visit the cat asylum on the map (${S.cats.length}/${cap}).${more ? ' <button class="linklike" data-act="build">Build a new room</button>' : ''}</p>`;
  if (more && !S.home.building) return `<p class="small muted adopt-hint">Your house is full (${S.cats.length}/${cap} cats). <button class="linklike" data-act="build">Build a new room</button> to fit another cat.</p>`;
  return '';
}

function houseFull() {
  sceneEl.classList.remove('zoomed'); // leaving the cat close-up in the asylum
  const more = S.home.rooms.length < HOUSE_ROOMS.length;
  const m = modal(`<h2>Your house is full</h2>
    <p>Your house fits ${capacity(S)} cats, and you have ${S.cats.length}.${S.home.building ? ' The builders are still working on your new room: go home and help them finish it.' : more ? ' Build a new room to make space for one more cat.' : ` ${RULES.maxCats} cats is the most you can care for.`}</p>
    <div class="row-end"><button class="btn ghost" data-close>OK</button>${more && !S.home.building ? '<button class="btn primary" id="full-build">Build a room</button>' : ''}</div>`);
  m.querySelector('#full-build')?.addEventListener('click', () => { closeModal(); showBuild(); });
}

// A small picture of a room: the real room, scaled down.
const roomPreview = (id) => `<div class="bp-room"><div class="bp-inner">${roomHTML(id, 0)}</div></div>`;

function showBuild() {
  if (S.home.building) {
    const r = HOUSE_ROOMS.find((x) => x.id === S.home.building);
    return toast(`The builders are working on the ${h(r.name.toLowerCase())}. Go home and help them finish it.`);
  }
  const cap = capacity(S);
  const m = modal(`
    <h2>Build a new room</h2>
    <p>Your house fits <b>${cap} cat${cap === 1 ? '' : 's'}</b> and you have ${S.cats.length}. Every new room makes space for one more cat, up to ${RULES.maxCats}. You have ${euro(S.money)}.</p>
    <div class="blueprints">${HOUSE_ROOMS.map((r) => {
      const built = S.home.rooms.includes(r.id);
      return `<div class="blueprint ${built ? 'built' : ''}">
        ${roomPreview(r.id)}
        <div class="bp-text"><h3>${r.name}</h3><p class="small muted">${r.note}</p></div>
        <div class="bp-foot">${built ? '<span class="tag">Built</span>' : `<b>${euro(r.price)}</b><button class="btn small primary" data-build="${r.id}" ${S.money < r.price ? 'disabled' : ''}>Build · +1 cat</button>`}</div>
      </div>`;
    }).join('')}</div>
    <div class="row-end"><button class="btn ghost" data-close>Close</button></div>`, { cls: 'build-modal' });
  const fitPreviews = () => m.querySelectorAll('.bp-room').forEach((el) => { el.firstElementChild.style.transform = `scale(${el.clientWidth / ROOM_W})`; });
  requestAnimationFrame(fitPreviews);
  setTimeout(fitPreviews, 300); // after the modal's opening animation
  m.addEventListener('click', (e) => {
    const b = e.target.closest('[data-build]');
    if (!b) return;
    const r = HOUSE_ROOMS.find((x) => x.id === b.dataset.build);
    if (S.money < r.price) return toast(`You need ${euro(r.price)} but have ${euro(S.money)}.`, 'warn');
    S.money -= r.price;
    S.home.rooms.push(r.id);
    S.home.building = r.id;
    buildNails = { done: 0 };
    save(S);
    closeModal();
    updateChrome();
    if (S.scene === 'home') go('home');
    else toast(`The builders are on their way! Go home to help build the ${h(r.name.toLowerCase())}.`, 'good');
  });
}

function startConstruction() {
  const id = S.home.building;
  const room = ROOM_IDS.indexOf(id);
  const sec = $(`.rm-${id}`);
  if (!id || room < 0 || !sec) return;
  const r = HOUSE_ROOMS.find((x) => x.id === id);
  buildNails = { done: 0 };
  centerOn(at(room, ROOM_W / 2));
  const site = document.createElement('div');
  site.className = 'build-site';
  site.innerHTML = `<div class="bs-blueprint"></div><div class="bs-scaffold">${SCAFFOLD}</div>
    <div class="bs-builder"><div class="bs-hammer">${HAMMER}</div>${ownerSVG(BUILDER_LOOK, 'reach')}</div>
    ${NAIL_SPOTS.map(([x, y], i) => `<button class="bs-nail" data-nail="${i}" style="left:${x}px;top:${y}px" aria-label="Nail ${i + 1}">${NAIL}</button>`).join('')}
    <div class="bs-fx"></div>`;
  sec.appendChild(site);
  const fx = site.querySelector('.bs-fx');
  const builder = site.querySelector('.bs-builder');
  every(2200, () => { builder.classList.remove('bang'); void builder.offsetWidth; builder.classList.add('bang'); });
  site.addEventListener('click', (e) => {
    const nail = e.target.closest('.bs-nail');
    if (!nail || nail.classList.contains('in')) return;
    const x = parseFloat(nail.style.left), y = parseFloat(nail.style.top);
    const hit = document.createElement('div');
    hit.className = 'bs-hit';
    hit.style.left = `${x}px`; hit.style.top = `${y}px`;
    hit.innerHTML = HAMMER;
    fx.appendChild(hit);
    setTimeout(() => hit.remove(), 450);
    burst(fx, x + 30, y + 10, '<b>BANG!</b>', 'bang', 1);
    if (nail.classList.contains('half')) {
      nail.classList.remove('half');
      nail.classList.add('in');
      buildNails.done++;
      const bar = $('#build-bar');
      if (bar) bar.style.width = `${Math.round((buildNails.done / NAILS) * 100)}%`;
      if (buildNails.done >= NAILS) later(500, () => finishConstruction(r, site, room));
    } else nail.classList.add('half');
  });
}

function finishConstruction(r, site, room) {
  site.classList.add('done');
  burst(site.querySelector('.bs-fx'), 500, 300, '<b></b>', 'dust', 9);
  later(1300, () => {
    site.remove();
    S.home.building = null;
    save(S);
    confetti(90);
    const cap = capacity(S);
    const msg = `The ${r.name.toLowerCase()} is ready! Your house now fits ${cap} cats.`;
    toast(`${h(msg)}`, 'good');
    notify(S, msg, 'info');
    renderHomePanel();
    updateChrome();
    actors.forEach((a, i) => later(400 + i * 500, () => { if (Date.now() > a.busyUntil && !a.cat.sick) a.investigate(at(room, 260 + i * 160)); }));
  });
}

// The look editor: tabs of picture choices and colour swatches, with a live preview.
const LOOK_TABS = [
  ['hair', 'Hair', [['hair', 'Style', 'head'], ['hairColor', 'Colour']]],
  ['face', 'Face', [['skin', 'Skin'], ['face', 'Face', 'head'], ['glasses', 'Glasses', 'head']]],
  ['top', 'Top', [['topStyle', 'Style', 'top'], ['pattern', 'Pattern', 'top'], ['top', 'Colour']]],
  ['bottom', 'Bottom', [['bottom', 'Style', 'bottom'], ['bottomColor', 'Colour']]],
  ['shoes', 'Shoes', [['shoes', 'Style', 'shoes'], ['shoeColor', 'Colour']]],
  ['extras', 'Extras', [['hat', 'Hats and hair things', 'head'], ['accent', 'Accent colour (bows, hats, hair ties, prints)']]],
];
function randomLook() {
  const O = OWNER_OPTIONS;
  const one = (k) => { const v = pick(O[k]); return Array.isArray(v) ? v[0] : v; };
  const look = Object.fromEntries(Object.keys(OWNER_DEFAULT).map((k) => [k, one(k)]));
  if (chance(0.6)) look.glasses = 'none';
  if (chance(0.45)) look.hat = 'none';
  if (chance(0.4)) look.pattern = 'plain';
  return look;
}
function showLook() {
  const look = { ...OWNER_DEFAULT, ...S.owner };
  let tab = 'hair';
  const swatchRow = (key, label) => {
    const list = OWNER_OPTIONS[key];
    const custom = !list.includes(look[key]);
    return `<div class="look-row"><span>${label}</span><div class="swatches">${list.map((c) => `<button class="swatch ${look[key] === c ? 'on' : ''}" data-k="${key}" data-v="${c}" style="--c:${c}" aria-label="Colour ${c}"></button>`).join('')}
      <label class="swatch custom ${custom ? 'on' : ''}" style="--c:${custom ? look[key] : '#fff'}" title="Pick any colour"><input type="color" data-color="${key}" value="${look[key]}" aria-label="${label}: any colour"><span>+</span></label></div></div>`;
  };
  const thumbRow = (key, label, view) => `<div class="look-row"><span>${label}</span><div class="look-thumbs">${OWNER_OPTIONS[key].map(([v, l]) => `
      <button class="look-thumb ${look[key] === v ? 'on' : ''}" data-k="${key}" data-v="${v}" aria-pressed="${look[key] === v}"><span class="lt-pic">${ownerSVG({ ...look, [key]: v }, 'stand', view)}</span><small>${l}</small></button>`).join('')}</div></div>`;
  const tabBody = () => {
    const [, , rows] = LOOK_TABS.find(([k]) => k === tab);
    const note = tab === 'bottom' && look.topStyle === 'dress' ? '<p class="small muted look-note">You are wearing a dress. Pick another top to show these.</p>' : '';
    return note + rows.map(([key, label, view]) => (view ? thumbRow(key, label, view) : swatchRow(key, label))).join('');
  };
  const m = modal(`
    <h2>Your look</h2>
    <div class="look">
      <div class="look-preview" id="look-preview">${ownerSVG(look, 'wave')}</div>
      <div class="look-side">
        <div class="look-tabs" role="tablist">${LOOK_TABS.map(([k, l]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="look-controls" id="look-controls">${tabBody()}</div>
      </div>
    </div>
    <div class="row-between look-actions"><span><button class="btn ghost" id="look-random">Surprise me</button> <button class="btn ghost" id="look-reset">Default</button></span><span><button class="btn ghost" data-close>Cancel</button> <button class="btn primary" id="look-ok">Save</button></span></div>`, { cls: 'look-modal' });
  const controls = m.querySelector('#look-controls');
  const redraw = (keepScroll = true) => {
    const y = controls.scrollTop;
    m.querySelector('#look-preview').innerHTML = ownerSVG(look, 'wave');
    controls.innerHTML = tabBody();
    m.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    if (keepScroll) controls.scrollTop = y;
  };
  m.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; redraw(false); return; }
    const b = e.target.closest('[data-k]');
    if (b) { look[b.dataset.k] = b.dataset.v; redraw(); }
  });
  m.addEventListener('input', (e) => {
    const k = e.target.dataset.color;
    if (!k) return;
    look[k] = e.target.value;
    m.querySelector('#look-preview').innerHTML = ownerSVG(look, 'wave');
    const lab = e.target.closest('.swatch');
    lab.style.setProperty('--c', e.target.value);
    lab.parentElement.querySelectorAll('.swatch').forEach((x) => x.classList.toggle('on', x === lab));
  });
  m.addEventListener('change', (e) => { if (e.target.dataset.color) redraw(); });
  m.querySelector('#look-random').onclick = () => { Object.assign(look, randomLook()); redraw(); };
  m.querySelector('#look-reset').onclick = () => { Object.assign(look, OWNER_DEFAULT); redraw(); };
  m.querySelector('#look-ok').onclick = () => {
    S.owner = { ...look };
    save(S);
    closeModal();
    updateChrome();
    toast('New look saved!', 'good');
  };
}

function showNews() {
  S.unread = 0;
  save(S);
  updateChrome();
  modal(`
    <h2>News</h2>
    <ul class="news">${S.notifications.length ? S.notifications.map((n) => `<li class="k-${n.kind}"><small>Day ${n.day}</small>${h(n.text)}</li>`).join('') : '<li>Nothing yet.</li>'}</ul>
    <div class="row-end"><button class="btn primary" data-close>Close</button></div>`);
}

// ---------------------------------------------------------------------------
// PWA
// ---------------------------------------------------------------------------
function registerServiceWorker() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

// Debug hook for testing in the browser console.
window.__gameOfCat = { get state() { return S; }, go, save: () => save(S), cur, actors: () => actors };

boot();
