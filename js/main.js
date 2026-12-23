// Kocie dni: scenes, UI and player actions.
import { RULES, BREEDS, COATS, PERSONALITIES, SHOP_ITEMS, TRICKS, trickByName, itemById, NAMES, ILLNESSES, VET_TOOLS, CHECKUP_TOOLS, CLOCK, MEALS, TIME_COST, OWNER_OPTIONS, OWNER_DEFAULT, OWNER_DRESSES, HOUSE_ROOMS, PLAY_TOYS_PRICE } from './data.js';
import { catSVG, catWalkSVG, ageLabel, shortAge, raceLabel, moodFor, generateCat, designCat, dreamCoats, DREAM_EYES, DREAM_SIZES } from './cats.js';
import {
  ICONS, itemSVG, SOFA, PLANT, SHELF, VASE, SHARDS, WINDOW, bowlSVG, VET, BUILDINGS, LEASH_PERSON, COUNTER, UPPER_CABINETS, TABLE, FRIDGE,
  BIGBED, BOX, WARDROBE, FRAME, frameSVG, windowSVG, FLOOR_LAMP, WALL_CLOCK, PENDANT, STRING_LIGHTS, TREE, POND, MAP_ART,
  FURNITURE, TOOLS, SIGNALS, BROOM, JUG, PUDDLE, TREAT, KIBBLE, CARRIER, CARRIER_BARS,
  ownerSVG, ANGER, BROKEN_HEART, CLOCK_ICON, SCOOP, BATHTUB, SINK, MIRROR, PAPER, PAPER_TRAIL, litterSVG, WASHER, TOWELS,
  FENCE, GATE, GARDEN_TREE, FLOWER_BED, BIRDBATH, PATIO,
  BUNTING, CLIMB_WALL, BALL_PIT, CAT_WHEEL, DANGLE_TOY, TOY_CRATE, ROBOT_MOUSE, FERN, DAYBED, FEEDER, LEMON_TREE, ROUND_WINDOW, BEAM, LADDER, TRUNK, ATTIC_BOXES, CUSHIONS,
  BOOKSHELF, FIREPLACE, ARMCHAIR, GLOBE, SCAFFOLD, HAMMER, NAIL, CAKE, PARTY_HAT,
} from './art.js';
import { newState, load, save, clearSave, notify, willing, startWeek, missionDef, track, advanceDay, adoptCat, makeSick, clockStr, mealAt, nextMeal, mealsFor, due, runAway, capacity, selfPlay } from './state.js';
import { $, sceneEl, modalRoot, modal, closeModal, toast, systemNotify, every, later, runCleanup, onCleanup, burst, wait, confetti } from './ui.js';
import { trainTrick, playSession, strokeSession, medicineGame, vetTool, vetTreat } from './minigames.js';
import { renderLake } from './lake.js';
import { renderTown, TOWN_PLACES } from './town.js';
import { applySeason, weatherHTML, season } from './season.js';
import { t, catP, sx, plural, pn, getLang, setLang, LANGS, applyStatic } from './i18n.js';
import { pick, chance, clamp, euro, escapeHtml as h, todayStr, daysBetween, cap, listJoin, rand, randInt } from './util.js';

let S = null;
// The selected cat: the one the panel, the object menu and care actions apply to.
const cur = () => S.cats.find((c) => c.id === S.sel) || S.cats[0] || null;
const catById = (id) => S.cats.find((c) => c.id === id);
const select = (id) => { S.sel = id; save(S); };
const firstCat = () => S.cats[0];
const HEART = `<span class="fx-heart">${ICONS.heart}</span>`;
const needsCare = (c) => !c.away && ((!c.daily.played && !selfPlay(S)) || due(S, c, 'food') || due(S, c, 'water'));
const home = () => S.cats.filter((c) => !c.away);
const needsVet = (c) => c.sick || !c.vetDone || (c.nextVetDay && c.nextVetDay <= S.day && c.lastVetDay !== S.day);
// Morning messages about sickness or the vet, in English or Polish.
const URGENT = /vet|unwell|sick|Emergency|weterynarz|chor|źle się czuje|Na pomoc|nagły|pilne/i;

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
function boot() {
  S = load() || newState();
  updateLayout();
  window.addEventListener('resize', updateLayout);
  applyStatic();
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

// On a phone the house, the lake and the vet stay on screen while you tap the buttons
// (styles.css reads body[data-phone] and body[data-layout]):
// stack: held upright, the picture on top and only the panel under it scrolls;
// side: on its side, the picture on the left and the panel on the right;
// scroll: tablets, desktops and very small phones keep the page that scrolls as a whole.
function updateLayout() {
  const w = window.innerWidth, h = window.innerHeight;
  // A phone: a touch screen less than 600px on its short side.
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(w, h) < 600;
  const layout = !phone ? 'scroll' : w >= 600 && w / h >= 1.25 ? 'side' : h >= 520 ? 'stack' : 'scroll';
  if (document.body.dataset.layout !== layout) document.body.dataset.layout = layout;
  if (document.body.hasAttribute('data-phone') !== phone) document.body.toggleAttribute('data-phone', phone);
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
      if (missed.length) toast(t('{meal} time is over. {names} missed {lmeal}.', { meal: t(m.name), lmeal: t(m.name).toLowerCase(), m: m.name, names: listJoin(missed.map((c) => h(c.name))), count: missed.length }), 'warn');
    }
    if (t0 < m.from && t1 >= m.from && t1 < m.to) {
      changed = true;
      const who = home().filter((c) => mealsFor(c).includes(i));
      if (who.length) toast(t('{icon} {meal} time! Food and water for {names}.', { icon: ICONS.bell, meal: t(m.name), m: m.name, names: listJoin(who.map((c) => h(c.name))), count: who.length }), 'good');
    }
  });
  if (t0 < CLOCK.bedtime && t1 >= CLOCK.bedtime) { changed = true; toast(t("It's {time}: time for bed. Tap Sleep when you're done.", { time: clockStr(CLOCK.bedtime) })); }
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
  const wk = t('Day {day} · Week {week}', { day: S.day, week: Math.floor((S.day - 1) / 7) + 1 });
  if (S.phase !== 'free') { el.textContent = wk; return; }
  const i = mealAt(S.clock);
  const part = i >= 0 ? t(MEALS[i].name) : S.clock >= CLOCK.bedtime ? t('Bedtime') : '';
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
  // advanceDay pays the same salary message every day (see state.js).
  const paid = t('Your job paid {money}.', { money: euro(RULES.dailyIncome) });
  const isPay = (m) => m === paid || m.startsWith('Your job paid');
  const salary = msgs.filter(isPay).length;
  const rest = [...new Set(msgs.filter((m) => !isPay(m)))];
  const out = [t('{count} days passed while you were away.', { count: n }), t('Your job paid {money}.', { money: euro(salary * RULES.dailyIncome) }), ...rest.slice(-8)];
  const urgent = rest.filter((m) => URGENT.test(m));
  if (urgent.length) systemNotify(urgent[urgent.length - 1]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene switching and chrome (HUD, nav, objective)
// ---------------------------------------------------------------------------
const SCENES = { asylum: renderAsylum, map: renderMap, vet: renderVet, shop: renderShop, home: renderHome, lake: () => renderLake({ S, go, carryHome, updateChrome }),
  ...Object.fromEntries(Object.keys(TOWN_PLACES).map((k) => [k, () => renderTown({ S, go, passTime, updateChrome }, k)])) };

function go(name) {
  runCleanup();
  closeModal();
  S.scene = name;
  save(S);
  sceneEl.className = `scene scene-${name}`;
  sceneEl.innerHTML = '';
  applySeason();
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
  const more = S.cats.length > 1 ? ` · ${t('+{count} more', { count: S.cats.length - 1 })}` : '';
  $('#hud-cat').innerHTML = cat
    ? `${h(cat.name)} · ${shortAge(cat)}${cat.sick ? ` · <span class="sick-tag">${t('sick', catP(cat))}</span>` : ''}${cat.away ? ` · <span class="sick-tag">${t('ran away', catP(cat))}</span>` : ''}${more}`
    : t('No cat yet');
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
    case 'asylum': return t('Walk past the cages and click a cat to meet it.');
    case 'toVet': return S.scene === 'vet' ? t('Help the vet examine {n}.', catP(c)) : t('Take {n} to the vet. Pick the vet on the map.', catP(c));
    case 'toHome': return t('Take {n} home.', catP(c));
    case 'toShop': return S.scene === 'shop' ? t('Buy food, a cat bed and a toy, then pay.') : t('Leave {n} at home and go to the supermarket.', catP(c));
    case 'unpack': return S.scene === 'home' ? t('Put down your stuff.') : t('Go home and put down your stuff.');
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
        return `<span class="obj-label">${n}</span><button class="chip warn" data-lake>${t('{n} ran away to the lake: go and find {n}', catP(c))}</button>`;
      }
      let extra = '';
      const nx = nextMeal(S.clock);
      if (mealAt(S.clock) < 0 && nx >= 0) extra += `<span class="chip soft">${t('{meal} at {time}', { meal: t(MEALS[nx].name), time: clockStr(MEALS[nx].from) })}</span>`;
      const gone = S.cats.filter((x) => x.away && x !== c);
      if (gone.length) extra += `<button class="chip warn" data-lake>${t('{names} ran away', catP(gone[0], { names: listJoin(gone.map((x) => h(x.name))), count: gone.length }))}</button>`;
      if (c.sick) extra += `<button class="chip warn" data-vet="${c.id}">${t('{n} is sick: go to the vet', catP(c))}</button>`;
      else if (c.meds && !d.medsGiven) extra += `<span class="chip warn">${t('Medicine')}</span>`;
      else if (!c.vetDone) extra += `<button class="chip warn" data-vet="${c.id}">${t('First vet check-up')}</button>`;
      else if (c.nextVetDay && c.nextVetDay <= S.day && c.lastVetDay !== S.day) extra += `<button class="chip warn" data-vet="${c.id}">${t('Vet check-up due')}</button>`;
      const others = S.cats.filter((x) => x !== c && (x.sick || needsCare(x)));
      if (others.length) extra += `<span class="chip warn soft">${t('{names} needs you too', { names: listJoin(others.map((x) => h(x.name))), count: others.length })}</span>`;
      return `<span class="obj-label">${S.cats.length > 1 ? n : t('Today')}</span>${chip(d.played > 0 || selfPlay(S), d.played ? `${t('Play')} ×${d.played}` : selfPlay(S) ? t('Play: robot mouse') : t('Play'))}${meal('food', t('Food'))}${meal('water', t('Water'))}${extra}`;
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
      if (S.phase === 'asylum') return toast(t('Choose a cat first.'));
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
    <div class="mist-title"><h1>Kocie dni</h1><p>${t('Tap to begin')}</p></div>
    ${langSwitch()}`;
  $('#app').appendChild(mist);
  let done = false;
  const unravel = () => {
    if (done) return;
    done = true;
    mist.classList.add('unravel');
    setTimeout(() => { mist.remove(); updateChrome(); }, 3600);
  };
  mist.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]');
    if (b) { e.stopPropagation(); changeLang(b.dataset.lang); clearTimeout(timer); mist.remove(); intro(); return; }
    unravel();
  });
  const timer = setTimeout(unravel, 4000);
}

// Language buttons (intro screen and the Bag).
function langSwitch() {
  return `<div class="lang-switch" role="group" aria-label="${t('Language')}">${Object.entries(LANGS).map(([k, label]) =>
    `<button class="lang-btn${k === getLang() ? ' on' : ''}" data-lang="${k}" aria-pressed="${k === getLang()}">${label}</button>`).join('')}</div>`;
}

function changeLang(l) {
  if (l === getLang()) return;
  setLang(l);
  if (S.scene !== 'intro') go(S.scene);
}

// ---------------------------------------------------------------------------
// Cat asylum
// ---------------------------------------------------------------------------
function renderAsylum() {
  for (const c of S.shelter) c.mood = moodFor(c);
  const visiting = S.phase === 'free';
  sceneEl.innerHTML = `
    <div class="asylum">
      <div class="asylum-sign">${t('Cat Asylum')}</div>
      ${visiting ? `<p class="asylum-note">${t('You have {count} cats.', { count: S.cats.length })} ${t('Your house fits {cap}', { cap: capacity(S) })}${S.home.rooms.length < HOUSE_ROOMS.length ? ` (${t('build rooms at home to fit more')})` : ''}. ${t('{count} cats are waiting for a home.', { count: S.shelter.length })}</p>` : ''}
      <div class="corridor-wrap">
        <button class="walk walk-left" aria-label="${t('Walk left')}">${ICONS.back}</button>
        <div class="corridor" id="corridor">${visiting ? dreamCageHTML() : ''}${S.shelter.length ? S.shelter.map(cageHTML).join('') : `<p class="empty-cages">${t('All the cages are empty today. New cats arrive every few days.')}</p>`}</div>
        <button class="walk walk-right" aria-label="${t('Walk right')}">${ICONS.fwd}</button>
      </div>
      <p class="hint">${t('Scroll or use the arrows to walk past the cages. Click a cat to meet it.')}</p>
      ${visiting ? `<div class="row-center asylum-btns">${S.cats.length ? `<button class="btn ghost" id="give-back">${t('Bring a cat back')}</button>` : ''}<button class="btn primary" data-map>${t('Back to the map')}</button></div>` : ''}
    </div>`;
  const corridor = $('#corridor');
  $('.walk-left').onclick = () => corridor.scrollBy({ left: -260, behavior: 'smooth' });
  $('.walk-right').onclick = () => corridor.scrollBy({ left: 260, behavior: 'smooth' });
  const back = sceneEl.querySelector('[data-map]');
  if (back) back.onclick = () => go('map');
  const giveBack = $('#give-back');
  if (giveBack) giveBack.onclick = chooseReturn;
  corridor.addEventListener('click', (e) => {
    const cage = e.target.closest('.cage');
    if (!cage) return;
    if (cage.id === 'dream-cage') return dreamCat();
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

// Bring a cat back to the asylum. Your last cat has to stay: adopt another one first.
function chooseReturn() {
  const only = S.cats.length === 1;
  const m = modal(`<h2>${t('Bring a cat back')}</h2>
    <p>${t('Which cat should go back to the cat asylum? The keepers will look after it and find it a new family.')}</p>
    <div class="return-cats">${S.cats.map((c) => {
      const why = c.away ? t('{n} is at the lake', catP(c)) : only ? t('your only cat', catP(c)) : '';
      return `<button class="return-cat" data-id="${c.id}" ${why ? 'disabled' : ''}><span style="--s:${c.size}">${catSVG(c, c.sick ? 'sick' : 'calm', `r${c.id}`)}</span><b>${h(c.name)}</b>${why ? `<small>${why}</small>` : ''}</button>`;
    }).join('')}</div>
    ${only ? `<p class="small muted">${t('{n} is your only cat. Adopt another cat first if you want to bring {n} back.', catP(S.cats[0]))}</p>` : ''}
    <div class="row-end"><button class="btn primary" data-close>${t('Cancel')}</button></div>`, { cls: 'return-modal' });
  m.querySelector('.return-cats').addEventListener('click', (e) => {
    const b = e.target.closest('.return-cat');
    if (!b || b.disabled) return;
    const cat = S.cats.find((c) => String(c.id) === b.dataset.id);
    if (cat) confirmReturn(cat);
  });
}

function confirmReturn(cat) {
  const days = Math.max(0, S.day - (cat.adoptedDay || 1));
  const m = modal(`<h2>${t('Bring {n} back?', catP(cat))}</h2>
    <div class="return-pic">${catSVG(cat, 'sick', 'rq')}</div>
    <p>${days ? t('{n} has lived with you for {count} days.', catP(cat, { count: days })) : t('{n} only came to live with you today.', catP(cat))}
    ${t('At the cat asylum {n} gets a warm cage, food and a vet, and waits for a new family. You do not get the money back, but you can adopt {n} again later.', catP(cat))}</p>
    <div class="row-end"><button class="btn ghost" id="rt-back">${t('Bring {n} back', catP(cat))}</button><button class="btn primary" data-close>${t('{n} stays at home', catP(cat))}</button></div>`, { cls: 'return-modal' });
  m.querySelector('#rt-back').onclick = () => returnCat(cat);
}

function returnCat(cat) {
  S.cats = S.cats.filter((c) => c.id !== cat.id);
  const back = { ...cat, returned: S.day, mood: 'calm' };
  back.price = Math.min(back.price || 0, RULES.maxCatPrice);
  delete back.daily;
  delete back.away;
  S.shelter.unshift(back);
  if (S.sel === cat.id) S.sel = S.cats[0] ? S.cats[0].id : null;
  if (S.vetFor === cat.id) S.vetFor = null;
  notify(S, t('{n} went back to the cat asylum.', catP(cat, { n: cat.name })), 'info');
  save(S);
  go('asylum');
  toast(t('{n} is back at the cat asylum. The keepers will take good care of {n}.', catP(cat)), 'info');
  const cage = $(`.cage[data-id="${cat.id}"]`);
  if (cage) { cage.classList.add('just-back'); cage.scrollIntoView({ inline: 'center', block: 'nearest' }); }
}

// ---------------------------------------------------------------------------
// Dream cat: pay the asylum to find a cat exactly as you want it.
// ---------------------------------------------------------------------------
const DREAM_DEFAULT = { breed: 'Mixed', coat: 'tabbyGinger', eyes: '#9bc53d', sex: 'f', ageYears: 0, size: 'average', personality: 'sweet' };
const DREAM_TABS = [['breed', 'Breed'], ['coat', 'Colours'], ['body', 'Age and sex'], ['personality', 'Personality']];
const PERSONALITY_MOOD = { aggressive: 'hiss', sweet: 'purr', shy: 'calm', brave: 'calm', playful: 'happy', lazy: 'sleep', curious: 'happy' };

function dreamCageHTML() {
  const sil = designCat({ id: 0 }, { ...DREAM_DEFAULT, ageYears: 3 });
  return `
    <button class="cage dream-cage" id="dream-cage" aria-label="${t('Dream cat')}">
      <div class="cage-inner">
        <div class="dream-sign">${t('Dream cat')}</div>
        <div class="cage-cat dream-sil" style="--s:1">${catSVG(sil, 'calm', 'ds')}</div>
        <b class="dream-q">?</b><i class="dream-star s1">✦</i><i class="dream-star s2">✦</i><i class="dream-star s3">✦</i>
      </div>
      <div class="plate">${euro(RULES.dreamCatPrice)}</div>
    </button>`;
}

function dreamCat() {
  if (S.cats.length >= capacity(S)) return houseFull();
  const used = new Set([...S.shelter, ...S.cats].map((c) => c.name).filter(Boolean));
  const base = generateCat(used);
  const o = { ...DREAM_DEFAULT };
  const price = RULES.dreamCatPrice;
  let tab = 'breed';
  const make = (over = {}) => designCat(base, { ...o, ...over });
  const thumb = (k, v, label, cat, mood, i) => `<button class="look-thumb ${o[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}" aria-pressed="${o[k] === v}"><span class="lt-pic">${catSVG(cat, mood, `d${k}${i}`)}</span><small>${label}</small></button>`;
  const chips = (k, list) => `<div class="dream-chips">${list.map(([v, label]) => `<button class="${o[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}" aria-pressed="${o[k] === v}">${label}</button>`).join('')}</div>`;
  const row = (label, body) => `<div class="look-row"><span>${label}</span>${body}</div>`;
  const body = () => {
    if (tab === 'breed') {
      return row(t('Breed'), `<div class="look-thumbs">${Object.keys(BREEDS).map((b, i) => {
        const coats = dreamCoats(b);
        return thumb('breed', b, h(t(b)), make({ breed: b, coat: coats.includes(o.coat) ? o.coat : coats[0] }), 'calm', i);
      }).join('')}</div>`);
    }
    if (tab === 'coat') {
      return row(t('Coat'), `<div class="look-thumbs">${dreamCoats(o.breed).map((c, i) => thumb('coat', c, h(t(COATS[c].label)), make({ coat: c }), 'calm', i)).join('')}</div>`)
        + row(t('Eyes'), `<div class="swatches">${DREAM_EYES.map(([v, label]) => `<button class="swatch ${v === 'odd' ? 'odd' : ''} ${o.eyes === v ? 'on' : ''}" data-k="eyes" data-v="${v}" style="--c:${v}" title="${t(label)}" aria-label="${t(label)}"></button>`).join('')}</div>`);
    }
    if (tab === 'body') {
      return row(t('Sex'), chips('sex', [['f', `♀ ${t('Female')}`], ['m', `♂ ${t('Male')}`]]))
        + row(t('Age'), `<div class="dream-age"><input type="range" id="dream-age" min="0" max="14" step="1" value="${o.ageYears}" aria-label="${t('Age')}"><b id="dream-age-l">${ageLabel(make())}</b></div>`)
        + row(t('Size'), chips('size', DREAM_SIZES.map(([v, label]) => [v, t(label)])));
    }
    const cat = make();
    return row(t('Personality'), `<div class="look-thumbs">${Object.keys(PERSONALITIES).map((k, i) => thumb('personality', k, t(PERSONALITIES[k].label, catP(cat)), make({ personality: k }), PERSONALITY_MOOD[k], i)).join('')}</div>`);
  };
  const preview = () => {
    const cat = make();
    return `<div class="dream-pic" style="--s:${cat.size}">${catSVG(cat, 'happy', 'dp')}</div>
      <p class="dream-cap">${raceLabel(cat)}<br>${ageLabel(cat)} · ${cat.sex === 'f' ? '♀' : '♂'} · ${t(PERSONALITIES[cat.personality].label, catP(cat))}</p>`;
  };
  const m = modal(`
    <h2>${t('Your dream cat')}</h2>
    <p class="small muted">${t('Tell the keepers about your dream cat, and they will find it for you in cat asylums all over the country.')}</p>
    <div class="look">
      <div class="look-preview dream-preview" id="dream-preview">${preview()}</div>
      <div class="look-side">
        <div class="look-tabs" role="tablist">${DREAM_TABS.map(([k, l]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}">${t(l)}</button>`).join('')}</div>
        <div class="look-controls" id="dream-controls">${body()}</div>
      </div>
    </div>
    <div class="name-row dream-name">
      <input id="dream-name" maxlength="16" placeholder="${pick(NAMES)}" autocomplete="off" aria-label="${t('Name')}">
      <button class="btn ghost" id="dream-dice">${t('Suggest')}</button>
    </div>
    <div class="row-between look-actions">
      <span class="dream-price">${t('Price: {price}', { price: euro(price) })}<small>${t('You have {money}', { money: euro(S.money) })}</small></span>
      <span><button class="btn ghost" data-close>${t('Back')}</button> <button class="btn primary" id="dream-ok">${t('Adopt for {price}', { price: euro(price) })}</button></span>
    </div>`, { cls: 'look-modal dream-modal' });
  const controls = m.querySelector('#dream-controls');
  const redraw = (keepScroll = true) => {
    const y = controls.scrollTop;
    m.querySelector('#dream-preview').innerHTML = preview();
    controls.innerHTML = body();
    m.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    if (keepScroll) controls.scrollTop = y;
  };
  m.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tab]');
    if (tb) { tab = tb.dataset.tab; redraw(false); return; }
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const k = b.dataset.k, v = b.dataset.v;
    o[k] = v;
    if (k === 'breed') {
      const coats = dreamCoats(v);
      if (!coats.includes(o.coat)) o.coat = coats[0];
      if (BREEDS[v].eyes) o.eyes = BREEDS[v].eyes[0];
    }
    redraw();
  });
  m.addEventListener('input', (e) => {
    if (e.target.id !== 'dream-age') return;
    o.ageYears = +e.target.value;
    m.querySelector('#dream-preview').innerHTML = preview();
    m.querySelector('#dream-age-l').textContent = ageLabel(make());
  });
  const input = m.querySelector('#dream-name');
  m.querySelector('#dream-dice').onclick = () => { input.value = pick(NAMES); };
  m.querySelector('#dream-ok').onclick = () => {
    if (S.money < price) return toast(t('You need {price} but have {money}.', { price: euro(price), money: euro(S.money) }), 'warn');
    if (S.cats.length >= capacity(S)) return houseFull();
    const name = input.value.trim().slice(0, 16) || input.placeholder;
    const c = adoptCat(S, make(), name);
    notify(S, t('You adopted {n}, your dream cat.', catP(c, { n: name })), 'good');
    save(S);
    closeModal();
    toast(t('The keepers found <b>{n}</b>, your dream cat! {n} is coming home with you.', catP(c)), 'good');
    confetti(80);
    arriving = c.id;
    go('home');
  };
}

function moodText(mood) {
  return mood === 'hiss' ? t('Hsss!') : mood === 'purr' ? t('prrr…') : '';
}

function cageHTML(cat) {
  return `
    <button class="cage" data-id="${cat.id}" aria-label="${cat.name ? t('Meet {n}', catP(cat)) : t('Meet an unnamed cat')}">
      <div class="cage-inner">
        <div class="mood-bubble ${cat.mood}">${moodText(cat.mood)}</div>
        <div class="cage-cat" style="--s:${cat.size}">${catSVG(cat, cat.mood, 'c')}</div>
        <div class="bars"></div>
      </div>
      <div class="plate">${cat.name ? h(cat.name) : `<i>${t('No name yet')}</i>`}${cat.returned ? ` <span class="was-mine" title="${t('{n} used to live with you.', catP(cat))}">♥</span>` : ''}</div>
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
      <div class="bubble b1"><small>${t('Age')}</small><b>${ageLabel(cat)}</b></div>
      <div class="bubble b2"><small>${t('Name')}</small><b>${cat.name ? h(cat.name) : t('Unnamed')}</b></div>
      <div class="bubble b1 b-sex" style="top:calc(50% - 30px);animation-delay:.95s"><small>${t('Sex')}</small><b>${cat.sex === 'f' ? `♀ ${t('Female')}` : `♂ ${t('Male')}`}</b></div>
      <div class="bubble b3"><small>${t('Race')}</small><b>${raceLabel(cat)}</b></div>
      <div class="bubble b4"><small>${t('Personality')}</small><b>${t(p.label, catP(cat))}</b></div>
    </div>
    ${cat.returned ? `<p class="inspect-note">${t('{n} used to live with you.', catP(cat))}</p>` : ''}
    <div class="inspect-foot">
      <button class="btn ghost" data-close>${t('Back')}</button>
      <button class="btn primary" data-adopt>${cat.price ? t('Adopt for {price}', { price: euro(cat.price) }) : t('Adopt for free')}</button>
    </div>`, { cls: 'inspect', onClose: () => sceneEl.classList.remove('zoomed') });
  m.querySelector('[data-adopt]').onclick = () => {
    if (S.cats.length >= capacity(S)) return houseFull();
    if (S.money < cat.price) return toast(t('You need {price} but have {money}.', { price: euro(cat.price), money: euro(S.money) }), 'warn');
    if (cat.name) return confirmAdopt(cat, cat.name);
    askName(cat);
  };
}

function askName(cat) {
  const suggestion = pick(NAMES);
  const m = modal(`
    <h2>${t('Name your cat', catP(cat))}</h2>
    <p>${t("This cat doesn't have a name yet. What will you call them?", catP(cat))}</p>
    <div class="name-row">
      <input id="cat-name" maxlength="16" placeholder="${suggestion}" autocomplete="off">
      <button class="btn ghost" id="dice" title="${t('Suggest a name')}">${t('Suggest')}</button>
    </div>
    <div class="row-end">
      <button class="btn ghost" data-close>${t('Back')}</button>
      <button class="btn primary" id="name-ok">${t('Adopt')}</button>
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
  notify(S, t('You adopted {n}.', catP(c, { n: name })), 'info');
  save(S);
  if (first) {
    toast(t('You adopted <b>{n}</b>! Now take {n} to the vet.', catP(c)), 'good');
    go('map');
  } else {
    toast(t('<b>{n}</b> is coming home with you! Book a first vet check-up soon.', catP(c)), 'good');
    arriving = c.id;
    go('home');
  }
}

// ---------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------
const PLACES = { home: 'Your house', vet: 'Vet', shop: 'Supermarket', asylum: 'Cat asylum', lake: 'Lake', ...TOWN_PLACES };
// Places that open once your first cat has settled in.
const LATER_PLACES = ['asylum', 'lake', ...Object.keys(TOWN_PLACES)];

function lockReason(dest) {
  const c = firstCat();
  const p = c ? catP(c, { n: c.name }) : {};
  if (dest === 'vet' && S.cats.some((x) => x.sick)) return null;
  switch (S.phase) {
    case 'toVet': return dest === 'vet' ? null : t('First, take {n} to the vet.', p);
    case 'toHome': return dest === 'home' ? null : t('Take {n} home first.', p);
    case 'toShop': return dest === 'shop' ? null : t('Go to the supermarket to buy food, a bed and a toy.');
    case 'unpack': return dest === 'home' ? null : t('Go home and put down your stuff first.');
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
  const places = Object.entries(PLACES).filter(([k]) => !LATER_PLACES.includes(k) || asylum);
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
      <div class="map-bits" aria-hidden="true">
        <i class="mb-cottage1">${MAP_ART.cottageBlue}</i><i class="mb-cottage2">${MAP_ART.cottageGreen}</i>
        ${asylum ? '' : `<i class="mb-garden">${MAP_ART.garden}</i><i class="mb-mill" data-poke="mill">${MAP_ART.windmill}</i><i class="mb-swings" data-poke="swings">${MAP_ART.swings}</i>`}
        <i class="mb-bench">${MAP_ART.bench}</i>
        <i class="mb-cat" data-poke="cat">${MAP_ART.cat}</i>
        <i class="mb-car" data-poke="car">${MAP_ART.car}</i>
        ${['#f6b8ca', '#ffd166', '#9fd3f0'].map((c, i) => `<i class="mb-bf mb-bf${i + 1}">${MAP_ART.butterfly(c)}</i>`).join('')}
        <i class="mb-birds">${MAP_ART.birds}</i>
        <i class="mb-balloon" data-poke="balloon"><b>${MAP_ART.balloon}</b></i>
        ${season() === 'winter' ? `<i class="mb-snowman" data-poke="snowman">${MAP_ART.snowman}</i>` : ''}
      </div>
      ${weatherHTML()}
      <h2 class="map-title">${t('Where to?')}</h2>
      ${places.map(([k, label]) => {
        const lock = lockReason(k);
        const alert = k === 'lake' && runaway ? `<i class="place-alert" title="${t('{n} is here', catP(runaway))}">${catSVG(runaway, 'calm', 'map')}</i>`
          : k === 'lake' && S.lake.sos ? `<i class="place-alert sos" title="${t('A message in a bottle!')}">SOS</i>` : '';
        return `<button class="place place-${k} ${TOWN_PLACES[k] ? 'small' : ''} ${lock ? 'locked' : ''} ${alert ? 'has-alert' : ''}" data-dest="${k}">
          ${BUILDINGS[k]}${alert}<span>${lock ? ICONS.lock : ''}${t(label)}</span></button>`;
      }).join('')}
    </div>`;
  const mapEl = sceneEl.querySelector('.map');
  mapEl.addEventListener('click', (e) => {
    const p = e.target.closest('[data-poke]');
    if (p) return pokeMap(mapEl, p);
    const b = e.target.closest('.place');
    if (!b) return;
    const lock = lockReason(b.dataset.dest);
    if (lock) return toast(lock);
    if (b.dataset.dest === 'vet') S.vetFor = (S.cats.find((c) => c.sick && !c.away) || home().find((c) => c.id === S.sel) || home()[0] || cur()).id;
    travel(b.dataset.dest);
  });
}

// The little things on the map react when you tap them.
const MAP_POKES = { cat: ['Meow!', 'Prrr…', 'Mrrr?'], car: ['Beep beep!'], balloon: ['Hello down there!'], mill: ['Whoosh!'], swings: ['Wheee!'], snowman: ['Brrr!', 'Let it snow!'] };
function pokeMap(mapEl, el) {
  if (el.classList.contains('poked')) return;
  const kind = el.dataset.poke;
  el.classList.add('poked');
  const say = document.createElement('b');
  say.className = 'map-say';
  say.textContent = t(pick(MAP_POKES[kind]));
  mapEl.appendChild(say);
  // Above the thing, kept inside the map (below it when there is no room on top).
  const r = el.getBoundingClientRect(), m = mapEl.getBoundingClientRect();
  const half = say.offsetWidth / 2 + 6;
  say.style.left = `${clamp(r.left - m.left + r.width / 2, half, m.width - half)}px`;
  if (r.top - m.top < say.offsetHeight + 12) say.classList.add('below');
  say.style.top = `${say.classList.contains('below') ? r.bottom - m.top : r.top - m.top}px`;
  if (kind === 'cat') burst(mapEl, r.left - m.left + r.width / 2, r.top - m.top + 6, HEART, 'heart', 3);
  setTimeout(() => { el.classList.remove('poked'); say.remove(); }, 1800);
}

// Pops a cat into the carrier and walks to the vet.
function takeToVet(id) {
  const cat = catById(id);
  if (!cat) return;
  if (cat.away) return toast(t("{n} isn't home. Find {n} at the lake first.", catP(cat)), 'warn');
  annoy(cat, 8);
  passTime(TIME_COST.travel);
  select(id);
  S.vetFor = id;
  save(S);
  const tr = document.createElement('div');
  tr.className = 'travel';
  tr.innerHTML = `<div class="travel-row"><div class="travel-owner">${ownerSVG(S.owner, 'reach')}</div><div class="travel-carrier"><div class="tc-back">${CARRIER}</div><div class="tc-cat">${catSVG(cat, cat.sick ? 'sick' : 'calm', 'tr')}</div><div class="tc-bars">${CARRIER_BARS}</div></div></div><p>${t('Off to the vet with {n}…', catP(cat))}</p>`;
  $('#app').appendChild(tr);
  setTimeout(() => { go('vet'); tr.classList.add('out'); }, 1700);
  setTimeout(() => tr.remove(), 2400);
}

// Carries a found cat home in the carrier.
function carryHome(cat) {
  passTime(TIME_COST.travel);
  const tr = document.createElement('div');
  tr.className = 'travel';
  tr.innerHTML = `<div class="travel-row"><div class="travel-owner">${ownerSVG(S.owner, 'reach')}</div><div class="travel-carrier"><div class="tc-back">${CARRIER}</div><div class="tc-cat">${catSVG(cat, 'calm', 'tr')}</div><div class="tc-bars">${CARRIER_BARS}</div></div></div><p>${t('Back home with {n}…', catP(cat))}</p>`;
  $('#app').appendChild(tr);
  arriving = cat.id;
  select(cat.id);
  setTimeout(() => { go('home'); tr.classList.add('out'); }, 1500);
  setTimeout(() => tr.remove(), 2200);
}

// ---------------------------------------------------------------------------
// Vet: help examine the cat with the vet's tools, then do the treatment.
// ---------------------------------------------------------------------------
function renderVet() {
  const atHome = home();
  if (!atHome.length) {
    sceneEl.innerHTML = `<div class="card center-card"><p>${t('None of your cats is home to bring to the vet.')}</p><button class="btn primary" data-go-map>${t('Open map')}</button></div>`;
    sceneEl.querySelector('[data-go-map]').onclick = () => go('map');
    return;
  }
  const cat = atHome.find((c) => c.id === S.vetFor) || atHome.find((c) => c.sick) || atHome[0];
  S.vetFor = cat.id;
  const picker = atHome.length > 1
    ? `<div class="vet-pick">${t('Who are you bringing in?')} ${atHome.map((c) => `<button class="pick-chip ${c.id === cat.id ? 'on' : ''}" data-who="${c.id}">${h(c.name)}${c.sick ? ` <b class="sick-tag">${t('sick', catP(c))}</b>` : !c.vetDone ? ` <small>${t('new', catP(c))}</small>` : ''}</button>`).join('')}</div>`
    : '';
  sceneEl.innerHTML = `
    <div class="vet-room">
      <div class="vet-sign">${BUILDINGS.vet}<span>${t('Vet clinic')}</span></div>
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
  if (!cat.sick && cat.lastVetDay === S.day) {
    panel.innerHTML = `<p class="speech">${t('{n} already had a check-up today and is healthy. Come back on <b>day {day}</b>, or straight away if {n} gets sick.', catP(cat, { day: cat.nextVetDay }))}</p>
      <div class="row-end"><button class="btn primary" data-go="map">${t('Open map')}</button></div>`;
    return;
  }
  const greet = cat.sick
    ? t("Oh dear, {n} doesn't look well. You say {n} {hint}? Let's find out what's wrong. Pick a tool to examine {n}.", catP(cat, { hint: t(ILLNESSES[cat.sick].hint, catP(cat)) }))
    : cat.vetDone ? t("Welcome back! Time for {n}'s check-up. Use {count} of my tools to examine {n}.", catP(cat, { count: CHECKUP_TOOLS })) : t("Hello! So this is {n}. Let's have a good look: use {count} of my tools to examine {n}.", catP(cat, { count: CHECKUP_TOOLS }));
  examStage(cat, panel, greet);
}

// Things that can happen at a check-up, so no two visits are quite the same.
// tool: the checks that bring it up; without one it happens at a random moment.
const VET_EVENTS = {
  chip: { kind: 'treat', say: 'Every cat should have a microchip: a tiny chip under the skin, as small as a grain of rice. If {n} ever gets lost, any vet can read it and call you.', treat: { kind: 'tap', tool: 'syringe', target: 'back', taps: 1, verb: 'Put in the microchip' }, done: 'Done! Now {n} can always find the way back to you.', report: 'Microchip put in' },
  vaccine: { kind: 'treat', say: 'Time for the yearly vaccine against cat flu. One tiny prick, and {n} is protected.', treat: { kind: 'tap', tool: 'syringe', target: 'back', taps: 1, verb: 'Give the vaccine' }, done: 'Ouch… but so brave! {n} gets a treat from Dr. Vet\'s jar.', report: 'Vaccine against cat flu' },
  claws: { kind: 'treat', tool: ['hands'], say: 'Look at these claws, far too long! They catch in the carpet. Let\'s trim them, just the tips.', treat: { kind: 'tap', tool: 'clipper', target: 'paw', taps: 4, verb: 'Trim the claws' }, done: 'Snip, snip! Nice short claws. Your sofa says thank you.', report: 'Claws trimmed' },
  tick: { kind: 'treat', tool: ['comb', 'hands'], say: 'Wait… there is a tick behind the ear! Let\'s pull it out with the tweezers, slowly and gently.', treat: { kind: 'tap', tool: 'tweezers', target: 'ear', taps: 2, verb: 'Pull out the tick' }, done: 'Got it, the whole tick! Check {n}\'s fur after walks outside.', report: 'A tick removed' },
  wax: { kind: 'treat', tool: ['otoscope'], say: 'Hmm, lots of wax in this ear. Let\'s give it a clean.', treat: { kind: 'tap', tool: 'swab', target: 'ear', taps: 3, verb: 'Clean the ear' }, done: 'Squeaky clean! {n} can hear every mouse in town now.', report: 'Ears cleaned' },
  teeth: { kind: 'treat', tool: ['light'], say: 'Open wide… there is some tartar on the back teeth. Let\'s brush them with special cat toothpaste. It tastes of chicken!', treat: { kind: 'tap', tool: 'toothbrush', target: 'mouth', taps: 3, verb: 'Brush the teeth' }, done: 'Sparkling teeth! Crunchy food and dental treats help keep them clean.', report: 'Teeth brushed' },
  purr: { kind: 'purr', tool: ['stetho'] },
  run: { kind: 'run' },
  dog: { kind: 'dog' },
  hairball: { kind: 'line', anim: 'coughing', say: 'Hurk… hurk… {n} coughs up a hairball, right on the table! Nothing to worry about, but brush {n} a little more often.', report: 'A hairball: brush more often' },
  sneeze: { kind: 'line', anim: 'sneezing', say: 'Achoo! {n} sneezes right on Dr. Vet\'s glasses. Just a bit of dust, nothing to worry about.', report: null },
  tooth: { kind: 'line', kitten: true, say: 'Look, a wobbly milk tooth… plop! It fell out. A big new tooth will grow in its place.', report: 'A milk tooth fell out' },
};
const HIDES = { under: 'under the table', vet: 'behind Dr. Vet', shelf: 'on the shelf' };

function pickVetEvent(cat) {
  // For testing: ?vetevent=run (or any other event) makes it happen at every check-up.
  const forced = new URLSearchParams(location.search).get('vetevent');
  if (VET_EVENTS[forced]) return forced;
  if (!cat.chip) return 'chip';
  if (!chance(0.75)) return null;
  return pick(Object.keys(VET_EVENTS).filter((k) => k !== 'chip' && k !== cat.lastVetEvent
    && (!VET_EVENTS[k].kitten || cat.ageYears === 0)
    && (k !== 'vaccine' || !cat.vaccineDay || S.day - cat.vaccineDay >= 30)));
}
const catWeight = (cat) => (4.5 * cat.size ** 3).toLocaleString(getLang() === 'pl' ? 'pl-PL' : 'en-GB', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function examStage(cat, panel, greet) {
  const used = new Set();
  const findings = [];
  const extras = [];
  const evKey = cat.sick ? null : pickVetEvent(cat);
  const ev = evKey && VET_EVENTS[evKey];
  const evAt = randInt(1, CHECKUP_TOOLS - 1);
  let evDone = !ev;
  let busy = false;
  const draw = (speech) => {
    panel.innerHTML = `<p class="speech">${speech}</p>
      <div class="tool-tray">${Object.entries(VET_TOOLS).map(([k, tool]) => `<button class="tool ${used.has(k) ? 'used' : ''}" data-tool="${k}" ${busy ? 'disabled' : ''}>${TOOLS[k]}<span>${t(tool.verb)}</span></button>`).join('')}</div>
      <ul class="findings">${findings.map((f) => `<li class="${f.bad ? 'bad' : f.note ? 'note' : ''}">${f.bad ? '⚠️' : f.note ? '★' : '✓'} ${h(t(f.text, catP(cat)))}</li>`).join('')}</ul>
      ${cat.sick ? '' : `<p class="small muted">${t('{done}/{total} checks done', { done: used.size, total: CHECKUP_TOOLS })}</p>`}`;
  };
  const happen = async () => {
    evDone = true;
    busy = true;
    const note = await vetEvent(cat, evKey, panel);
    busy = false;
    if (note) { findings.push({ text: note, note: true }); extras.push(note); }
  };
  draw(greet);
  panel.onclick = async (e) => {
    const b = e.target.closest('[data-tool]');
    if (!b || busy) return;
    const k = b.dataset.tool;
    busy = true;
    used.add(k);
    draw(`${t(VET_TOOLS[k].verb)}…`);
    const catEl = $('.exam-cat');
    catEl.classList.add('being-examined');
    await vetTool(catEl, k);
    if (!catEl.isConnected) return;
    catEl.classList.remove('being-examined');
    busy = false;
    const ill = cat.sick && ILLNESSES[cat.sick];
    if (ill && k === ill.tool) {
      findings.push({ text: ill.finding, bad: true });
      draw(t('Found it! {n} has <b>{ill}</b>. Now you can help with the treatment.', catP(cat, { ill: t(ill.name, catP(cat)) })));
      panel.onclick = null;
      panel.querySelectorAll('.tool').forEach((el) => { el.disabled = true; });
      await wait(1400);
      if (catEl.isConnected) treatStage(cat, panel, ill);
      return;
    }
    findings.push({ text: VET_TOOLS[k].normal, bad: false });
    const last = !cat.sick && used.size >= CHECKUP_TOOLS;
    if (!evDone && (ev.tool ? ev.tool.includes(k) : used.size === evAt)) {
      await happen();
      if (!catEl.isConnected) return;
      if (!last) return draw(`${t(VET_TOOLS[k].normal)} ${t('Now, where were we? Next check!')}`);
    }
    if (last) {
      if (!evDone) { await happen(); if (!catEl.isConnected) return; }
      panel.onclick = null;
      return checkupReport(cat, panel, findings, extras);
    }
    draw(cat.sick ? `${t(VET_TOOLS[k].normal)} ${t("Hmm, that's not it. Try another tool. ({n} {hint}.)", catP(cat, { hint: t(ill.hint, catP(cat)) }))}` : `${t(VET_TOOLS[k].normal)} ${t('Next check?')}`);
  };
}

// A bubble in the vet picture, for barks, purrs and splashes.
function vetBubble(text, cls) {
  const b = document.createElement('div');
  b.className = `vet-bubble ${cls}`;
  b.textContent = text;
  $('.vet-stage')?.appendChild(b);
  return b;
}
const clickOnce = (el) => new Promise((r) => { el.addEventListener('click', r, { once: true }); });

// Plays one check-up event; returns a line for the report, or null.
async function vetEvent(cat, key, panel) {
  const ev = VET_EVENTS[key];
  const P = catP(cat);
  const catEl = $('.exam-cat');
  const speech = (html, extra = '') => { panel.innerHTML = `<p class="speech">${html}</p>${extra}`; };
  const goOn = async (html) => { speech(html, `<div class="row-end"><button class="btn primary" id="ev-ok">${t('Go on')}</button></div>`); await clickOnce($('#ev-ok')); };
  cat.lastVetEvent = key;
  if (ev.kind === 'treat') {
    speech(t(ev.say, P), '<p class="treat-msg"></p>');
    await vetTreat(catEl, cat, ev.treat, panel.querySelector('.treat-msg'));
    if (!catEl.isConnected) return null;
    if (key === 'vaccine' || key === 'chip') { catEl.innerHTML = catSVG(cat, 'hiss', 'v'); await wait(700); }
    catEl.innerHTML = catSVG(cat, 'happy', 'v');
    burst(catEl, catEl.clientWidth / 2, 20, HEART, 'heart', 2);
    if (key === 'vaccine') cat.vaccineDay = S.day;
    if (key === 'chip') cat.chip = `${randInt(100, 999)} ${randInt(100, 999)} ${randInt(100, 999)}`;
    save(S);
    await goOn(t(ev.done, P));
  } else if (ev.kind === 'line') {
    if (ev.anim) catEl.classList.add(ev.anim);
    await goOn(t(ev.say, P));
    catEl.classList.remove(ev.anim);
  } else if (ev.kind === 'purr') {
    catEl.innerHTML = catSVG(cat, 'purr', 'v');
    catEl.classList.add('purring');
    const purr = vetBubble('Prrrrrrrr…', 'vb-purr');
    speech(t("{n} is purring so loudly that Dr. Vet can't hear the heart! Vets have a trick for this: the sound of running water.", P),
      `<div class="row-end"><button class="btn primary" id="ev-tap">${t('Turn on the tap')}</button></div>`);
    await clickOnce($('#ev-tap'));
    const splash = vetBubble(t('Splish, splash…'), 'vb-tap');
    speech(t('The water runs… and the purring stops!'));
    await wait(1200);
    purr.remove();
    catEl.classList.remove('purring');
    catEl.innerHTML = catSVG(cat, 'calm', 'v');
    await wait(800);
    splash.remove();
    await goOn(t('Thump, thump: the heart sounds fine. Vets really do this, and it works on most cats!'));
    return t('A champion purrer', P);
  } else if (ev.kind === 'run') {
    const where = pick(Object.keys(HIDES));
    catEl.classList.add('fled');
    const hider = document.createElement('button');
    hider.className = `vet-hider at-${where}`;
    hider.style.setProperty('--s', cat.size);
    hider.setAttribute('aria-label', t('Bring {n} back', P));
    hider.innerHTML = catSVG(cat, 'calm', 'vh');
    $('.vet-stage').appendChild(hider);
    speech(t('Whoosh! {n} jumps off the table and hides. Where is {n}? Find {n} in the room and tap to bring {n} back.', P));
    await clickOnce(hider);
    hider.remove();
    if (!catEl.isConnected) return null;
    catEl.classList.remove('fled');
    burst(catEl, catEl.clientWidth / 2, 20, HEART, 'heart', 2);
    await goOn(t('Got you! {n} was hiding {where}. Back on the table you go.', { ...P, where: t(HIDES[where]) }));
    return t('Tried to run away and hid {where}', { ...P, where: t(HIDES[where]) });
  } else if (ev.kind === 'dog') {
    const bark = vetBubble(t('Woof! Woof!'), 'vb-bark');
    catEl.innerHTML = catSVG(cat, 'hiss', 'v');
    catEl.classList.add('scared');
    speech(t('Woof! Woof! A big dog barks in the waiting room, and {n} puffs up with fright. Stroke {n} gently to calm {n} down.', P), '<p class="treat-msg"></p>');
    await vetTreat(catEl, cat, { kind: 'tap', tool: 'hands', target: 'back', taps: 3, verb: 'Stroke gently' }, panel.querySelector('.treat-msg'));
    bark.remove();
    if (!catEl.isConnected) return null;
    catEl.classList.remove('scared');
    catEl.innerHTML = catSVG(cat, 'purr', 'v');
    burst(catEl, catEl.clientWidth / 2, 20, HEART, 'heart', 3);
    await goOn(t('That is better. {n} feels safe with you.', P));
    catEl.innerHTML = catSVG(cat, 'calm', 'v');
    return t('Got a fright from a dog, but stayed calm with you', P);
  }
  return ev.report ? t(ev.report, P) : null;
}

async function treatStage(cat, panel, ill) {
  const id = cat.sick;
  panel.innerHTML = `<p class="speech">${t(ill.treat.verb)}. ${t('Go ahead, {n} trusts you!', catP(cat))}</p><p class="treat-msg"></p>`;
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
  notify(S, t('{n} was treated for {ill}.', catP(cat, { n: cat.name, ill: t(ill.name, catP(cat)) })), 'vet');
  save(S);
  updateChrome();
  catEl.innerHTML = catSVG(cat, 'happy', 'v');
  burst(catEl, catEl.clientWidth / 2, 20, HEART, 'heart', 4);
  const after = ill.meds
    ? t("Give {n} the <b>{meds}</b> once a day for {count} days. Don't skip a day, or {n} may get sick again.", catP(cat, { meds: t(ill.meds.name), count: ill.meds.doses }))
    : ill.bandage ? t('The bandage can come off in {count} days. {n} will be fine.', catP(cat, { count: ill.bandage })) : t('{n} will feel better soon.', catP(cat));
  panel.innerHTML = `
    <h3>${t('Treatment done!')}</h3>
    <p class="speech">${t('Well done, you were a great help.')} ${after}</p>
    ${paperHTML([cat])}
    <div class="row-end"><button class="btn primary" data-go="${S.phase === 'toHome' ? 'map' : 'home'}">${t('Take {n} home', catP(cat))}</button></div>`;
  panel.scrollTop = 0;
}

function markVisited(cat) {
  cat.vetDone = true;
  cat.lastVetDay = S.day;
  cat.nextVetDay = S.day + RULES.vetInterval;
  if (S.phase === 'toVet') S.phase = 'toHome';
}

function checkupReport(cat, panel, findings, extras = []) {
  const first = !cat.vetDone;
  markVisited(cat);
  cat.health = clamp(cat.health + 5, 0, 100);
  notify(S, t("{n}'s check-up is done. Next visit: day {day}.", catP(cat, { n: cat.name, day: cat.nextVetDay })), 'vet');
  save(S);
  updateChrome();
  const catEl = $('.exam-cat');
  catEl.innerHTML = catSVG(cat, 'happy', 'v');
  const risk = cat.hidden.sickRisk;
  const canAskNotif = 'Notification' in window && Notification.permission === 'default';
  panel.innerHTML = `
    <h3>${t('Check-up report · Day {day}', { day: S.day })}</h3>
    <ul class="report">
      <li><span>${t('Scars')}</span><b>${cat.hidden.scars ? h(t(cat.hidden.scars)) : t('No scars')}</b></li>
      <li><span>${t('Likely to get sick?')}</span><b class="risk risk-${risk}">${t({ low: 'Unlikely (low risk)', medium: 'Sometimes (medium risk)', high: 'Likely (high risk)' }[risk])}</b></li>
      <li><span>${t('Today')}</span><b>${t('Healthy', catP(cat))}</b></li>
      <li><span>${t('Weight')}</span><b>${t('{kg} kg', { kg: catWeight(cat) })}</b></li>
      ${extras.length ? `<li><span>${t('Also today')}</span><b>${extras.map((x) => h(x)).join('<br>')}</b></li>` : ''}
      ${cat.chip ? `<li><span>${t('Microchip')}</span><b>${cat.chip}</b></li>` : ''}
      <li><span>${t('Come back')}</span><b>${t('Day {day} (every {count} days)', { day: cat.nextVetDay, count: RULES.vetInterval })}</b></li>
    </ul>
    ${first ? `<p class="speech small">${t("Here is a note with {n}'s allergies. Keep it in mind when you buy food. If {n} gets sick, come straight here.", catP(cat))}</p>` : ''}
    ${paperHTML([cat])}
    <div class="row-end">
      ${canAskNotif ? `<button class="btn ghost" id="notif-btn">${t('Turn on reminders')}</button>` : ''}
      <button class="btn primary" data-go="${S.phase === 'toHome' || S.phase !== 'free' ? 'map' : 'home'}">${S.phase === 'toHome' ? t('Take {n} home', catP(cat)) : S.phase === 'free' ? t('Go home') : t('Open map')}</button>
    </div>`;
  panel.scrollTop = 0;
  const nb = $('#notif-btn');
  if (nb) nb.onclick = async () => {
    const r = await Notification.requestPermission();
    nb.remove();
    toast(r === 'granted' ? t('Reminders are on.') : t('Reminders stay off. You will still see them in News.'));
  };
}

function paperHTML(cats = S.cats.filter((c) => c.vetDone)) {
  cats = cats.filter((c) => c.vetDone);
  if (!cats.length) return '';
  const line = (c) => (c.hidden.allergies.length ? t('{n} is allergic to: <u>{list}</u>.', catP(c, { list: listJoin(c.hidden.allergies.map((x) => t(x))) })) : t('{n} has no known allergies.', catP(c)));
  return `<div class="paper"><b>${t('Allergy notes', { count: cats.length })}</b><br>${cats.map(line).join('<br>')}<span class="sig">${t('Dr. Vet')}</span></div>`;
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
        <h2 class="shop-title"><span class="shop-name">${BUILDINGS.shop}${t('Supermarket')}</span></h2>
        <div class="mobile-only">${paperHTML()}</div>
        <nav class="aisles">${sections.map(([k, label]) => `<button data-aisle="${k}">${t(label)}</button>`).join('')}</nav>
        ${sections.map(([k, label]) => `
          <section id="aisle-${k}"><h3>${t(label)}</h3><div class="shelf-row">
            ${SHOP_ITEMS.filter((i) => i.kind === k).map(itemCard).join('')}
          </div></section>`).join('')}
      </div>
      <aside class="card cart">
        ${S.phase === 'toShop' ? `<div class="shoplist"><b>${t('Shopping list')}</b><ul id="shoplist"></ul></div>` : ''}
        <div class="desktop-only">${paperHTML()}</div>
        <details class="basket" ${matchMedia('(max-width: 760px)').matches ? '' : 'open'}>
          <summary>${ICONS.bag}${t('Basket')} <span id="cart-count"></span></summary>
          <ul id="cart-items" class="cart-items"></ul>
        </details>
        <div class="pay-row">
          <div class="total" id="cart-total"></div>
          <button class="btn primary" id="pay">${t('Pay')}</button>
        </div>
      </aside>
    </div>`;

  const refresh = () => {
    const total = cart.reduce((s, id) => s + itemById(id).price, 0);
    $('#cart-items').innerHTML = cart.length
      ? cart.map((id, i) => `<li><span>${h(t(itemById(id).name))}</span><span>${euro(itemById(id).price)}</span><button class="x" data-rm="${i}" aria-label="${t('Remove')}">×</button></li>`).join('')
      : `<li class="empty">${t('Your basket is empty.')}</li>`;
    $('#cart-total').innerHTML = t('Total <b>{total}</b>', { total: euro(total) });
    $('#cart-count').textContent = cart.length ? `(${cart.length})` : '';
    const list = $('#shoplist');
    if (list) {
      const has = (k) => cart.some((id) => itemById(id).kind === k);
      list.innerHTML = [['food', 'Food for the cat'], ['bed', 'A cat bed'], ['toy', 'A toy']]
        .map(([k, l]) => `<li class="${has(k) ? 'ok' : ''}">${has(k) ? ICONS.check : '<i></i>'}${t(l)}</li>`).join('');
    }
    sceneEl.querySelectorAll('.item-card').forEach((card) => {
      const it = itemById(card.dataset.id);
      const owned = ownedItem(it);
      const inCart = singular(it) && cart.includes(it.id);
      const btn = card.querySelector('button');
      btn.disabled = owned || inCart;
      btn.textContent = owned ? t('Owned') : inCart ? t('In basket') : t('Add');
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
    if (!cart.length) return toast(t('Your basket is empty.'));
    const total = cart.reduce((s, id) => s + itemById(id).price, 0);
    if (S.phase === 'toShop') {
      const missing = ['food', 'bed', 'toy'].filter((k) => !cart.some((id) => itemById(id).kind === k));
      if (missing.length) return toast(t('You still need: {list}.', { list: listJoin(missing.map((k) => t({ food: 'food', bed: 'a cat bed', toy: 'a toy' }[k]))) }), 'warn');
    }
    if (total > S.money) return toast(t('That costs {total} but you have {money}.', { total: euro(total), money: euro(S.money) }), 'warn');
    S.money -= total;
    S.bag.push(...cart);
    if (S.phase === 'toShop') S.phase = 'unpack';
    save(S);
    // A little till receipt before leaving.
    const r = modal(`<div class="receipt"><b>${t('SUPERMARKET')}</b><ul>${cart.map((id) => `<li><span>${h(t(itemById(id).name))}</span><span>${euro(itemById(id).price)}</span></li>`).join('')}</ul><div class="r-total"><span>${t('TOTAL')}</span><span>${euro(total)}</span></div><p>${t('Thank you! Meow!')}</p></div>
      <div class="row-end"><button class="btn primary" data-close>${t('Go')}</button></div>`, { cls: 'receipt-modal', onClose: () => go('map') });
    cart.length = 0;
    updateChrome();
    toast(t('Paid {total}. Your things are in your bag: put them down at home.', { total: euro(total) }), 'good');
    r.querySelector('[data-close]').focus();
  };
  refresh();
}

function flyToBasket(card) {
  const art = card.querySelector('.item-art');
  const target = $('.basket summary') || $('#pay');
  const a = art.getBoundingClientRect(), tg = target.getBoundingClientRect(), app = $('#app').getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'fly-item';
  f.innerHTML = art.innerHTML;
  f.style.left = `${a.left - app.left}px`; f.style.top = `${a.top - app.top}px`;
  $('#app').appendChild(f);
  requestAnimationFrame(() => {
    f.style.transform = `translate(${tg.left - a.left}px, ${tg.top - a.top}px) scale(.3)`;
    f.style.opacity = '.3';
  });
  setTimeout(() => f.remove(), 650);
  target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump');
}

function itemCard(it) {
  const contains = () => listJoin(it.ingredients.map((x) => t(x)));
  const extra = it.kind === 'food'
    ? `<small>${t('{count} meals · contains {list}', { count: it.servings, list: contains() })}</small>`
    : it.id === 'treats' ? `<small>${t('{count} treats · contains {list}', { count: it.servings, list: contains() })}</small>`
    : it.id === 'catnip' ? `<small>${t('{count} pinches · cats go wild', { count: it.servings })}</small>`
    : it.id === 'collar' ? `<small>${t('Your cat wears it')}</small>`
    : it.id === 'harness' ? `<small>${t('Needed for walks')}</small>`
    : it.id === 'brush' ? `<small>${t('For grooming')}</small>`
    : it.kind === 'furniture' ? `<small>${t('{note} · goes in the {room}', { note: h(t(it.note)), room: t(it.room) })}</small>`
    : it.id === 'toy-laser' ? `<small>${t('Super fast chasing')}</small>` : '';
  return `<div class="item-card" data-id="${it.id}">
    <div class="item-art">${itemSVG(it)}</div>
    <div class="item-name">${h(t(it.name))}</div>${extra}
    <div class="item-price">${euro(it.price)}</div>
    <button class="btn small">${t('Add')}</button>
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
  climbTop: ['playroom', 140], pit: ['playroom', 440], wheel: ['playroom', 715], dangle: ['playroom', 896], robot: ['playroom', 860],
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
  robot:     { name: 'Self-playing toys', options: () => (S.home.playToys ? [interact('chase the robot mouse', { spot: 'robot', pose: 'pounce', trait: 'play', line: 'got you!', mood: 'happy', ms: 5000, anim: ['.o-robot', 'zoom', 4200] })] : [care('Look at the self-playing toys', 'playToys')]) },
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
  playroom: ['climb', 'pit', 'wheel', 'dangle', ...(S.home.playToys ? ['robot', 'robot'] : [])],
  sunroom: ['daybed', 'daybed', 'feeder', 'fern', 'lemon'],
  attic: ['beam', 'trunk', 'boxes', 'cushions'],
  library: ['bookshelf', 'fire', 'fire', 'armchair', 'globe'],
}[ROOM_IDS[room]] || []);

const obj = (key, cls, html) => `<div class="obj ${cls}" data-obj="${key}" role="button" tabindex="0" aria-label="${t(OBJECTS[key].name)}">${html}</div>`;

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
      <div class="obj o-toys" data-obj="toys" id="toys" role="button" tabindex="0" aria-label="${t('Toys')}"></div>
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
      <div class="obj o-bowl o-food" data-obj="foodBowl" id="bowl-food" role="button" tabindex="0" aria-label="${t('Food bowl')}"></div>
      <div class="obj o-bowl o-water" data-obj="waterBowl" id="bowl-water" role="button" tabindex="0" aria-label="${t('Water bowl')}"></div>
      ${obj('table', 'o-table', TABLE)}
      ${obj('fridge', 'o-fridge', FRIDGE)}`,
  bedroom: () => `
      <div class="rm-wall"></div><div class="rm-band"></div><div class="rm-floor"></div><div class="rug"></div>
      <div class="deco d-bwindow">${windowSVG('#b79ad9', '#8f6fbd')}</div>
      <div class="deco d-lights">${STRING_LIGHTS}</div>
      <div class="o-frame">${FRAME}</div>
      ${obj('ownBed', 'o-bigbed', BIGBED)}
      <div class="obj o-catbed" data-obj="bed" id="bed" role="button" tabindex="0" aria-label="${t('Cat bed')}"></div>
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
      <div class="obj o-trail" data-obj="trail" role="button" tabindex="0" aria-label="${t('Unrolled paper')}">${PAPER_TRAIL}</div>
      <div class="obj o-litter" data-obj="litter" id="litter" role="button" tabindex="0" aria-label="${t('Litter box')}"></div>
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
      ${obj('gate', 'o-gate', GATE)}
      ${weatherHTML(0.6)}`,
  playroom: () => `
      <div class="rm-wall"></div><div class="rm-floor"></div>
      <div class="deco d-bunting">${BUNTING}</div>
      ${obj('climb', 'o-climb', CLIMB_WALL)}
      ${obj('pit', 'o-pit', BALL_PIT)}
      ${obj('wheel', 'o-wheel', CAT_WHEEL)}
      ${obj('dangle', 'o-dangle', DANGLE_TOY)}
      ${S.home.playToys ? `<div class="deco d-laser" aria-hidden="true"></div>${obj('robot', 'o-robot', ROBOT_MOUSE)}` : obj('robot', 'o-crate', TOY_CRATE)}`,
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
    later(600, () => toast(t('{n} is home! Leave {n} here and go shopping.', catP(first)), 'good'));
  }
  const cat = cur();
  sceneEl.innerHTML = `
    <div class="house-nav">
      <button class="walk-btn" data-walk="-1" aria-label="${t('Walk left')}">${ICONS.back}</button>
      <div class="room-tabs">${ROOMS.map((r, i) => `<button data-room="${i}">${t(r)}<span class="paw">${ICONS.paw}</span></button>`).join('')}</div>
      <button class="walk-btn" data-walk="1" aria-label="${t('Walk right')}">${ICONS.fwd}</button>
      <button class="btn small find-btn" data-find>${t('Find {n}', catP(cat))}</button>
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
    <div class="home-below">
      <p class="house-hint">${S.cats.length > 1 ? t('Walk through the house and tap things to let the selected cat use them. Tap a cat for quick actions.') : t('Walk through the house and tap things to let {n} use them. Tap a cat for quick actions.', catP(cat))}</p>
      <div class="card home-panel" id="home-panel"></div>
    </div>`;

  drawFurniture();
  actors = [];
  home().forEach((c, i) => {
    const isNew = arriving === c.id;
    const x = isNew ? SPOT.door : SPOT.toys - 120 + i * 170;
    const a = new Actor(c, x);
    actors.push(a);
    if (isNew) later(500, () => { a.investigate(at(0, 420)); a.say(t('mrrp?')); later(2200, () => a.say(t('*sniff sniff* (exploring)'))); });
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
    // On a phone, leave room for the buttons: beside them the house fills the height, above them it is smaller.
    const layout = document.body.dataset.layout;
    const hgt = layout === 'side' ? clamp(sceneEl.clientHeight - wrap.offsetTop - 10, 150, 470)
      : layout === 'stack' ? clamp(window.innerHeight * 0.36, 180, 400)
      : clamp(window.innerHeight * 0.5, 250, 470);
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
  ro.observe(sceneEl);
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
  $('#messes').innerHTML = S.home.messes.map((m, i) => `<div class="obj o-mess" data-obj="mess" data-i="${i}" style="left:${m.x - 45}px" role="button" tabindex="0" aria-label="${t('Mess')}">${PUDDLE}</div>`).join('');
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
  menu.classList.remove('cat-menu');
  const p = catP(cur());
  menu.innerHTML = `<b>${t(def.name)}</b>${opts.map((o, i) => `<button class="btn small ${o.act ? '' : 'let'}" data-opt="${i}">${t(o.label, p)}</button>`).join('')}`;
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
    actor.pose(); actor.setMood('calm'); actor.say(t('*yawn*… what?'));
    if (annoy(cat, 30)) return;
    loseTrust(cat, cat.personality === 'lazy' ? 2 : 1, t('You woke {n} up.', catP(cat)));
  } else if (annoy(cat, 12)) return;
  const menu = $('#obj-menu');
  const opts = [['pet', 'Pet'], ['play', 'Play'], ...(cat.tricks.length ? [['show', 'Show a trick']] : []), ['teach', 'Teach a trick'],
    ...(S.pantry.treats ? [['treat', 'Give a treat']] : []), ...(cat.meds && !cat.daily.medsGiven ? [['meds', 'Give medicine']] : []), ...(cat.sick ? [['vet', 'Take to the vet']] : [])];
  const lvl = annoyLevel(cat);
  const status = cat.sick ? `<span class="sick-tag">${t('sick: {hint}', catP(cat, { hint: t(ILLNESSES[cat.sick].hint, catP(cat)) }))}</span>`
    : lvl >= 40 ? `<span class="sick-tag">${t('Getting annoyed: give {n} some space', catP(cat))}</span>` : `${t(PERSONALITIES[cat.personality].label, catP(cat))} · ${shortAge(cat)}`;
  menu.classList.add('cat-menu');
  menu.innerHTML = `<b>${h(cat.name)}</b><small class="muted">${status}</small>${opts.map(([k, l]) => `<button class="btn small" data-a="${k}">${t(l, catP(cat))}</button>`).join('')}`;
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
  if (cat.away) return toast(t("{n} isn't home: {n} ran off to the lake.", catP(cat)), 'warn');
  if (!a) return;
  if (annoy(cat, 5)) return;
  if (cat.sick && spec.mood !== 'sleep') { a.symptom(); return toast(t('{n} is too sick for that. Take {n} to the vet.', catP(cat)), 'warn'); }
  if (!chance(wantChance(cat, spec.trait))) {
    cat.trust = clamp(cat.trust + 1, 0, 100);
    a.pose(); a.busy(4500);
    if (cat.personality === 'shy') a.hide();
    else if (cat.personality === 'aggressive') { a.setMood('hiss'); a.say(t('Hsss!')); }
    else { a.setMood('calm'); a.say('…'); }
    toast(t("{n} doesn't feel like it right now.", catP(cat)));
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
  if (spec.sofa && hasFurn('post')) toast(t("{n} scratches the sofa… there's a scratching post right next to it!", catP(cat)));
  const x = SPOT[spec.spot];
  a.pose(); a.setMood('calm');
  a.busy(a.travelMs(x) + (spec.ms || 4500));
  a.moveTo(x, () => {
    a.pose(spec.pose || '');
    a.setMood(spec.mood || 'happy');
    if (spec.line) a.say(t(spec.line, catP(cat)), 2200);
    if (spec.toy) bounceToy();
    if (spec.tank) $('.o-tank')?.classList.add('watched');
    if (spec.washer) { const w = $('.o-washer'); w?.classList.add('spinning'); later(5000, () => w?.classList.remove('spinning')); }
    if (spec.drip) a.fx('<b></b>', 'splash', 3, 0.4);
    if (spec.birds) { const tree = $('.o-gtree'); tree?.classList.add('flutter'); later(2500, () => tree?.classList.remove('flutter')); }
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
  let html = '';

  if (S.bag.length) {
    html += `<div class="unpack"><div class="unpack-head"><h3>${t('Put down your stuff')}</h3>${S.bag.length > 1 ? `<button class="btn small primary" data-unpack-all>${t('Put everything down')}</button>` : ''}</div><ul>${S.bag.map((id, i) =>
      `<li>${itemSVG(itemById(id))}<span>${h(t(itemById(id).name))}</span><button class="btn small" data-unpack="${i}">${t('Put down')}</button></li>`).join('')}</ul></div>`;
  }

  if (S.phase === 'toShop') {
    html += `<p>${t('{n} is sniffing around the new home. Your cat needs <b>food</b>, a <b>bed</b> and a <b>toy</b>: go to the supermarket.', catP(cat))}</p>
      <div class="row-end"><button class="btn primary" data-act="map">${t('Open map')}</button></div>`;
  } else if (S.phase === 'free') {
    const bar = (label, v, cls) => `<div class="stat"><span>${t(label)}</span><div class="bar"><i class="${cls}" style="width:${v}%"></i></div><b>${Math.round(v)}</b></div>`;
    const foodLeft = Object.values(S.pantry.foods).reduce((a, b) => a + b, 0);
    const tabs = S.cats.length > 1 ? `<div class="cat-tabs">${S.cats.map((c) => `<button class="cat-tab ${c.id === cat.id ? 'on' : ''}" data-sel="${c.id}">
        <span class="ct-face">${catSVG(c, c.sick ? 'sick' : 'calm', 'tab')}</span><span>${h(c.name)}</span>
        ${c.away ? `<i class="dot blue" title="${t('Ran away', catP(c))}"></i>` : c.sick ? `<i class="dot red" title="${t('Sick', catP(c))}"></i>` : needsCare(c) ? `<i class="dot" title="${t('Needs care now')}"></i>` : ''}</button>`).join('')}</div>` : '';
    const alerts = [];
    if (S.home.building) {
      const r = HOUSE_ROOMS.find((x) => x.id === S.home.building);
      alerts.push(`<div class="alert build-alert"><span>${t('<b>Building the {room}.</b> Tap the nails in the new room to help the builder hammer them in.', { room: h(t(r.name).toLowerCase()) })} <span class="bar wide"><i id="build-bar" style="width:${Math.round((buildNails.done / NAILS) * 100)}%"></i></span></span><button class="btn small primary" data-build-go>${t('Show me')}</button></div>`);
    }
    if (cat.away) {
      alerts.push(`<div class="alert"><span>${t('<b>{n} ran away!</b> A neighbour saw {n} down by the lake. Go and bring {n} home before dark.', catP(cat))}</span><button class="btn small primary" data-act="lake">${t('Go to the lake')}</button></div>`);
    }
    if (cat.sick) {
      const ill = ILLNESSES[cat.sick];
      const sp = catP(cat, { hint: t(ill.hint, catP(cat)) });
      alerts.push(`<div class="alert"><span>${cat.sickDays >= 2 ? t("<b>{n} is very sick.</b> {n} {hint} and can't get up. It gets worse every day.", sp) : t('<b>{n} is sick.</b> {n} {hint}. It gets worse every day.', sp)}</span><button class="btn small primary" data-act="vet">${t('Take {n} to the vet', catP(cat))}</button></div>`);
    }
    if (cat.meds) {
      const mp = catP(cat, { meds: h(t(cat.meds.name)) });
      alerts.push(`<div class="alert soft"><span>${cat.daily.medsGiven ? t("{n} had today's {meds}.", mp) : t("{n} needs today's <b>{meds}</b>", mp)} ${t('({count} doses left).', { count: cat.meds.left })}</span>${cat.daily.medsGiven ? '' : `<button class="btn small primary" data-act="meds">${t('Give medicine')}</button>`}</div>`);
    }
    if (!cat.vetDone && !cat.sick) alerts.push(`<div class="alert soft"><span>${t('{n} needs a first check-up at the vet.', catP(cat))}</span><button class="btn small" data-act="vet">${t('Go to the vet')}</button></div>`);
    else if (!cat.sick && cat.nextVetDay && cat.nextVetDay <= S.day && cat.lastVetDay !== S.day) alerts.push(`<div class="alert soft"><span>${t("{n}'s check-up is due.", catP(cat))}</span><button class="btn small" data-act="vet">${t('Go to the vet')}</button></div>`);
    if (S.home.messes.length) alerts.push(`<div class="alert soft"><span>${t('There is a mess on the floor.')}</span><button class="btn small" data-act="clean">${t('Clean up')}</button></div>`);
    if (S.home.litter >= RULES.litterUses) alerts.push(`<div class="alert soft"><span>${t("The litter box is dirty. Cats won't use a dirty box.")}</span><button class="btn small" data-act="litter">${t('Clean it')}</button></div>`);
    if (S.home.paperRoll) alerts.push(`<div class="alert soft"><span>${t('Toilet paper all over the bathroom!')}</span><button class="btn small" data-act="tidyPaper">${t('Roll it up')}</button></div>`);
    html += `
      ${tabs}
      <div class="home-grid">
        <div class="stats">
          ${bar('Health', cat.health, 'health')}
          ${bar('Happiness', cat.happiness, 'happy')}
          ${bar('Trust', cat.trust, 'trust')}
          <p class="small muted">${t(PERSONALITIES[cat.personality].label, catP(cat))} · ${t('{count} meals left', { count: foodLeft })} · ${t('{count} treats', { count: S.pantry.treats })}${cat.tricks.length ? ` · ${t('knows {count} tricks', catP(cat, { count: cat.tricks.length }))}` : ''}</p>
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
          ${nextMeal(S.clock) >= 0 && S.clock < CLOCK.bedtime ? `<button class="btn act wait" data-act="wait">${CLOCK_ICON} ${t('Wait until {lmeal}', { lmeal: t(MEALS[nextMeal(S.clock)].name).toLowerCase(), m: MEALS[nextMeal(S.clock)].name })}</button>` : ''}
          <button class="btn sleep ${S.clock >= CLOCK.bedtime ? 'late' : ''}" data-act="sleep">${ICONS.moon} ${t('Sleep · next day')}</button>
        </div>
      </div>
      ${houseLine()}`;
  }
  panel.innerHTML = html || `<p>${t('{n} is settling in.', catP(cat))}</p>`;
  panel.onclick = onHomeClick;
  const find = sceneEl.querySelector('[data-find]');
  if (find) find.textContent = t('Find {n}', catP(cat, { n: cat.name }));
  actors.forEach((a) => a.el.classList.toggle('selected', a.id === S.sel && S.cats.length > 1));
}

const actBtn = (k, label, hot = false) => `<button class="btn act ${hot ? 'due' : ''}" data-act="${k}">${t(label)}</button>`;

// Where the selected cat is with today's meals.
function mealLine(cat) {
  if (cat.away) return '';
  const i = mealAt(S.clock);
  const nx = nextMeal(S.clock);
  const slots = mealsFor(cat);
  const dots = MEALS.map((m, j) => {
    const food = cat.daily.meals.includes(j), water = cat.daily.drinks.includes(j);
    const state = !slots.includes(j) ? 'skip' : food && water ? 'done' : j === i ? 'now' : m.to <= S.clock ? 'missed' : 'later';
    return `<span class="meal ${state}" title="${t(m.name)}"><b>${t(m.name)}</b><small>${clockStr(m.from)}–${clockStr(m.to)}</small><i><em class="${food ? 'on' : ''}">${food ? '✓ ' : ''}${t('food')}</em> <em class="${water ? 'on' : ''}">${water ? '✓ ' : ''}${t('water')}</em></i></span>`;
  }).join('');
  let hint;
  if (i >= 0 && (due(S, cat, 'food') || due(S, cat, 'water'))) hint = t("It's {lmeal} time: {list} for {n}.", catP(cat, { lmeal: t(MEALS[i].name).toLowerCase(), m: MEALS[i].name, list: listJoin([due(S, cat, 'food') && 'food', due(S, cat, 'water') && 'water'].filter(Boolean).map((x) => t(x))) }));
  else if (nx >= 0) hint = t('Next meal: {lmeal} at {time}.', { lmeal: t(MEALS[nx].name).toLowerCase(), m: MEALS[nx].name, time: clockStr(MEALS[nx].from) });
  else hint = S.clock >= CLOCK.bedtime ? t('Bedtime. Sleep to start a new day.') : t('No more meals today.');
  return `<div class="meals">${dots}<p class="small muted">${hint}</p></div>`;
}

function onHomeClick(e) {
  if (e.target.closest('[data-unpack-all]')) return unpackAll();
  const u = e.target.closest('[data-unpack]');
  if (u) return unpack(+u.dataset.unpack);
  const s = e.target.closest('[data-sel]');
  if (s) { select(+s.dataset.sel); afterAction(); const a = curActor(); if (a) { centerOn(a.x); a.say(t('mrrp?')); } return; }
  if (e.target.closest('[data-build-go]')) return centerOn(at(ROOM_IDS.indexOf(S.home.building), ROOM_W / 2));
  const a = e.target.closest('[data-act]');
  if (a) runAction(a.dataset.act);
}

// Runs a care action and walks the view to where it happens.
// How much each action bothers the cat (treats calm it down).
const ANNOY = { pet: 10, brush: 10, play: 6, teach: 10, show: 8, walk: 5, treat: -25, catnip: -10 };
const NOT_CAT = ['map', 'pantry', 'tidy', 'tidyPaper', 'clean', 'litter', 'sleep', 'wait', 'lake', 'build', 'playToys'];

function runAction(k) {
  const fn = ACTIONS[k];
  if (!fn) return;
  closeObjectMenu();
  const cat = cur();
  if (cat && !NOT_CAT.includes(k)) {
    if (cat.away) return toast(t("{n} isn't home: {n} ran off to the lake.", catP(cat)), 'warn');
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
  toast(t('You put everything down.'), 'good');
}

const COLLAR_COLORS = ['red', 'blue', 'pink', 'green'];
function unpack(i, quiet = false) {
  const id = S.bag[i];
  const it = itemById(id);
  S.bag.splice(i, 1);
  let msg = '';
  let goTo = null;
  const ip = { item: t(it.name).toLowerCase(), Item: t(it.name) };
  if (it.kind === 'food') { S.pantry.foods[id] = (S.pantry.foods[id] || 0) + it.servings; msg = t('{Item} is in the kitchen cupboard.', ip); }
  else if (it.id === 'treats') { S.pantry.treats += it.servings; msg = t('Treats are in the kitchen cupboard.'); }
  else if (it.id === 'catnip') { S.pantry.catnip += it.servings; msg = t('Catnip is in the kitchen cupboard. Use it for a crazy cat moment.'); }
  else if (it.kind === 'bed') { S.home.bed = id; msg = t('You put the {item} in the bedroom.', ip); goTo = SPOT.bed; }
  else if (it.kind === 'toy') { S.home.toys.push(id); msg = t('You put the {item} in the living room.', ip); goTo = SPOT.toys; }
  else if (it.kind === 'furniture') {
    S.home.furniture.push(id);
    msg = t('You set up the {item} in the {room}.', { ...ip, room: t(it.room), r: it.room });
    goTo = { post: SPOT.post, tree: at(0, 190), tank: SPOT.tank, tunnel: SPOT.tunnelL }[FURN_KEY[id]];
  } else if (it.id === 'collar') {
    const who = [cur(), ...S.cats].find((c) => !c.collar) || cur();
    who.collar = COLLAR_COLORS.find((c) => !S.cats.some((x) => x.collar === c)) || pick(COLLAR_COLORS);
    msg = t('You put the collar on {n}. Jingle jingle!', catP(who, { n: who.name }));
    actorOf(who.id)?.redraw();
  } else if (it.id === 'brush') { S.owned.brush = true; msg = t('The brush is ready for grooming.'); }
  else if (it.id === 'harness') { S.owned.harness = true; msg = t('Harness and leash hung by the door. You can go for walks now.'); }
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
  const p = catP(cat);
  modal(`
    <h2>${t('{n} has a home!', p)}</h2>
    <p>${t('Now {n} can explore the house, or just act like a cat.', p)} ${t({
      shy: '{n} is shy, so it may take a while before they want to play or explore.',
      brave: '{n} is brave: expect exploring, and maybe things being knocked over.',
      aggressive: '{n} can be grumpy. Be patient and trust will grow.',
      sweet: '{n} is sweet and loves attention.',
      playful: '{n} is playful and loves toys.',
      lazy: '{n} is lazy and loves a good nap.',
      curious: '{n} is curious and will want to check out everything.',
    }[cat.personality], p)}</p>
    <p>${t('<b>Every day</b>, come back to:')}</p>
    <ul class="ticks"><li>${t('Play with {n}: move the toy and let {n} pounce', p)}</li><li>${t('Give {n} food and water <b>three times a day</b>: at breakfast, lunch and dinner. Not all at once!', p)}</li><li>${t('Keep the litter box clean')}</li></ul>
    <p>${t("Teach tricks with hand signals, pet and brush {n} by stroking the fur, and tap things in the five rooms of the house. Don't pester {n} too much, or {n} gets cross and trusts you less. If {n} gets sick, take {n} to the vet. Some cats slip out to the lake: go and find them.", p)}</p>
    <p class="small muted">${t('A new day starts each real day, or when you choose Sleep. {n} ages one year every {year} days, needs the vet every {vet} days, and there are new missions every week. Your house fits {cap} cats, and you can build new rooms to fit up to {max}.', catP(cat, { year: RULES.daysPerYear, vet: RULES.vetInterval, cap: capacity(S), max: RULES.maxCats }))}</p>
    <div class="row-end"><button class="btn primary" data-close>${t("Let's go")}</button></div>`);
}

// ---- cats at home ------------------------------------------------------------
const POSES = ['behind', 'on-sofa', 'on-shelf', 'on-table', 'on-bigbed', 'on-tree', 'in-bed', 'in-box', 'in-wardrobe', 'in-cupboard', 'in-tunnel',
  'eating', 'pounce', 'shake', 'scratching', 'sneeze', 'hunch', 'headshake', 'rub', 'zoomies',
  'in-tub', 'in-sink', 'paw-up', 'in-litter', 'on-gtree', 'on-birdbath', 'digging', 'sunbathe', 'in-hammock', 'in-flowers', 'jump-gate',
  'on-climb', 'in-pit', 'in-wheel', 'on-daybed', 'on-beam', 'in-trunk', 'on-cushions', 'on-bookshelf', 'in-armchair'];
const TRICK_ANIMS = TRICKS.map((tr) => `do-${tr.anim}`);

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
    this.moveTo(x, () => this.say(t('sniff sniff')));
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
    const line = t(pick(ill.lines), catP(c));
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
            toast(t('{n} threw up! Clean up the mess.', catP(c)), 'warn');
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
    const tr = cat.trust / 100;
    const sel = this.id === S.sel;
    // Cats often follow you around; shy ones less so.
    let room = chance(cat.personality === 'shy' ? 0.35 + tr * 0.4 : sel ? 0.65 : 0.4) ? viewRoom : randInt(0, ROOMS.length - 1);
    if (ROOM_IDS[room] === S.home.building) room = 0; // cats keep out of the building site

    if (cat.sick) {
      // Very sick cats stay in bed. Others rest, but keep showing their symptoms.
      if (cat.sickDays >= 2 || chance(0.4)) {
        const spot = S.home.bed ? SPOT.bed : SPOT.ownBed;
        this.pose();
        this.go(spot, 6000, () => { this.pose(S.home.bed ? 'in-bed' : 'on-bigbed'); this.setMood('sleep'); if (chance(0.5)) this.say(t(pick(ILLNESSES[cat.sick].lines), catP(cat))); });
      } else this.symptom();
      return;
    }
    if (S.phase === 'free' && (due(S, cat, 'food') || due(S, cat, 'water')) && chance(0.3)) {
      // Meal time: the cat waits by the bowls and asks for food.
      const food = due(S, cat, 'food');
      this.pose(); this.setMood('calm');
      this.go((food ? SPOT.foodBowl : SPOT.waterBowl) + rand(-30, 30), 2500, () => this.say(t(food ? pick(['Meow! Food?', 'MEOW!', 'mrrrow? (hungry)']) : 'Meow? (thirsty)', catP(cat))));
      return;
    }
    const others = actors.filter((a) => a !== this);
    const options = [
      ['wander', 3],
      ['sit', 2],
      ['hide', p.hide * (1 - tr) * 8],
      ['knock', !S.home.vaseBroken && S.phase === 'free' && room === 0 ? p.knock * 2 : 0],
      ['explore', p.explore * 3],
      ['nap', cat.personality === 'lazy' ? 3 : 1],
      ['toy', S.home.toys.length && room === 0 ? p.play * 2 : 0],
      ['hiss', p.hiss * (1 - tr) * 1.5],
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
        this.go(SPOT[spec.spot], spec.ms || 4500, () => { this.pose(spec.pose || ''); this.setMood(spec.mood || 'calm'); if (spec.line) this.say(t(spec.line, catP(cat)), 2200); });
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
        this.pose(); this.setMood('hiss'); this.busy(2500); this.say(t('Hsss!'));
        later(1800, () => this.setMood('calm'));
        break;
      case 'purr':
        this.pose(); this.setMood('purr'); this.busy(3000); this.say(t('prrr…'));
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
          this.say(t(grumpy ? 'Hsss!' : pick(['mrrp!', '*sniff*', '*head bump*'])));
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
    toast(t('{n} is sneaking towards the garden gate! Tap {n} quickly to stop {n}.', catP(c)), 'warn');
    this.moveTo(SPOT.gate, () => {
      if (!this.escaping) return;
      this.pose('jump-gate');
      this.say(t('Bye!'));
      later(900, () => {
        if (!this.escaping || !this.alive()) return;
        this.escaping = false;
        runAway(S, c);
        this.el.remove();
        actors = actors.filter((x) => x !== this);
        const msg = t('{n} jumped over the garden gate and ran off! A neighbour saw a cat by the lake.', catP(c, { n: c.name }));
        notify(S, msg, 'info');
        toast(`${h(msg)}`, 'warn');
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
    this.pose(); this.setMood('calm'); this.say(t('mrrp?'));
    this.busy(3000);
    toast(t('You caught {n} just in time! No running off today.', catP(c)), 'good');
    afterAction();
  }

  // Cats use the litter box on their own. A dirty box means a mess somewhere else.
  useLitter() {
    this.pose(); this.setMood('calm');
    this.go(SPOT.litter, 4000, () => {
      if (S.home.litter >= RULES.litterUses) {
        this.setMood('hiss'); this.say(t('Ew! Too dirty!'));
        if (chance(0.5) && S.home.messes.length < 3) {
          later(1500, () => {
            if (!this.alive()) return;
            const x = at(roomOf(this.x), rand(150, 450));
            this.moveTo(x, () => {
              S.home.messes.push({ x });
              drawFurniture();
              toast(t('The litter box was too dirty, so {n} made a mess on the floor.', catP(this.cat)), 'warn');
              afterAction();
            });
          });
        }
        return;
      }
      this.pose('in-litter'); this.say(t('*dig dig*'));
      S.home.litter++;
      later(2500, () => { if (!this.alive()) return; this.pose(); drawFurniture(); save(S); renderHomePanel(); });
    });
  }

  unrollPaper() {
    if (S.home.paperRoll) return;
    this.pose('paw-up'); this.say(t('*bat bat bat*'));
    $('.o-paper')?.classList.add('spin');
    later(1400, () => {
      $('.o-paper')?.classList.remove('spin');
      S.home.paperRoll = true;
      drawFurniture();
      this.pose(); this.setMood('happy');
      toast(t('{n} unrolled all the toilet paper!', catP(this.cat)), 'warn');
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
          this.say(t('CRASH!'), 1500);
          this.setMood('happy');
          toast(t('{n} knocked the vase off the shelf!', catP(this.cat)), 'warn');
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
      const tun = $('.o-tunnel');
      tun?.classList.add('rustle');
      this.el.style.transitionDuration = '700ms';
      this.el.classList.toggle('flip', b < a);
      this.el.style.left = `${b}px`;
      this.x = b;
      later(750, () => { tun?.classList.remove('rustle'); this.pose(); this.say(t('zoom!')); });
    });
  }

  // Performs a known trick where the cat is.
  doTrick(trick) {
    this.pose();
    this.setMood('happy');
    this.busy(2600);
    void this.el.offsetWidth;
    this.el.classList.add(`do-${trick.anim}`);
    this.say(`${t(trick.name)}!`, 2000);
    later(1800, () => { this.el.classList.remove(`do-${trick.anim}`); this.fx(HEART, 'heart', 2, 0.2); });
  }
}

function bounceToy() {
  const toy = $('#toys .toy:last-child');
  if (!toy) return;
  toy.classList.remove('bounce');
  void toy.offsetWidth;
  toy.classList.add('bounce');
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
  const i = mealAt(S.clock);
  const nx = nextMeal(S.clock);
  const p = catP(cat);
  const later_ = nx >= 0 ? ` ${t('{meal} is at {time}.', { meal: t(MEALS[nx].name), time: clockStr(MEALS[nx].from) })}` : ` ${t('{n} gets breakfast tomorrow.', p)}`;
  if (i < 0) {
    toast(nx >= 0 ? `${t(kind === 'food' ? "{n} isn't hungry yet." : "{n} isn't thirsty yet.", p)}${later_}` : `${t(kind === 'food' ? "It's too late for dinner now." : "It's too late for water now.")}${later_}`);
    return true;
  }
  if (!mealsFor(cat).includes(i)) { toast(t('{n} only just arrived. Next meal: {meal}.', catP(cat, { meal: nx >= 0 ? t(MEALS[nx].name) : t('tomorrow') }))); return true; }
  const list = kind === 'food' ? cat.daily.meals : cat.daily.drinks;
  if (list.includes(i)) {
    // Too much at once: the cat sniffs the bowl and walks off.
    const a = curActor();
    if (a) {
      a.pose(); a.busy(4000);
      a.moveTo((kind === 'food' ? SPOT.foodBowl : SPOT.waterBowl) - 10, () => { a.say(t('*sniff*… no thanks')); later(1200, () => a.go(a.x + 220, 1500)); });
    }
    const mp = catP(cat, { lmeal: t(MEALS[i].name).toLowerCase(), m: MEALS[i].name });
    toast(`${t(kind === 'food' ? '{n} already had {lmeal}.' : '{n} already had water at {lmeal}.', mp)} ${t('Cats need small meals spread over the day, never all at once.')}${later_}`);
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
  if (v >= 100) {
    annoyance.set(cat.id, { v: 75, t: Date.now() });
    if (a) { a.setMood('hiss'); a.say(t('HSSS!')); a.busy(9000); later(700, () => a.hide()); }
    loseTrust(cat, cat.personality === 'aggressive' ? 6 : 5, t('{n} has had enough of you and runs off to hide.', catP(cat)));
    return true;
  }
  if (v >= 65) {
    if (a) { a.pose('shake'); a.setMood('hiss'); a.say(t(pick(['Hsss!', '*swat*', 'Grrr…']))); a.busy(2500); later(1500, () => a.alive() && a.pose()); }
    // Trust drops at most every couple of seconds, so a burst of taps isn't a flood of messages.
    const prev = annoyance.get(cat.id);
    if (!prev.warned || Date.now() - prev.warned > 2500) {
      prev.warned = Date.now();
      loseTrust(cat, 2, t('{n} is annoyed. Leave {n} alone for a while.', catP(cat)));
    }
    return true;
  }
  if (v >= 40 && a) { a.say(t(pick(['…mrrr', '*tail flick*', '*ears back*']))); }
  return false;
}
function loseTrust(cat, amount, why) {
  cat.trust = clamp(cat.trust - amount, 0, 100);
  actorOf(cat.id)?.fx(`<span class="fx-heart">${BROKEN_HEART}</span>`, 'heart', 1, 0.2);
  toast(`${why} <b class="trust-down">${t('Trust −{amount}', { amount })}</b>`, 'warn');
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
  const msg = t('A neighbour called: {n} got out of the house and is down by the lake!', catP(c, { n: c.name }));
  notify(S, msg, 'info');
  toast(h(msg), 'warn');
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
      <h2>${t('Kitchen cupboard')}</h2>
      <ul class="supplies">
        ${foods.length ? foods.map(([id, n]) => `<li>${h(t(itemById(id).name))}: ${t('{count} meals', { count: n })}</li>`).join('') : `<li>${t('No cat food')}</li>`}
        <li>${t('Treats: {count}', { count: S.pantry.treats })}</li>
        <li>${t('Catnip: {count}', { count: S.pantry.catnip })}</li>
      </ul>
      ${paperHTML()}
      <div class="row-end"><button class="btn primary" data-close>${t('Close')}</button></div>`);
  },

  feed() {
    const cat = cur();
    if (mealRefused(cat, 'food')) return;
    const foods = Object.entries(S.pantry.foods).filter(([, n]) => n > 0);
    if (!foods.length) {
      if (S.bag.some((id) => itemById(id).kind === 'food')) return toast(t('Put down the food from your bag first.'));
      return toast(t('You are out of cat food. Buy some at the supermarket.'), 'warn');
    }
    if (foods.length === 1) return doFeed(foods[0][0]);
    const m = modal(`<h2>${t('Which food for {n}?', catP(cat))}</h2>${paperHTML([cat])}<div class="choice-list">${foods.map(([id, n]) => {
      const it = itemById(id);
      return `<button class="choice" data-food="${id}">${itemSVG(it)}<span><b>${h(t(it.name))}</b><small>${t('Contains {list} · {count} left', { list: listJoin(it.ingredients.map((x) => t(x))), count: n })}</small></span></button>`;
    }).join('')}</div><div class="row-end"><button class="btn ghost" data-close>${t('Cancel')}</button></div>`);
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
      a.pose('eating'); a.say(t('lap lap lap'));
      a.fx('<b></b>', 'splash', 3, 0.9);
      later(2500, () => { a.pose(); a.setMood('purr'); S.home.waterBowl = 0.6; drawFurniture(); });
    }));
    afterAction();
  },

  async play() {
    const cat = cur();
    const a = curActor();
    if (!S.home.toys.length) return toast(t('Put a toy down first. You can buy toys at the supermarket.'), 'warn');
    if (cat.sick) { a?.symptom(); return toast(t('{n} is too sick to play. Take {n} to the vet.', catP(cat)), 'warn'); }
    const { catches } = await playSession({ cat, toys: S.home.toys.filter((id, i, arr) => arr.indexOf(id) === i), willing: willing(cat, 'play') });
    if (!catches) {
      cat.trust = clamp(cat.trust + 1, 0, 100);
      toast(t("{n} didn't catch the toy this time. Wiggle it near the floor, close to {n}.", catP(cat)));
      return afterAction();
    }
    cat.daily.played++;
    cat.happiness = clamp(cat.happiness + 4 + catches * 2, 0, 100);
    cat.trust = clamp(cat.trust + 2 + catches, 0, 100);
    track(S, 'plays');
    if (cat.daily.played === 3) track(S, 'play3days');
    toast(t('You played with {n}: {count} catches!', catP(cat, { count: catches })), 'good');
    if (a) { a.setMood('happy'); a.say(t(pick(['again!', 'mrrrow!', 'prrr']))); a.fx(HEART, 'heart', 2, 0.2); }
    afterAction();
  },

  async pet() {
    const cat = cur();
    const a = curActor();
    const { done, fill, swats } = await strokeSession({ cat, tool: 'hand', willing: willing(cat, 'pet') });
    if (fill > 0.3) {
      cat.happiness = clamp(cat.happiness + Math.round(fill * 6), 0, 100);
      cat.trust = clamp(cat.trust + Math.round(fill * 3) - swats, 0, 100);
      if (done) track(S, 'pets');
      if (a) { a.setMood('purr'); a.say(t('prrrrr…')); a.fx(HEART, 'heart', 3, 0.2); }
    } else if (swats && a) { a.setMood('hiss'); a.say(t('Hsss!')); }
    if (done) toast(t('{n} loved being petted.', catP(cat)), 'good');
    afterAction();
  },

  async brush() {
    const cat = cur();
    const a = curActor();
    const { done, fill } = await strokeSession({ cat, tool: 'brush', willing: willing(cat, 'pet') });
    if (fill > 0.3) cat.happiness = clamp(cat.happiness + Math.round(fill * 8), 0, 100);
    if (done) {
      track(S, 'brushes');
      toast(t("{n}'s coat is shiny!", catP(cat)), 'good');
      if (a) { a.setMood('purr'); a.say(t('so fluffy…')); a.el.classList.add('shiny'); later(2500, () => a.el.classList.remove('shiny')); }
    }
    afterAction();
  },

  treat() {
    const cat = cur();
    const a = curActor();
    if (!S.pantry.treats || !a) return;
    if ((cat.badFoods || []).includes('treats')) {
      a.say(t('*sniff*… Hsss!')); a.setMood('hiss');
      return loseTrust(cat, 2, t('{n} remembers the treats made {n} itchy.', catP(cat)));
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
      a.setMood('happy'); a.say(t('nom!'));
      afterAction();
    });
    afterAction();
  },

  catnip() {
    const cat = cur();
    const a = curActor();
    if (!S.pantry.catnip || !a) return;
    if (cat.daily.catnip) return toast(t("{n} had catnip today already. Too much isn't good.", catP(cat)));
    if (cat.sick) return toast(t('{n} is too sick for catnip.', catP(cat)), 'warn');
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
        a.say(t('prrrrrr!'));
        later(1400, () => { a.pose(); a.setMood('purr'); a.fx(HEART, 'heart', 3, 0.2); });
      }
    };
    step();
    toast(t('{n} goes wild for the catnip!', catP(cat)), 'good');
  },

  teach() {
    const cat = cur();
    const left = TRICKS.filter((tr) => !cat.tricks.includes(tr.name));
    if (!left.length) return toast(t('{n} already knows every trick!', catP(cat)));
    if (cat.sick) return toast(t('{n} is too sick to learn tricks. Visit the vet first.', catP(cat)), 'warn');
    if (cat.daily.lessons >= RULES.trainingPerDay) return toast(t('{n} is tired of lessons. Try again tomorrow.', catP(cat)));
    const prog = cat.trickProgress || (cat.trickProgress = {});
    const m = modal(`
      <h2>${t('Teach {n} a trick', catP(cat))}</h2>
      <p class="small muted">${t('Show the hand signals, then praise {n} the moment {n} gets it right. Sessions left today: {count}.', catP(cat, { count: RULES.trainingPerDay - cat.daily.lessons }))}</p>
      ${cat.tricks.length ? `<p class="small">${t('Known: <b>{list}</b>', { list: listJoin(cat.tricks.map((x) => t(x))) })}</p>` : ''}
      <div class="trick-list">${left.map((tr) => `<button class="trick-pick" data-trick="${h(tr.name)}">
          <b>${h(t(tr.name))}</b>
          <span class="sig-row">${tr.signals.map((s) => `<i style="--c:${SIGNALS[s].color}">${SIGNALS[s].svg}</i>`).join('')}</span>
          <span class="bar"><i style="width:${((prog[tr.name] || 0) / tr.reps) * 100}%"></i></span>
          <small>${prog[tr.name] || 0}/${tr.reps} · ${t(tr.signals.length <= 2 ? 'easy' : tr.signals.length === 3 ? 'medium' : 'hard')}</small>
        </button>`).join('')}</div>
      <div class="row-end"><button class="btn ghost" data-close>${t('Close')}</button></div>`);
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
        notify(S, t('{n} learned a new trick: {trick}.', catP(cat, { n: cat.name, trick: t(trick.name) })), 'mission');
        toast(t('{n} learned <b>{trick}</b>! Use “Show a trick” to show it off.', catP(cat, { trick: h(t(trick.name)) })), 'good');
        curActor()?.doTrick(trick);
      }
      afterAction();
    });
  },

  show() {
    const cat = cur();
    const a = curActor();
    if (!cat.tricks.length || !a) return;
    if (cat.sick) return toast(t('{n} is too sick to do tricks.', catP(cat)), 'warn');
    const m = modal(`<h2>${t('Which trick should {n} do?', catP(cat))}</h2><div class="trick-grid">${cat.tricks.map((x) => `<button class="btn" data-show="${h(x)}">${h(t(x))}</button>`).join('')}</div>
      <div class="row-end"><button class="btn ghost" data-close>${t('Cancel')}</button></div>`);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-show]');
      if (!b) return;
      closeModal();
      const trick = trickByName(b.dataset.show);
      showRoomOf(a.x);
      if (!chance(clamp(willing(cat, 'learn') + 0.45, 0, 0.97))) {
        a.setMood('calm'); a.say('…'); a.busy(2500);
        toast(t('{n} pretends not to hear you. Cats!', catP(cat)));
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
      toast(t('That was the last dose: {n} is completely better!', catP(cat)), 'good');
      notify(S, t('{n} finished the medicine and is healthy again.', catP(cat, { n })), 'vet');
      if (a) { a.setMood('happy'); a.say(t('prrr!')); a.fx(HEART, 'heart', 4, 0.2); }
    } else {
      toast(t('Medicine given. {count} more days to go.', { count: cat.meds.left }), 'good');
      if (a) { a.setMood('calm'); a.say(t('*lick lick*')); }
    }
    afterAction();
  },

  walk() {
    const cat = cur();
    if (cat.daily.walked) return toast(t('You already went for a walk with {n} today.', catP(cat)));
    if (cat.sick) return toast(t('{n} is too sick for a walk.', catP(cat)), 'warn');
    const a = curActor();
    if (!chance(willing(cat, 'walk'))) {
      cat.trust = clamp(cat.trust + 2, 0, 100);
      if (a) { a.pose(); a.busy(5000); a.hide(); }
      toast(t("{n} doesn't want to go outside yet. Build more trust and try again.", catP(cat)));
      afterAction();
      return;
    }
    cat.daily.walked = true;
    cat.happiness = clamp(cat.happiness + 10, 0, 100);
    cat.health = clamp(cat.health + 3, 0, 100);
    track(S, 'walks');
    afterAction();
    const event = pick(season() === 'winter' ? [
      ['bird', '{n} spotted a bird and made funny chattering noises.'],
      ['snow', '{n} tried to catch snowflakes!'],
      ['snow', '{n} left little paw prints in the snow.'],
    ] : [
      ['butterfly', '{n} chased a butterfly!'],
      ['bird', '{n} spotted a bird and made funny chattering noises.'],
      ['flower', '{n} stopped to sniff every flower.'],
    ]);
    modal(`
      <div class="walk-scene ev-${event[0]}">
        <div class="sun"></div><div class="hill h1"></div><div class="hill h2"></div>
        <div class="wtree t1">${TREE(0)}</div><div class="wtree t2">${TREE(1)}</div><div class="wtree t3">${TREE(0)}</div>
        <div class="path"></div><div class="walk-flowers"></div>
        <div class="critter"></div>
        ${weatherHTML(0.5)}
        <div class="walkers"><div class="walker-person">${ownerSVG(S.owner, 'leash')}</div><div class="leash"></div><div class="walker-cat">${catWalkSVG(cat, 'w')}</div></div>
      </div>
      <p class="center">${t(event[1], catP(cat))} ${cat.personality === 'brave' || cat.personality === 'curious' ? t('{n} loved exploring.', catP(cat)) : t('{n} enjoyed the fresh air.', catP(cat))}</p>
      <div class="row-end"><button class="btn primary" data-close>${t('Back home')}</button></div>`, { cls: 'walk-modal' });
  },

  lake: () => travel('lake'),
  build: () => showBuild(),
  playToys: () => showPlayToys(),

  // Skip ahead to the next meal time.
  wait() {
    const nx = nextMeal(S.clock);
    if (nx < 0) return toast(t('There are no more meal times today. Time to sleep.'));
    const left = home().filter((c) => due(S, c, 'food') || due(S, c, 'water'));
    const doWait = () => {
      const box = document.createElement('div');
      box.className = 'night day-skip';
      box.innerHTML = `<div class="night-moon">${CLOCK_ICON}</div><p>${t('Time passes…')} ${t('{meal} at {time}', { meal: t(MEALS[nx].name), time: clockStr(MEALS[nx].from) })}</p>`;
      $('#app').appendChild(box);
      setTimeout(() => {
        passTime(MEALS[nx].from - S.clock);
        box.classList.add('out');
        setTimeout(() => box.remove(), 900);
        afterAction();
      }, 1200);
    };
    if (!left.length) return doWait();
    const now = MEALS[mealAt(S.clock)];
    const m = modal(`<h2>${t('Wait until {lmeal}?', { lmeal: t(MEALS[nx].name).toLowerCase(), m: MEALS[nx].name })}</h2><p>${t('{names} still needs {what}.', { names: listJoin(left.map((c) => h(c.name))), count: left.length, what: now ? t(now.name).toLowerCase() : t('food and water'), m: now?.name })} ${t(left.length === 1 ? 'If you wait, that meal is missed.' : 'If you wait, those meals are missed.')}</p>
      <div class="row-end"><button class="btn ghost" data-close>${t('Not yet')}</button><button class="btn primary" id="wait-anyway">${t('Wait anyway')}</button></div>`);
    m.querySelector('#wait-anyway').onclick = () => { closeModal(); doWait(); };
  },

  litter() {
    if (!S.home.litter) return toast(t('The litter box is already clean.'));
    showRoomOf(SPOT.litter);
    owner(SPOT.litter - 80, 'reach', 1800);
    houseProp(SCOOP, 'scoop', SPOT.litter - 30, 1700);
    later(1600, () => {
      S.home.litter = 0;
      drawFurniture();
      for (const c of home()) c.happiness = clamp(c.happiness + 2, 0, 100);
      toast(t('You cleaned the litter box. Fresh!'), 'good');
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
      toast(t('You rolled the toilet paper back up.'));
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
      toast(t('You swept up the pieces and put a new vase on the shelf.'));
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
      if (c.away) { missing.push(t('{n} is still out at the lake', catP(c))); continue; }
      if (!d.played && !selfPlay(S)) m.push(t('play'));
      const slots = mealsFor(c);
      const food = slots.filter((i) => !d.meals.includes(i) && MEALS[i].to > S.clock).length;
      const water = slots.filter((i) => !d.drinks.includes(i) && MEALS[i].to > S.clock).length;
      if (food) m.push(t('{count} meals', { count: food }));
      if (water) m.push(t('water {count}×', { count: water }));
      if (c.meds && !d.medsGiven) m.push(t('medicine'));
      if (m.length) missing.push(`${h(c.name)}: ${listJoin(m)}`);
    }
    const sick = S.cats.filter((c) => c.sick);
    if (!missing.length && !sick.length) return doSleep();
    const m = modal(`
      <h2>${t('Go to sleep?')}</h2>
      ${missing.length ? `<p>${t('Still to do today:')}</p><ul class="ticks">${missing.map((x) => `<li>${x}</li>`).join('')}</ul><p>${t('Skipping care makes your cats less healthy and happy.')}</p>` : ''}
      ${sick.length ? `<p class="warn-line">${t('{names} is sick and will get worse overnight.', catP(sick[0], { names: listJoin(sick.map((c) => h(c.name))), count: sick.length }))}</p>` : ''}
      <div class="row-end"><button class="btn ghost" data-close>${t('Not yet')}</button><button class="btn primary" id="sleep-anyway">${t('Sleep anyway')}</button></div>`);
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
    toast(t('All clean!'));
    afterAction();
  });
}

function doFeed(id) {
  const cat = cur();
  const a = curActor();
  const it = itemById(id);
  pour('food', it.color);
  owner(SPOT.foodBowl - 70, 'reach', 1700);
  if ((cat.badFoods || []).includes(id)) {
    // The cat remembers food that made it itchy, and doesn't like that you served it again.
    later(1100, () => { S.home.foodBowl = 1; drawFurniture(); });
    a.pose(); a.busy(5000);
    later(900, () => a.moveTo(SPOT.foodBowl - 10, () => {
      a.say(t('*sniff*… Hsss!')); a.setMood('hiss');
      later(1200, () => { a.go(SPOT.foodBowl + 260, 1500); loseTrust(cat, 3, t("{n} remembers that {item} made {n} itchy and won't touch it.", catP(cat, { item: h(t(it.name).toLowerCase()) }))); });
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
    a.pose('eating'); a.say(t(nibble ? '*sniff*… *nibble*' : 'nom nom'));
    if (!nibble) a.fx('<b></b>', 'crumb', 3, 0.9);
    later(2500, () => {
      a.pose();
      S.home.foodBowl = nibble ? 0.7 : 0.25;
      drawFurniture();
      if (nibble) toast(t('{n} only nibbles: the upset tummy spoils the appetite.', catP(cat)));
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
  later(1200, () => loseTrust(cat, 8, t('{n} feels itchy and blames you.', catP(cat))));
  if (a) { a.setMood('hiss'); a.pose('shake'); a.say(t('*scratch scratch*'), 2200); a.fx('<b></b>', 'itch', 4, 0.5); }
  const msg = t("{n} is allergic to {list}! Check the vet's allergy note.", catP(cat, { n: cat.name, list: listJoin(hit.map((x) => t(x))) }));
  toast(h(msg), 'warn');
  notify(S, msg, 'sick');
  if (chance(0.5) && makeSick(S, cat, 'allergy')) {
    notify(S, t('{n} is sick from an allergic reaction. Visit the vet.', catP(cat, { n: cat.name })), 'sick');
    later(2400, () => a?.redraw());
  }
  return true;
}

function doSleep() {
  const night = document.createElement('div');
  night.className = 'night';
  night.innerHTML = `<div class="night-moon">${ICONS.moon}</div><p>${t('Good night…')}</p>`;
  $('#app').appendChild(night);
  setTimeout(() => {
    const msgs = advanceDay(S);
    save(S);
    go('home');
    night.classList.add('out');
    setTimeout(() => night.remove(), 900);
    showMorning(msgs);
    const urgent = msgs.filter((m) => URGENT.test(m));
    if (urgent.length && document.hidden) systemNotify(urgent[0]);
  }, 1400);
}

function showMorning(msgs, away = false) {
  const sick = S.phase === 'free' ? S.cats.filter((c) => c.sick) : [];
  const m = modal(`
    <h2>${t('Good morning! Day {day}', { day: S.day })}</h2>
    <ul class="morning">${msgs.map((x) => `<li class="${URGENT.test(x) ? 'bad' : ''}">${h(x)}</li>`).join('')}</ul>
    ${S.cats.length && S.phase === 'free' ? `<p class="small muted">${t('Today: play with {names}, and give food and water at breakfast, lunch and dinner.', { names: listJoin(S.cats.map((c) => h(c.name))), count: S.cats.length })}</p>` : ''}
    <div class="row-end">${sick.map((c) => `<button class="btn" data-vet="${c.id}">${t('Take {n} to the vet', catP(c))}</button>`).join('')}<button class="btn primary" data-close>${t('Start the day')}</button></div>`, { cls: away ? 'away' : '', onClose: () => setTimeout(celebrateBirthdays, 250) });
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
      <div class="bday-cats">${list.map(({ cat, age }) => `<div class="bday-cat"><div class="bday-pic"><div class="bday-hat">${PARTY_HAT}</div>${catSVG(cat, 'happy', `bd${cat.id}`)}</div><b>${h(cat.name)}</b><small>${t('now {count} years old', catP(cat, { count: age }))}</small></div>`).join('')}</div>
      <div class="bday-cake">${CAKE}</div>
      <h2>${t('Happy birthday, {names}!', { names: one ? h(list[0].cat.name) : listJoin(list.map((x) => h(x.cat.name))) })}</h2>
      <p>${one ? t('{n} is {count} years old today. Give {n} some extra cuddles today!', catP(list[0].cat, { count: list[0].age })) : t('{count} birthdays on the same day. Give them some extra cuddles today!', { count: list.length })}</p>
      <div class="row-end"><button class="btn ghost" id="bday-more">${t('More confetti!')}</button><button class="btn primary" data-close>${t('Hooray!')}</button></div>
    </div>`, {
    cls: 'bday-modal',
    onClose: () => list.forEach(({ cat }, i) => later(300 + i * 400, () => { const a = actorOf(cat.id); if (a) { a.setMood('happy'); a.say(t('mrrrow!'), 2200); a.fx(HEART, 'heart', 3); } })),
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
    <h2>${t('Week {week} missions', { week: wk.number })}</h2>
    <p class="small muted">${t('Days {from} to {to}. Each mission pays {money}. A new list arrives every week.', { from: start, to: start + 6, money: euro(RULES.missionReward) })}</p>
    <ul class="missions">${wk.missions.map((m) => {
      const def = missionDef(m.id);
      const prog = Math.min(wk.progress[def.metric] || 0, def.target);
      const needsHarness = def.metric === 'walks' && !S.owned.harness;
      const needsBrush = def.metric === 'brushes' && !S.owned.brush;
      const needsTreats = def.metric === 'treats' && !S.pantry.treats;
      return `<li class="${m.done ? 'done' : ''}">
        <div class="m-head">${m.done ? ICONS.check : ICONS.star}<span>${h(t(def.text))}</span><b>${prog}/${def.target}</b></div>
        <div class="bar"><i style="width:${(prog / def.target) * 100}%"></i></div>
        ${needsHarness ? `<small>${t('Needs a harness &amp; leash from the supermarket.')}</small>` : ''}
        ${needsBrush ? `<small>${t('Needs a grooming brush from the supermarket.')}</small>` : ''}
        ${needsTreats ? `<small>${t('Needs treats from the supermarket.')}</small>` : ''}
      </li>`;
    }).join('')}</ul>
    <div class="row-end"><button class="btn primary" data-close>${t('Close')}</button></div>`);
}

function catCard(cat) {
  const daysToBirthday = RULES.daysPerYear - cat.ageDays;
  return `<div class="cat-card">
      <div class="cat-card-art">${catSVG(cat, cat.sick ? 'sick' : 'calm', `b${cat.id}`)}</div>
      <dl>
        <dt>${t('Name')}</dt><dd>${h(cat.name)} <span class="sex" title="${t(cat.sex === 'f' ? 'Female' : 'Male')}">${cat.sex === 'f' ? '♀' : '♂'}</span>${cat.dream ? ` <span class="dream-tag" title="${t('Dream cat')}">✦ ${t('Dream cat')}</span>` : ''}</dd>
        <dt>${t('Age')}</dt><dd>${ageLabel(cat)} · ${t('next birthday in {count} days', { count: daysToBirthday })}</dd>
        <dt>${t('Race')}</dt><dd>${raceLabel(cat)}</dd>
        <dt>${t('Personality')}</dt><dd>${t(PERSONALITIES[cat.personality].label, catP(cat))}</dd>
        ${cat.sick ? `<dt>${t('Health')}</dt><dd class="sick-tag">${t('Sick: {hint}', catP(cat, { hint: h(t(ILLNESSES[cat.sick].hint, catP(cat))) }))}</dd>` : ''}
        ${cat.vetDone ? `<dt>${t('Scars')}</dt><dd>${cat.hidden.scars ? h(t(cat.hidden.scars)) : t('None')}</dd>
        <dt>${t('Sick risk')}</dt><dd>${t(cap(cat.hidden.sickRisk))}</dd>
        <dt>${t('Next vet visit')}</dt><dd>${t('Day {day}', { day: cat.nextVetDay })}</dd>` : `<dt>${t('Vet')}</dt><dd>${t('Not examined yet', catP(cat))}</dd>`}
        <dt>${t('Tricks')}</dt><dd>${cat.tricks.length ? listJoin(cat.tricks.map((x) => t(x))) : t('None yet')}</dd>
      </dl>
    </div>`;
}

function showBag() {
  const foods = Object.entries(S.pantry.foods).filter(([, n]) => n > 0);
  const m = modal(`
    <h2>${t('Your bag')}</h2>
    ${S.cats.map(catCard).join('')}
    ${paperHTML()}
    <h3>${t('Supplies')}</h3>
    <ul class="supplies">
      ${foods.length ? foods.map(([id, n]) => `<li>${h(t(itemById(id).name))}: ${t('{count} meals', { count: n })}</li>`).join('') : `<li>${t('No cat food')}</li>`}
      <li>${t('Treats: {count}', { count: S.pantry.treats })}</li>
      ${S.pantry.catnip ? `<li>${t('Catnip: {count}', { count: S.pantry.catnip })}</li>` : ''}
      ${S.owned.brush ? `<li>${t('Grooming brush')}</li>` : ''}
      ${S.owned.harness ? `<li>${h(t('Harness & leash'))}</li>` : ''}
      ${S.home.furniture.map((id) => `<li>${h(t(itemById(id).name))}</li>`).join('')}
      ${S.bag.length ? `<li>${t('Not put down yet: {list}', { list: listJoin(S.bag.map((id) => t(itemById(id).name))) })}</li>` : ''}
    </ul>
    <h3>${t('Language')}</h3>
    ${langSwitch()}
    <div class="row-between">
      <button class="btn ghost danger" id="new-game">${t('New game')}</button>
      <span><button class="btn" id="bag-build">${t('Build a room')}</button> <button class="btn" id="bag-look">${t('Change your look')}</button> <button class="btn primary" data-close>${t('Close')}</button></span>
    </div>`);
  m.querySelector('#bag-look').onclick = () => { closeModal(); showLook(); };
  for (const b of m.querySelectorAll('[data-lang]')) b.onclick = () => { changeLang(b.dataset.lang); showBag(); };
  m.querySelector('#bag-build').onclick = () => { closeModal(); showBuild(); };
  m.querySelector('#new-game').onclick = () => {
    const c = modal(`<h2>${t('Start a new game?')}</h2><p>${t('This deletes your progress with {names}.', { names: listJoin(S.cats.map((x) => h(x.name))), count: S.cats.length })}</p>
      <div class="row-end"><button class="btn ghost" data-close>${t('Cancel')}</button><button class="btn primary danger" id="confirm-new">${t('Start over')}</button></div>`);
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
  const btn = `<button class="linklike" data-act="build">${t('Build a new room')}</button>`;
  if (S.cats.length < cap) return `<p class="small muted adopt-hint">${t('Room for more cats: visit the cat asylum on the map ({count}/{cap}).', { count: S.cats.length, cap })}${more ? ` ${btn}` : ''}</p>`;
  if (more && !S.home.building) return `<p class="small muted adopt-hint">${t('Your house is full ({count}/{cap} cats). {button} to fit another cat.', { count: S.cats.length, cap, button: btn })}</p>`;
  return '';
}

function houseFull() {
  sceneEl.classList.remove('zoomed'); // leaving the cat close-up in the asylum
  const more = S.home.rooms.length < HOUSE_ROOMS.length;
  const m = modal(`<h2>${t('Your house is full')}</h2>
    <p>${t('Your house fits {cap} cats, and you have {count}.', { cap: capacity(S), count: S.cats.length })} ${S.home.building ? t('The builders are still working on your new room: go home and help them finish it.') : more ? t('Build a new room to make space for one more cat.') : t('{max} cats is the most you can care for.', { max: RULES.maxCats })}</p>
    <div class="row-end"><button class="btn ghost" data-close>${t('OK')}</button>${more && !S.home.building ? `<button class="btn primary" id="full-build">${t('Build a room')}</button>` : ''}</div>`);
  m.querySelector('#full-build')?.addEventListener('click', () => { closeModal(); showBuild(); });
}

// A small picture of a room: the real room, scaled down.
const roomPreview = (id) => `<div class="bp-room"><div class="bp-inner">${roomHTML(id, 0)}</div></div>`;

function showBuild() {
  if (S.home.building) {
    const r = HOUSE_ROOMS.find((x) => x.id === S.home.building);
    return toast(t('The builders are working on the {room}. Go home and help them finish it.', { room: h(t(r.name).toLowerCase()) }));
  }
  const cap = capacity(S);
  const m = modal(`
    <h2>${t('Build a new room')}</h2>
    <p>${t('Your house fits <b>{cap} cats</b> and you have {count}. Every new room makes space for one more cat, up to {max}. You have {money}.', { cap, count: S.cats.length, max: RULES.maxCats, money: euro(S.money) })}</p>
    <div class="blueprints">${HOUSE_ROOMS.map((r) => {
      const built = S.home.rooms.includes(r.id);
      return `<div class="blueprint ${built ? 'built' : ''}">
        ${roomPreview(r.id)}
        <div class="bp-text"><h3>${t(r.name)}</h3><p class="small muted">${t(r.note)}</p></div>
        <div class="bp-foot">${built && r.id === 'playroom' && S.home.building !== 'playroom' ? (S.home.playToys ? `<span class="tag">${t('Upgraded')}</span>` : `<b>${euro(PLAY_TOYS_PRICE)}</b><button class="btn small primary" data-toys>${t('Upgrade: self-playing toys')}</button>`) : built ? `<span class="tag">${t('Built')}</span>` : `<b>${euro(r.price)}</b><button class="btn small primary" data-build="${r.id}" ${S.money < r.price ? 'disabled' : ''}>${t('Build · +1 cat')}</button>`}</div>
      </div>`;
    }).join('')}</div>
    <div class="row-end"><button class="btn ghost" data-close>${t('Close')}</button></div>`, { cls: 'build-modal' });
  const fitPreviews = () => m.querySelectorAll('.bp-room').forEach((el) => { el.firstElementChild.style.transform = `scale(${el.clientWidth / ROOM_W})`; });
  requestAnimationFrame(fitPreviews);
  setTimeout(fitPreviews, 300); // after the modal's opening animation
  m.addEventListener('click', (e) => {
    if (e.target.closest('[data-toys]')) { closeModal(); showPlayToys(); return; }
    const b = e.target.closest('[data-build]');
    if (!b) return;
    const r = HOUSE_ROOMS.find((x) => x.id === b.dataset.build);
    if (S.money < r.price) return toast(t('You need {price} but have {money}.', { price: euro(r.price), money: euro(S.money) }), 'warn');
    S.money -= r.price;
    S.home.rooms.push(r.id);
    S.home.building = r.id;
    buildNails = { done: 0 };
    save(S);
    closeModal();
    updateChrome();
    if (S.scene === 'home') go('home');
    else toast(t('The builders are on their way! Go home to help build the {room}.', { room: h(t(r.name).toLowerCase()) }), 'good');
  });
}

// The playroom upgrade: a robot mouse and a laser dot keep the cats busy every day.
function showPlayToys() {
  if (S.home.playToys) return toast(t('The robot mouse is already zooming around the playroom.'));
  const m = modal(`<h2>${t('Self-playing toys')}</h2>
    <div class="toys-pic">${ROBOT_MOUSE}</div>
    <p>${t('A robot mouse that zooms around the playroom and a laser dot that dances on the wall. Your cats play with them by themselves every day, so play time is taken care of even on a busy day.')}</p>
    <p class="small muted">${t('Playing together still makes your cats happiest and teaches them to trust you.')}</p>
    <p>${t('Price: {price}. You have {money}.', { price: euro(PLAY_TOYS_PRICE), money: euro(S.money) })}</p>
    <div class="row-end"><button class="btn ghost" data-close>${t('Not now')}</button><button class="btn primary" id="toys-buy" ${S.money < PLAY_TOYS_PRICE ? 'disabled' : ''}>${t('Upgrade the playroom')}</button></div>`);
  m.querySelector('#toys-buy').addEventListener('click', () => {
    if (S.money < PLAY_TOYS_PRICE) return toast(t('You need {price} but have {money}.', { price: euro(PLAY_TOYS_PRICE), money: euro(S.money) }), 'warn');
    S.money -= PLAY_TOYS_PRICE;
    S.home.playToys = true;
    save(S);
    closeModal();
    if (S.scene === 'home') { go('home'); showRoomOf(SPOT.robot); }
    updateChrome();
    confetti();
    toast(t('The robot mouse is zooming around the playroom! Your cats will play with it every day.'), 'good');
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
    ${NAIL_SPOTS.map(([x, y], i) => `<button class="bs-nail" data-nail="${i}" style="left:${x}px;top:${y}px" aria-label="${t('Nail {count}', { count: i + 1 })}">${NAIL}</button>`).join('')}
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
    burst(fx, x + 30, y + 10, `<b>${t('BANG!')}</b>`, 'bang', 1);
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
    const msg = t('The {room} is ready! Your house now fits {cap} cats.', { room: t(r.name).toLowerCase(), Room: t(r.name), cap });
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
  ['extras', 'Extras', [['hat', 'Hats and hair things', 'head'], ['neck', 'Round your neck', 'upper'], ['accent', 'Accent colour (bows, hats, scarves, hair ties, prints)']]],
  ['props', 'Props', [['back', 'On your back', 'upper'], ['hold', 'In your hand', 'upper'], ['accent', 'Accent colour (capes, wings, balloons, lollipops)']]],
];
function randomLook() {
  const O = OWNER_OPTIONS;
  const one = (k) => { const v = pick(O[k]); return Array.isArray(v) ? v[0] : v; };
  const look = Object.fromEntries(Object.keys(OWNER_DEFAULT).map((k) => [k, one(k)]));
  if (chance(0.6)) look.glasses = 'none';
  if (chance(0.45)) look.hat = 'none';
  if (chance(0.6)) look.neck = 'none';
  if (chance(0.7)) look.back = 'none';
  if (chance(0.7)) look.hold = 'none';
  if (chance(0.4)) look.pattern = 'plain';
  return look;
}
function showLook() {
  const look = { ...OWNER_DEFAULT, ...S.owner };
  let tab = 'hair';
  const swatchRow = (key, label) => {
    const list = OWNER_OPTIONS[key];
    const custom = !list.includes(look[key]);
    return `<div class="look-row"><span>${label}</span><div class="swatches">${list.map((c) => `<button class="swatch ${look[key] === c ? 'on' : ''}" data-k="${key}" data-v="${c}" style="--c:${c}" aria-label="${t('Colour {c}', { c })}"></button>`).join('')}
      <label class="swatch custom ${custom ? 'on' : ''}" style="--c:${custom ? look[key] : '#fff'}" title="${t('Pick any colour')}"><input type="color" data-color="${key}" value="${look[key]}" aria-label="${t('{label}: any colour', { label })}"><span>+</span></label></div></div>`;
  };
  const thumbRow = (key, label, view) => `<div class="look-row"><span>${label}</span><div class="look-thumbs">${OWNER_OPTIONS[key].map(([v, l]) => `
      <button class="look-thumb ${look[key] === v ? 'on' : ''}" data-k="${key}" data-v="${v}" aria-pressed="${look[key] === v}"><span class="lt-pic">${ownerSVG({ ...look, [key]: v }, 'stand', view)}</span><small>${t(l)}</small></button>`).join('')}</div></div>`;
  const tabBody = () => {
    const [, , rows] = LOOK_TABS.find(([k]) => k === tab);
    const note = tab === 'bottom' && OWNER_DRESSES.includes(look.topStyle) ? `<p class="small muted look-note">${t('Your top covers these. Pick another top to show them.')}</p>` : '';
    return note + rows.map(([key, label, view]) => (view ? thumbRow(key, t(label), view) : swatchRow(key, t(label)))).join('');
  };
  const m = modal(`
    <h2>${t('Your look')}</h2>
    <div class="look">
      <div class="look-preview" id="look-preview">${ownerSVG(look, 'wave')}</div>
      <div class="look-side">
        <div class="look-tabs" role="tablist">${LOOK_TABS.map(([k, l]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}">${t(l)}</button>`).join('')}</div>
        <div class="look-controls" id="look-controls">${tabBody()}</div>
      </div>
    </div>
    <div class="row-between look-actions"><span><button class="btn ghost" id="look-random">${t('Surprise me')}</button> <button class="btn ghost" id="look-reset">${t('Default')}</button></span><span><button class="btn ghost" data-close>${t('Cancel')}</button> <button class="btn primary" id="look-ok">${t('Save')}</button></span></div>`, { cls: 'look-modal' });
  const controls = m.querySelector('#look-controls');
  const redraw = (keepScroll = true) => {
    const y = controls.scrollTop;
    m.querySelector('#look-preview').innerHTML = ownerSVG(look, 'wave');
    controls.innerHTML = tabBody();
    m.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    if (keepScroll) controls.scrollTop = y;
  };
  m.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tab]');
    if (tb) { tab = tb.dataset.tab; redraw(false); return; }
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
    toast(t('New look saved!'), 'good');
  };
}

function showNews() {
  S.unread = 0;
  save(S);
  updateChrome();
  modal(`
    <h2>${t('News')}</h2>
    <ul class="news">${S.notifications.length ? S.notifications.map((n) => `<li class="k-${n.kind}"><small>${t('Day {day}', { day: n.day })}</small>${h(n.text)}</li>`).join('') : `<li>${t('Nothing yet.')}</li>`}</ul>
    <div class="row-end"><button class="btn primary" data-close>${t('Close')}</button></div>`);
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
