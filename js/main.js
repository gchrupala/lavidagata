// Kocie dni: scenes, UI and player actions.
import { RULES, PERSONALITIES, SHOP_ITEMS, TRICKS, itemById, NAMES } from './data.js';
import { catSVG, catWalkSVG, ageLabel, shortAge, raceLabel, moodFor } from './cats.js';
import { ICONS, itemSVG, SOFA, PLANT, SHELF, VASE, SHARDS, WINDOW, bowlSVG, VET, BUILDINGS, LEASH_PERSON, COUNTER, UPPER_CABINETS, TABLE, FRIDGE, BIGBED, BOX, WARDROBE, FRAME, frameSVG, windowSVG, FLOOR_LAMP, WALL_CLOCK, PENDANT, STRING_LIGHTS, TREE, POND, VET_POSTER, VET_CABINET } from './art.js';
import { newState, load, save, clearSave, notify, willing, startWeek, missionDef, track, advanceDay, adoptCat } from './state.js';
import { pick, chance, clamp, euro, escapeHtml as h, todayStr, daysBetween, cap, listJoin, rand } from './util.js';

let S = null;
let cleanup = [];
const $ = (sel, root = document) => root.querySelector(sel);
const sceneEl = $('#scene');
const modalRoot = $('#modal-root');

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
function boot() {
  S = load() || newState();
  setupNav();
  const away = catchUpRealDays();
  if (S.scene === 'intro') {
    intro();
  } else {
    go(S.scene);
    if (away) showMorning(away, true);
  }
  registerServiceWorker();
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
  const urgent = rest.filter((m) => /vet|unwell|sick/i.test(m));
  if (urgent.length) systemNotify(urgent[urgent.length - 1]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene switching and chrome (HUD, nav, objective)
// ---------------------------------------------------------------------------
const SCENES = { asylum: renderAsylum, map: renderMap, vet: renderVet, shop: renderShop, home: renderHome };

function go(name) {
  cleanup.forEach((f) => f());
  cleanup = [];
  closeModal();
  S.scene = name;
  save(S);
  sceneEl.className = `scene scene-${name}`;
  sceneEl.innerHTML = '';
  SCENES[name]();
  updateChrome();
  sceneEl.scrollTop = 0;
}

function every(ms, fn) {
  const t = setInterval(fn, ms);
  cleanup.push(() => clearInterval(t));
}
function later(ms, fn) {
  const t = setTimeout(fn, ms);
  cleanup.push(() => clearTimeout(t));
  return t;
}

let lastMoney = null;
function updateChrome() {
  const cat = S.cat;
  $('#hud').hidden = false;
  $('#hud-day').textContent = `Day ${S.day} · Week ${Math.floor((S.day - 1) / 7) + 1}`;
  $('#hud-cat').innerHTML = cat
    ? `${h(cat.name)} · ${shortAge(cat)}${cat.sick ? ' · <span class="sick-tag">sick</span>' : ''}`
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
  const n = S.cat ? h(S.cat.name) : '';
  switch (S.phase) {
    case 'asylum': return 'Walk past the cages and click a cat to meet it.';
    case 'toVet': return S.scene === 'vet' ? `Have the vet examine ${n}.` : `Take ${n} to the vet. Pick the vet on the map.`;
    case 'toHome': return `Take ${n} home.`;
    case 'toShop': return S.scene === 'shop' ? 'Buy food, a cat bed and a toy, then pay.' : `Leave ${n} at home and go to the supermarket.`;
    case 'unpack': return S.scene === 'home' ? 'Put down your stuff.' : 'Go home and put down your stuff.';
    case 'free': {
      const d = S.daily;
      const chip = (ok, label) => `<span class="chip ${ok ? 'ok' : ''}">${ok ? ICONS.check : ''}${label}</span>`;
      let extra = '';
      if (S.cat.sick) extra = `<span class="chip warn">${n} is sick: visit the vet</span>`;
      else if (S.cat.nextVetDay && S.cat.nextVetDay <= S.day) extra = '<span class="chip warn">Vet check-up due</span>';
      return `<span class="obj-label">Today</span>${chip(d.played > 0, `Play${d.played ? ` ×${d.played}` : ''}`)}${chip(d.fed, 'Food')}${chip(d.watered, 'Water')}${extra}`;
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
}

// ---------------------------------------------------------------------------
// Modals and toasts
// ---------------------------------------------------------------------------
function modal(html, { cls = '', locked = false, onClose = null } = {}) {
  modalRoot.innerHTML = `<div class="backdrop"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  const back = modalRoot.firstElementChild;
  const m = back.firstElementChild;
  const close = () => { closeModal(); onClose && onClose(); };
  back.addEventListener('click', (e) => {
    if (e.target === back && !locked) close();
    if (e.target.closest('[data-close]')) close();
  });
  requestAnimationFrame(() => back.classList.add('show'));
  return m;
}
function closeModal() {
  modalRoot.innerHTML = '';
}

function toast(text, kind = '') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.innerHTML = text;
  const box = $('#toasts');
  while (box.children.length >= 3) box.firstElementChild.remove();
  box.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3700);
}

function systemNotify(text) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  navigator.serviceWorker?.getRegistration().then((reg) => {
    if (reg) reg.showNotification('Kocie dni', { body: text, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' });
  }).catch(() => {});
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
  sceneEl.innerHTML = `
    <div class="asylum">
      <div class="asylum-sign">Cat Asylum</div>
      <div class="corridor-wrap">
        <button class="walk walk-left" aria-label="Walk left">${ICONS.back}</button>
        <div class="corridor" id="corridor">${S.shelter.map(cageHTML).join('')}</div>
        <button class="walk walk-right" aria-label="Walk right">${ICONS.fwd}</button>
      </div>
      <p class="hint">Scroll or use the arrows to walk past the cages. Click a cat to meet it.</p>
    </div>`;
  const corridor = $('#corridor');
  $('.walk-left').onclick = () => corridor.scrollBy({ left: -260, behavior: 'smooth' });
  $('.walk-right').onclick = () => corridor.scrollBy({ left: 260, behavior: 'smooth' });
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
  const corridor = $('#corridor');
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
  adoptCat(S, cat, name);
  notify(S, `You adopted ${name}.`, 'info');
  save(S);
  toast(`You adopted <b>${h(name)}</b>! Now take ${h(name)} to the vet.`, 'good');
  go('map');
}

// ---------------------------------------------------------------------------
// Map: always three places
// ---------------------------------------------------------------------------
const PLACES = { home: 'Your house', vet: 'Vet', shop: 'Supermarket' };

function lockReason(dest) {
  const n = S.cat?.name;
  switch (S.phase) {
    case 'toVet': return dest === 'vet' ? null : `First, take ${n} to the vet.`;
    case 'toHome': return dest === 'home' ? null : `Take ${n} home first.`;
    case 'toShop': return dest === 'shop' ? null : `Go to the supermarket to buy food, a bed and a toy.`;
    case 'unpack': return dest === 'home' ? null : 'Go home and put down your stuff first.';
    default: return null;
  }
}

function renderMap() {
  sceneEl.innerHTML = `
    <div class="map">
      <div class="clouds" aria-hidden="true"><i></i><i></i><i></i></div>
      <svg class="roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${['edge', 'fill', 'dash'].map((c) => `<path class="${c}" d="M22 74 C35 60 40 40 50 28 M50 28 C60 40 66 62 78 74 M22 74 C40 82 60 82 78 74" />`).join('')}
      </svg>
      <div class="pond" aria-hidden="true">${POND}</div>
      <div class="flowers" aria-hidden="true">${'<i></i>'.repeat(7)}</div>
      <div class="trees" aria-hidden="true">${[0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1].map((k) => `<i>${TREE(k)}</i>`).join('')}</div>
      <h2 class="map-title">Where to?</h2>
      ${Object.entries(PLACES).map(([k, label]) => {
        const lock = lockReason(k);
        return `<button class="place place-${k} ${lock ? 'locked' : ''}" data-dest="${k}">
          ${BUILDINGS[k]}<span>${lock ? ICONS.lock : ''}${label}</span></button>`;
      }).join('')}
    </div>`;
  sceneEl.querySelector('.map').addEventListener('click', (e) => {
    const b = e.target.closest('.place');
    if (!b) return;
    const lock = lockReason(b.dataset.dest);
    if (lock) return toast(lock);
    go(b.dataset.dest);
  });
}

// ---------------------------------------------------------------------------
// Vet
// ---------------------------------------------------------------------------
function renderVet() {
  const cat = S.cat;
  sceneEl.innerHTML = `
    <div class="vet-room">
      <div class="vet-deco v-window" aria-hidden="true">${windowSVG('#8ec5d6', '#5f9fb3')}</div>
      <div class="vet-deco v-poster" aria-hidden="true">${VET_POSTER}</div>
      <div class="vet-deco v-cabinet" aria-hidden="true">${VET_CABINET}</div>
      <div class="vet-sign">${BUILDINGS.vet}<span>Vet clinic</span></div>
      <div class="vet-stage">
        <div class="vet-person">${VET}</div>
        <div class="exam"><div class="exam-cat" style="--s:${cat.size}">${catSVG(cat, cat.sick ? 'sleep' : 'calm', 'v')}</div><div class="exam-table"></div></div>
      </div>
      <div class="card vet-panel" id="vet-panel"></div>
    </div>`;
  const panel = $('#vet-panel');
  if (cat.lastVetDay === S.day) {
    panel.innerHTML = `<p class="speech">${h(cat.name)} already had a check-up today. Come back on <b>day ${cat.nextVetDay}</b>.</p>
      <div class="row-end"><button class="btn primary" data-go="map">Open map</button></div>`;
  } else {
    const greet = cat.sick
      ? `Oh dear, ${h(cat.name)} doesn't look well. Let me examine them.`
      : cat.vetDone ? `Welcome back! Time for ${h(cat.name)}'s check-up.` : `Hello! So this is ${h(cat.name)}. Let's have a look.`;
    panel.innerHTML = `<p class="speech">${greet}</p>
      <div class="row-end"><button class="btn primary" id="exam-btn">Examine ${h(cat.name)}</button></div>`;
    $('#exam-btn').onclick = examine;
  }
  panel.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });
}

function examine() {
  const cat = S.cat;
  const panel = $('#vet-panel');
  panel.innerHTML = '<p class="speech examining">Examining<span>.</span><span>.</span><span>.</span></p>';
  $('.exam-cat').classList.add('being-examined');
  later(1500, () => {
    const first = !cat.vetDone;
    const wasSick = cat.sick;
    cat.vetDone = true;
    cat.lastVetDay = S.day;
    cat.nextVetDay = S.day + RULES.vetInterval;
    if (wasSick) { cat.sick = null; cat.health = clamp(cat.health + 25, 0, 100); }
    else cat.health = clamp(cat.health + 5, 0, 100);
    S.vetPaper = { allergies: cat.hidden.allergies.slice() };
    if (S.phase === 'toVet') S.phase = 'toHome';
    notify(S, `Vet check-up done. Next visit: day ${cat.nextVetDay}.`, 'vet');
    save(S);
    updateChrome();
    $('.exam-cat').classList.remove('being-examined');
    $('.exam-cat').innerHTML = catSVG(cat, 'calm', 'v');
    const risk = cat.hidden.sickRisk;
    const canAskNotif = 'Notification' in window && Notification.permission === 'default';
    panel.innerHTML = `
      <h3>Check-up report · Day ${S.day}</h3>
      <ul class="report">
        <li><span>Scars</span><b>${cat.hidden.scars ? h(cat.hidden.scars) : 'No scars'}</b></li>
        <li><span>Likely to get sick?</span><b class="risk risk-${risk}">${{ low: 'Unlikely (low risk)', medium: 'Sometimes (medium risk)', high: 'Likely (high risk)' }[risk]}</b></li>
        <li><span>Today</span><b>${wasSick ? `Had ${h(wasSick)}: treated` : 'Healthy'}</b></li>
        <li><span>Come back</span><b>Day ${cat.nextVetDay} (every ${RULES.vetInterval} days)</b></li>
      </ul>
      ${first ? `<p class="speech small">Here is a note with ${h(cat.name)}'s allergies. Keep it in mind when you buy food.</p>` : ''}
      ${paperHTML()}
      <div class="row-end">
        ${canAskNotif ? '<button class="btn ghost" id="notif-btn">Turn on reminders</button>' : ''}
        <button class="btn primary" data-go="map">${S.phase === 'toHome' ? `Take ${h(cat.name)} home` : 'Open map'}</button>
      </div>`;
    const nb = $('#notif-btn');
    if (nb) nb.onclick = async () => {
      const r = await Notification.requestPermission();
      nb.remove();
      toast(r === 'granted' ? 'Reminders are on.' : 'Reminders stay off. You will still see them in News.');
    };
  });
}

function paperHTML() {
  if (!S.vetPaper) return '';
  const a = S.vetPaper.allergies;
  return `<div class="paper"><b>Allergy note</b><br>${a.length ? `${h(S.cat.name)} is allergic to: <u>${listJoin(a)}</u>.` : `${h(S.cat.name)} has no known allergies.`}<span class="sig">Dr. Vet</span></div>`;
}

// ---------------------------------------------------------------------------
// Supermarket
// ---------------------------------------------------------------------------
function renderShop() {
  const cart = [];
  const sections = [['food', 'Cat food'], ['bed', 'Cat beds'], ['toy', 'Toys'], ['extra', 'Extras']];
  sceneEl.innerHTML = `
    <div class="shop">
      <div class="shop-main">
        <h2 class="shop-title">${BUILDINGS.shop}<span>Supermarket</span></h2>
        <div class="mobile-only">${paperHTML()}</div>
        ${sections.map(([k, label]) => `
          <section><h3>${label}</h3><div class="shelf-row">
            ${SHOP_ITEMS.filter((i) => i.kind === k).map(itemCard).join('')}
          </div></section>`).join('')}
      </div>
      <aside class="card cart">
        ${S.phase === 'toShop' ? '<div class="shoplist"><b>Shopping list</b><ul id="shoplist"></ul></div>' : ''}
        <div class="desktop-only">${paperHTML()}</div>
        <details class="basket" ${matchMedia('(max-width: 760px)').matches ? '' : 'open'}>
          <summary>Basket <span id="cart-count"></span></summary>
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
      const owned = (it.id === 'brush' && S.owned.brush) || (it.id === 'harness' && S.owned.harness);
      const inCart = cart.includes(it.id) && (it.kind === 'bed' || it.id === 'brush' || it.id === 'harness');
      const btn = card.querySelector('button');
      btn.disabled = owned || inCart;
      btn.textContent = owned ? 'Owned' : inCart ? 'In basket' : 'Add';
    });
  };

  sceneEl.querySelector('.shop-main').addEventListener('click', (e) => {
    const b = e.target.closest('.item-card button');
    if (!b) return;
    cart.push(b.closest('.item-card').dataset.id);
    refresh();
  });
  $('#cart-items').addEventListener('click', (e) => {
    const x = e.target.closest('[data-rm]');
    if (!x) return;
    cart.splice(+x.dataset.rm, 1);
    refresh();
  });
  $('#pay').onclick = () => {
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
    toast(`Paid ${euro(total)}. Your things are in your bag: put them down at home.`, 'good');
    cart.length = 0;
    go('map');
  };
  refresh();
}

function itemCard(it) {
  const extra = it.kind === 'food'
    ? `<small>${it.servings} meals · contains ${listJoin(it.ingredients)}</small>`
    : it.id === 'treats' ? `<small>${it.servings} treats · contains ${listJoin(it.ingredients)}</small>`
    : it.id === 'harness' ? '<small>Needed for walks</small>'
    : it.id === 'brush' ? '<small>For grooming</small>' : '';
  return `<div class="item-card" data-id="${it.id}">
    <div class="item-art">${itemSVG(it)}</div>
    <div class="item-name">${h(it.name)}</div>${extra}
    <div class="item-price">${euro(it.price)}</div>
    <button class="btn small">Add</button>
  </div>`;
}

// ---------------------------------------------------------------------------
// Home: three rooms side by side. The player walks through the house and
// clicks objects to let the cat interact with them.
// ---------------------------------------------------------------------------
// The house is drawn in fixed design units (each room is 1000 x 450) and
// scaled to the screen, so furniture and cat poses line up at any size.
const ROOM_W = 1000;
const HOUSE_H = 450;
const ROOMS = ['Living room', 'Kitchen', 'Bedroom'];
const at = (room, x) => room * ROOM_W + x;
const roomOf = (x) => clamp(Math.floor(x / ROOM_W), 0, ROOMS.length - 1);
const SPOT = {
  window: at(0, 160), plant: at(0, 318), shelf: at(0, 452), toys: at(0, 520), sofa: at(0, 800), hide: at(0, 690),
  cupboard: at(1, 286), foodBowl: at(1, 415), waterBowl: at(1, 505), table: at(1, 670), fridge: at(1, 800),
  ownBed: at(2, 210), bed: at(2, 505), box: at(2, 675), wardrobe: at(2, 922),
};
let actor = null;
let houseScale = 1;
let viewRoom = 0;

// Clickable objects. An option either runs a care action (act) or lets the cat interact (spec).
const interact = (verb, spec) => ({ label: `Let {n} ${verb}`, spec });
const care = (label, act) => ({ label, act });
const OBJECTS = {
  window:    { name: 'Window', options: () => [interact('watch the birds', { spot: 'window', line: '*chatters at the birds*', mood: 'calm', ms: 5000 })] },
  plant:     { name: 'Plant', options: () => [interact('sniff the plant', { spot: 'plant', line: '*nibbles a leaf*', mood: 'calm' })] },
  shelf:     { name: 'Shelf', options: () => (S.home.vaseBroken ? [care('Tidy up the broken vase', 'tidy')] : [interact('jump onto the shelf', { spot: 'shelf', pose: 'on-shelf', trait: 'explore', line: 'mrrp!', knock: true })]) },
  shards:    { name: 'Broken vase', options: () => [care('Tidy up the pieces', 'tidy')] },
  toys:      { name: 'Toys', options: () => [care('Play together', 'play'), interact('play with the toy alone', { spot: 'toys', pose: 'pounce', trait: 'play', line: 'pounce!', toy: true })] },
  sofa:      { name: 'Sofa', options: () => [interact('climb onto the sofa', { spot: 'sofa', pose: 'on-sofa', trait: 'explore', line: 'mrrp?', mood: 'purr' }), interact('scratch the sofa', { spot: 'hide', pose: 'shake', trait: 'play', line: '*scratch scratch*' })] },
  cupboard:  { name: 'Cupboard', options: () => [care('Look in the cupboard', 'pantry'), interact('explore the cupboard', { spot: 'cupboard', pose: 'in-cupboard', trait: 'hide', line: '*sniffs the food*', mood: 'calm' })] },
  foodBowl:  { name: 'Food bowl', options: () => [care('Fill the food bowl', 'feed')] },
  waterBowl: { name: 'Water bowl', options: () => [care('Fill the water bowl', 'water')] },
  table:     { name: 'Kitchen table', options: () => [interact('jump onto the table', { spot: 'table', pose: 'on-table', trait: 'explore', line: '!' })] },
  fridge:    { name: 'Fridge', options: () => [interact('sniff the fridge', { spot: 'fridge', line: '*hopeful meow*', mood: 'calm' })] },
  ownBed:    { name: 'Your bed', options: () => [interact('nap on your bed', { spot: 'ownBed', pose: 'on-bigbed', mood: 'sleep', ms: 8000 }), care('Go to sleep · next day', 'sleep')] },
  bed:       { name: 'Cat bed', options: () => [interact('nap in the cat bed', { spot: 'bed', pose: 'in-bed', mood: 'sleep', ms: 8000 })] },
  box:       { name: 'Cardboard box', options: () => [interact('hide in the box', { spot: 'box', pose: 'in-box', trait: 'hide', line: '*peeks out*', mood: 'calm', trust: 3 })] },
  wardrobe:  { name: 'Wardrobe', options: () => [interact('explore the wardrobe', { spot: 'wardrobe', pose: 'in-wardrobe', trait: 'explore', line: '*rustle rustle*', mood: 'calm' })] },
};
// Objects the cat visits on its own, per room.
const AUTO_EXPLORE = [['sofa', 'window', 'plant'], ['table', 'fridge', 'cupboard'], ['ownBed', 'wardrobe', 'box']];

const obj = (key, cls, html) => `<div class="obj ${cls}" data-obj="${key}" role="button" tabindex="0" aria-label="${OBJECTS[key].name}">${html}</div>`;

function renderHome() {
  const cat = S.cat;
  if (S.phase === 'toHome') {
    S.phase = 'toShop';
    save(S);
    later(600, () => toast(`${h(cat.name)} is home! Leave ${h(cat.name)} here and go shopping.`, 'good'));
  }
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
          <div class="track" id="track">
            <section class="rm rm-living">
              <div class="rm-wall"></div><div class="rm-floor"></div><div class="rug rug-living"></div>
              <div class="deco d-clock">${WALL_CLOCK}</div>
              <div class="deco d-art1">${frameSVG(['#9fd0e8', '#cfe8f3', '#eef7fb'], '#3f7fb0')}</div>
              <div class="deco d-art2">${frameSVG(['#c9b3e6', '#e6d8f3', '#f6effb'], '#6a8f5c')}</div>
              <div class="deco d-lamp">${FLOOR_LAMP}</div>
              ${obj('window', 'o-window', WINDOW)}
              ${obj('shelf', 'o-shelf', `${SHELF}<div class="r-vase">${VASE}</div>`)}
              ${obj('plant', 'o-plant', PLANT)}
              <div class="obj o-toys" data-obj="toys" id="toys" role="button" tabindex="0" aria-label="Toys"></div>
              ${obj('shards', 'o-shards', SHARDS)}
              ${obj('sofa', 'o-sofa', SOFA)}
            </section>
            <section class="rm rm-kitchen">
              <div class="rm-wall"></div><div class="rm-band"></div><div class="rm-floor"></div>
              <div class="deco d-kwindow">${windowSVG('#7cc4be', '#4f9a96')}</div>
              <div class="deco d-kclock">${WALL_CLOCK}</div>
              <div class="deco d-pendant">${PENDANT}</div>
              <div class="o-upper">${UPPER_CABINETS}</div>
              ${obj('cupboard', 'o-counter', COUNTER)}
              <div class="obj o-bowl o-food" data-obj="foodBowl" id="bowl-food" role="button" tabindex="0" aria-label="Food bowl"></div>
              <div class="obj o-bowl o-water" data-obj="waterBowl" id="bowl-water" role="button" tabindex="0" aria-label="Water bowl"></div>
              ${obj('table', 'o-table', TABLE)}
              ${obj('fridge', 'o-fridge', FRIDGE)}
            </section>
            <section class="rm rm-bedroom">
              <div class="rm-wall"></div><div class="rm-band"></div><div class="rm-floor"></div><div class="rug"></div>
              <div class="deco d-bwindow">${windowSVG('#b79ad9', '#8f6fbd')}</div>
              <div class="deco d-lights">${STRING_LIGHTS}</div>
              <div class="o-frame">${FRAME}</div>
              ${obj('ownBed', 'o-bigbed', BIGBED)}
              <div class="obj o-catbed" data-obj="bed" id="bed" role="button" tabindex="0" aria-label="Cat bed"></div>
              ${obj('box', 'o-box', BOX)}
              ${obj('wardrobe', 'o-wardrobe', WARDROBE)}
            </section>
            <div class="actor" id="actor" style="--s:${cat.size}"><div class="say" id="say"></div><div class="zzz">z z z</div><div class="actor-cat"></div></div>
          </div>
        </div>
      </div>
      <div class="obj-menu" id="obj-menu" hidden></div>
    </div>
    <p class="house-hint">Walk through the house and tap things to let ${h(cat.name)} interact with them.</p>
    <div class="card home-panel" id="home-panel"></div>`;

  drawFurniture();
  const start = SPOT.toys - 120;
  actor = { x: start, busyUntil: 0, el: $('#actor'), mood: null };
  actor.el.style.left = `${start}px`;
  setCatMood(cat.sick ? 'sleep' : 'calm');
  renderHomePanel();
  setupHouse();
  every(3000, catBrain);
  later(400, catBrain);
  cleanup.push(() => { actor = null; });
}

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
  cleanup.push(() => ro.disconnect());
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
    if (e.target.closest('[data-find]') && actor) centerOn(actor.x);
  });

  wrap.addEventListener('click', (e) => {
    if (e.target.closest('#obj-menu')) return;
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
  const catRoom = actor ? roomOf(actor.x) : -1;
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
  toys.innerHTML = S.home.toys.slice(-3).map((id) => `<div class="toy">${itemSVG(itemById(id))}</div>`).join('');
  toys.hidden = !S.home.toys.length;
  $('.r-vase').classList.toggle('gone', S.home.vaseBroken);
  $('.o-shards').classList.toggle('gone', !S.home.vaseBroken);
}

// ---- object menu ---------------------------------------------------------
function openObjectMenu(key, el) {
  const def = OBJECTS[key];
  if (!def || !actor) return;
  const opts = def.options();
  const wrap = $('#house-wrap');
  const menu = $('#obj-menu');
  const n = h(S.cat.name);
  menu.innerHTML = `<b>${def.name}</b>${opts.map((o, i) => `<button class="btn small ${o.act ? '' : 'let'}" data-opt="${i}">${o.label.replace('{n}', n)}</button>`).join('')}`;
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
  menu.onclick = (e) => {
    const b = e.target.closest('[data-opt]');
    if (!b) return;
    closeObjectMenu();
    const o = opts[+b.dataset.opt];
    if (o.act) runAction(o.act);
    else letCatInteract(key, o.spec);
  };
}

function closeObjectMenu() {
  const menu = $('#obj-menu');
  if (menu) menu.hidden = true;
}

// Willingness to do something, from personality and trust.
function wantChance(trait) {
  const cat = S.cat;
  if (!trait) return 0.92;
  if (trait === 'hide') return clamp(Math.max(willing(cat, 'explore'), PERSONALITIES[cat.personality].hide + 0.35), 0, 0.97);
  return Math.max(0.3, willing(cat, trait));
}

function letCatInteract(key, spec) {
  const cat = S.cat;
  const n = h(cat.name);
  if (!actor) return;
  if (cat.sick && spec.mood !== 'sleep') return toast(`${n} is too sick for that. Visit the vet.`, 'warn');
  if (!chance(wantChance(spec.trait))) {
    cat.trust = clamp(cat.trust + 1, 0, 100);
    pose(); busy(4500);
    if (cat.personality === 'shy') hideCat();
    else if (cat.personality === 'aggressive') { setCatMood('hiss'); say('Hsss!'); }
    else { setCatMood('calm'); say('…'); }
    toast(`${n} doesn't feel like it right now.`);
    afterAction();
    return;
  }
  if (spec.knock && !S.home.vaseBroken && chance(PERSONALITIES[cat.personality].knock + 0.15)) {
    knockVase();
    rewardExplore(key, spec);
    return;
  }
  const x = SPOT[spec.spot];
  pose(); setCatMood('calm');
  busy(travelMs(x) + (spec.ms || 4500));
  moveTo(x, () => {
    pose(spec.pose || '');
    setCatMood(spec.mood || 'happy');
    if (spec.line) say(spec.line, 2200);
    if (spec.toy) bounceToy();
    rewardExplore(key, spec);
  });
}

function rewardExplore(key, spec) {
  const cat = S.cat;
  S.daily.explored = S.daily.explored || [];
  const firstToday = !S.daily.explored.includes(key);
  if (firstToday) S.daily.explored.push(key);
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

function renderHomePanel() {
  const panel = $('#home-panel');
  if (!panel) return;
  const cat = S.cat;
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
    html += `
      <div class="home-grid">
        <div class="stats">
          ${cat.sick ? `<p class="warn-line">${n} is sick with ${h(cat.sick)}. Take them to the vet.</p>` : ''}
          ${bar('Health', cat.health, 'health')}
          ${bar('Happiness', cat.happiness, 'happy')}
          ${bar('Trust', cat.trust, 'trust')}
          <p class="small muted">${PERSONALITIES[cat.personality].label} · ${foodLeft} meal${foodLeft === 1 ? '' : 's'} left · ${S.pantry.treats} treat${S.pantry.treats === 1 ? '' : 's'}</p>
        </div>
        <div class="actions">
          ${actBtn('play', 'Play')}${actBtn('feed', 'Feed')}${actBtn('water', 'Water')}
          ${actBtn('pet', 'Pet')}${actBtn('teach', 'Teach a trick')}
          ${S.owned.brush ? actBtn('brush', 'Brush') : ''}
          ${S.pantry.treats ? actBtn('treat', 'Give a treat') : ''}
          ${S.owned.harness ? actBtn('walk', 'Go for a walk') : ''}
          ${S.home.vaseBroken ? actBtn('tidy', 'Tidy up') : ''}
          <button class="btn sleep" data-act="sleep">${ICONS.moon} Sleep · next day</button>
        </div>
      </div>`;
  }
  panel.innerHTML = html || `<p>${n} is settling in.</p>`;
  panel.onclick = onHomeClick;
}

const actBtn = (k, label) => `<button class="btn act" data-act="${k}">${label}</button>`;

function onHomeClick(e) {
  if (e.target.closest('[data-unpack-all]')) return unpackAll();
  const u = e.target.closest('[data-unpack]');
  if (u) return unpack(+u.dataset.unpack);
  const a = e.target.closest('[data-act]');
  if (a) runAction(a.dataset.act);
}

// Runs a care action and walks the view to where it happens.
function runAction(k) {
  const fn = ACTIONS[k];
  if (!fn) return;
  if (actor) {
    if (k === 'feed') showRoomOf(SPOT.foodBowl);
    else if (k === 'water') showRoomOf(SPOT.waterBowl);
    else if (k === 'play') showRoomOf(SPOT.toys);
    else if (['pet', 'brush', 'treat', 'teach', 'walk'].includes(k)) showRoomOf(actor.x);
  }
  fn();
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

function unpack(i, quiet = false) {
  const id = S.bag[i];
  const it = itemById(id);
  S.bag.splice(i, 1);
  let msg = '';
  if (it.kind === 'food') { S.pantry.foods[id] = (S.pantry.foods[id] || 0) + it.servings; msg = `${it.name} is in the kitchen cupboard.`; }
  else if (it.id === 'treats') { S.pantry.treats += it.servings; msg = 'Treats are in the kitchen cupboard.'; }
  else if (it.kind === 'bed') { S.home.bed = id; msg = `You put the ${it.name.toLowerCase()} in the bedroom.`; }
  else if (it.kind === 'toy') { S.home.toys.push(id); msg = `You put the ${it.name.toLowerCase()} in the living room.`; }
  else if (it.id === 'brush') { S.owned.brush = true; msg = 'The brush is ready for grooming.'; }
  else if (it.id === 'harness') { S.owned.harness = true; msg = 'Harness and leash hung by the door. You can go for walks now.'; }
  if (!quiet) toast(msg);
  drawFurniture();
  if (it.kind === 'bed' || it.kind === 'toy') later(300, () => { if (actor) investigate(it.kind === 'bed' ? SPOT.bed : SPOT.toys); });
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
  const n = h(S.cat.name);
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
    }[S.cat.personality]}</p>
    <p><b>Every day</b>, come back to:</p>
    <ul class="ticks"><li>Play with ${n}</li><li>Give ${n} food</li><li>Give ${n} water</li></ul>
    <p>In between, walk through the living room, kitchen and bedroom and tap things to let ${n} interact with them.</p>
    <p class="small muted">A new day starts each real day, or when you choose Sleep. ${n} ages one year every ${RULES.daysPerYear} days, needs the vet every ${RULES.vetInterval} days, and there are new missions every week.</p>
    <div class="row-end"><button class="btn primary" data-close>Let's go</button></div>`);
}

// ---- cat behaviour at home -------------------------------------------------
function setCatMood(m) {
  if (!actor || actor.mood === m) return;
  actor.mood = m;
  const el = actor.el.querySelector('.actor-cat');
  if (!el.querySelector('.cat-walk')) el.innerHTML = `<div class="cat-pose"></div><div class="cat-walk">${catWalkSVG(S.cat, 'h')}</div>`;
  el.querySelector('.cat-pose').innerHTML = catSVG(S.cat, m, 'h');
  actor.el.classList.toggle('sleeping', m === 'sleep');
}

function say(text, ms = 1800) {
  if (!actor) return;
  const el = $('#say');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(say.t);
  say.t = setTimeout(() => el && el.classList.remove('show'), ms);
}

const POSES = ['behind', 'on-sofa', 'on-shelf', 'on-table', 'on-bigbed', 'in-bed', 'in-box', 'in-wardrobe', 'in-cupboard', 'eating', 'pounce', 'trick', 'shake'];
function pose(cls = '') {
  if (!actor) return;
  actor.el.classList.remove(...POSES);
  if (cls) actor.el.classList.add(cls);
}

function travelMs(x) {
  // Short trips at a stroll, long trips across rooms at a trot.
  const d = actor ? Math.abs(x - actor.x) : 0;
  return actor ? Math.max(350, Math.min(d / 0.25, 1200 + d / 0.7)) : 0;
}

function moveTo(x, then) {
  if (!actor) return;
  const ms = travelMs(x);
  actor.el.style.transitionDuration = `${ms}ms`;
  actor.el.classList.add('walking');
  actor.el.classList.toggle('flip', x < actor.x);
  actor.el.style.left = `${x}px`;
  actor.x = x;
  actor.busyUntil = Math.max(actor.busyUntil, Date.now() + ms + 2500);
  const id = (actor.moveId = (actor.moveId || 0) + 1);
  updateRoomTabs();
  later(ms, () => {
    if (!actor || actor.moveId !== id) return;
    actor.el.classList.remove('walking');
    then && then();
  });
}

function busy(ms) { if (actor) actor.busyUntil = Date.now() + ms; }

// Shy cats hide: behind the sofa, in the cupboard or in the box, whichever room they are in.
function hideCat() {
  const room = roomOf(actor ? actor.x : 0);
  const [spot, cls] = room === 0 ? [SPOT.hide, 'behind'] : room === 1 ? [SPOT.cupboard, 'in-cupboard'] : [SPOT.box, 'in-box'];
  moveTo(spot, () => { pose(cls); setCatMood('calm'); });
}

function investigate(x) {
  pose();
  setCatMood('calm');
  busy(travelMs(x) + 2500);
  moveTo(x, () => say('sniff sniff'));
}

function catBrain() {
  if (!actor || Date.now() < actor.busyUntil || modalRoot.firstChild) return;
  const cat = S.cat;
  const p = PERSONALITIES[cat.personality];
  const t = cat.trust / 100;
  // Cats often follow you around; shy ones less so.
  const room = chance(cat.personality === 'shy' ? 0.35 + t * 0.4 : 0.65) ? viewRoom : pick([0, 1, 2]);
  const go = (x, ms, then) => { busy(travelMs(x) + ms); moveTo(x, then); };

  if (cat.sick) {
    const spot = S.home.bed ? SPOT.bed : SPOT.ownBed;
    pose();
    go(spot, 6000, () => { pose(S.home.bed ? 'in-bed' : 'on-bigbed'); setCatMood('sleep'); if (chance(0.4)) say('*cough*'); });
    return;
  }
  if (S.phase === 'free' && !S.daily.fed && chance(0.25)) {
    pose(); setCatMood('calm');
    go(SPOT.foodBowl, 2500, () => say('Meow!'));
    return;
  }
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
  ];
  const total = options.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  let choice = 'wander';
  for (const [k, w] of options) { if ((r -= w) < 0) { choice = k; break; } }

  switch (choice) {
    case 'wander':
      pose(); setCatMood('calm');
      go(at(room, rand(80, 920)), 1500);
      break;
    case 'sit':
      pose(); setCatMood(chance(0.5) ? 'calm' : 'purr'); busy(3500);
      break;
    case 'hide':
      setCatMood('calm'); busy(7000);
      if (roomOf(actor.x) !== room) { go(at(room, 500), 6000, hideCat); } else hideCat();
      break;
    case 'knock':
      knockVase();
      break;
    case 'explore': {
      const key = pick(AUTO_EXPLORE[room]);
      const spec = OBJECTS[key].options().find((o) => o.spec).spec;
      pose(); setCatMood('calm');
      go(SPOT[spec.spot], spec.ms || 4500, () => { pose(spec.pose || ''); setCatMood(spec.mood === 'sleep' ? 'sleep' : spec.mood || 'calm'); if (spec.line) say(spec.line, 2200); });
      break;
    }
    case 'nap': {
      const spot = S.home.bed && chance(0.7) ? 'bed' : 'ownBed';
      setCatMood('calm');
      go(SPOT[spot], 9000, () => { pose(spot === 'bed' ? 'in-bed' : 'on-bigbed'); setCatMood('sleep'); });
      break;
    }
    case 'toy':
      pose(); setCatMood('happy');
      go(SPOT.toys, 2500, () => { pose('pounce'); bounceToy(); });
      break;
    case 'hiss':
      pose(); setCatMood('hiss'); busy(2500); say('Hsss!');
      later(1800, () => setCatMood('calm'));
      break;
    case 'purr':
      pose(); setCatMood('purr'); busy(3000); say('prrr…');
      break;
  }
}

function knockVase() {
  pose(); setCatMood('calm'); busy(travelMs(SPOT.shelf) + 4500);
  moveTo(SPOT.shelf, () => {
    pose('on-shelf');
    later(900, () => {
      const vase = $('.r-vase');
      if (!vase) return;
      vase.classList.add('falling');
      later(700, () => {
        S.home.vaseBroken = true;
        save(S);
        vase.classList.remove('falling');
        drawFurniture();
        say('CRASH!', 1500);
        setCatMood('happy');
        toast(`${h(S.cat.name)} knocked the vase off the shelf!`, 'warn');
        renderHomePanel();
        later(1200, () => { pose(); });
      });
    });
  });
}

function bounceToy() {
  const t = $('#toys .toy:last-child');
  if (!t) return;
  t.classList.remove('bounce');
  void t.offsetWidth;
  t.classList.add('bounce');
}

// ---- player actions ---------------------------------------------------------
function catBusyWith(ms) { busy(ms); }

const ACTIONS = {
  map: () => go('map'),

  pantry() {
    const foods = Object.entries(S.pantry.foods).filter(([, n]) => n > 0);
    modal(`
      <h2>Kitchen cupboard</h2>
      <ul class="supplies">
        ${foods.length ? foods.map(([id, n]) => `<li>${h(itemById(id).name)}: ${n} meal${n === 1 ? '' : 's'}</li>`).join('') : '<li>No cat food</li>'}
        <li>Treats: ${S.pantry.treats}</li>
      </ul>
      ${paperHTML()}
      <div class="row-end"><button class="btn primary" data-close>Close</button></div>`);
  },

  feed() {
    const cat = S.cat;
    if (S.daily.fed) return toast(`${h(cat.name)} has already eaten today.`);
    const foods = Object.entries(S.pantry.foods).filter(([, n]) => n > 0);
    if (!foods.length) {
      if (S.bag.some((id) => itemById(id).kind === 'food')) return toast('Put down the food from your bag first.');
      return toast('You are out of cat food. Buy some at the supermarket.', 'warn');
    }
    if (foods.length === 1) return doFeed(foods[0][0]);
    const m = modal(`<h2>Which food?</h2>${paperHTML()}<div class="choice-list">${foods.map(([id, n]) => {
      const it = itemById(id);
      return `<button class="choice" data-food="${id}">${itemSVG(it)}<span><b>${h(it.name)}</b><small>Contains ${listJoin(it.ingredients)} · ${n} left</small></span></button>`;
    }).join('')}</div><div class="row-end"><button class="btn ghost" data-close>Cancel</button></div>`);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-food]');
      if (b) { closeModal(); doFeed(b.dataset.food); }
    });
  },

  water() {
    const cat = S.cat;
    if (S.daily.watered) return toast(`${h(cat.name)}'s water bowl is already full.`);
    S.home.waterBowl = 1;
    S.daily.watered = true;
    cat.health = clamp(cat.health + 3, 0, 100);
    drawFurniture();
    pose(); setCatMood('calm'); catBusyWith(4500);
    moveTo(SPOT.waterBowl, () => { pose('eating'); say('lap lap lap'); later(2500, () => { pose(); setCatMood('purr'); S.home.waterBowl = 0.6; drawFurniture(); }); });
    afterAction();
  },

  play() {
    const cat = S.cat;
    const n = h(cat.name);
    if (!S.home.toys.length) return toast('Put a toy down first. You can buy toys at the supermarket.', 'warn');
    if (cat.sick) return toast(`${n} is too sick to play. Visit the vet.`, 'warn');
    pose(); catBusyWith(4000);
    moveTo(SPOT.toys, () => {
      if (chance(willing(cat, 'play'))) {
        S.daily.played++;
        cat.happiness = clamp(cat.happiness + 8, 0, 100);
        cat.trust = clamp(cat.trust + 4, 0, 100);
        track(S, 'plays');
        if (S.daily.played === 3) track(S, 'play3days');
        setCatMood('happy'); pose('pounce'); bounceToy(); say(pick(['!!', 'pounce!', 'mrrrow!']));
        toast(`You played with ${n}.`, 'good');
      } else {
        const p = cat.personality;
        if (p === 'shy') { cat.trust = clamp(cat.trust + 3, 0, 100); setCatMood('calm'); hideCat(); toast(`${n} peeks at the toy but stays hidden. Shy cats need time: keep trying.`); }
        else if (p === 'aggressive') { cat.trust = clamp(cat.trust + 1, 0, 100); setCatMood('hiss'); say('Hsss!'); pose('shake'); toast(`${n} swats at your hand and hisses.`); }
        else if (p === 'lazy') { setCatMood('sleep'); say('*yawn*'); toast(`${n} yawns and ignores the toy.`); }
        else { setCatMood('calm'); say('…'); toast(`${n} isn't in the mood right now. Try again.`); }
      }
      afterAction();
    });
  },

  pet() {
    const cat = S.cat;
    const n = h(cat.name);
    pose(); catBusyWith(3500);
    if (chance(willing(cat, 'pet'))) {
      cat.happiness = clamp(cat.happiness + 4, 0, 100);
      cat.trust = clamp(cat.trust + 2, 0, 100);
      track(S, 'pets');
      setCatMood('purr'); say('prrrrr…');
    } else if (cat.personality === 'aggressive') {
      setCatMood('hiss'); pose('shake'); say('Hsss!');
      toast(`${n} doesn't want to be touched right now.`);
    } else {
      cat.trust = clamp(cat.trust + 1, 0, 100);
      setCatMood('calm');
      hideCat();
      toast(`${n} slips away from your hand.`);
    }
    afterAction();
  },

  brush() {
    const cat = S.cat;
    const fluffy = ['Persian', 'Maine Coon'].includes(cat.breed);
    pose(); catBusyWith(3500);
    if (chance(willing(cat, 'pet') + (fluffy ? 0.1 : 0))) {
      cat.happiness = clamp(cat.happiness + (fluffy ? 10 : 5), 0, 100);
      track(S, 'brushes');
      setCatMood('purr'); say(fluffy ? 'so fluffy…' : 'prrr…');
      toast(`You brushed ${h(cat.name)}.`, 'good');
    } else {
      setCatMood('hiss'); say('Mrrow!');
      toast(`${h(cat.name)} wriggles away from the brush.`);
    }
    afterAction();
  },

  treat() {
    const cat = S.cat;
    if (!S.pantry.treats) return;
    S.pantry.treats--;
    track(S, 'treats');
    pose(); catBusyWith(3000);
    if (allergyCheck(itemById('treats'))) { afterAction(); return; }
    cat.happiness = clamp(cat.happiness + 6, 0, 100);
    cat.trust = clamp(cat.trust + 6, 0, 100);
    setCatMood('happy'); say('nom!');
    afterAction();
  },

  teach() {
    const cat = S.cat;
    const n = h(cat.name);
    const left = TRICKS.filter((t) => !cat.tricks.includes(t));
    if (!left.length) return toast(`${n} already knows every trick!`);
    S.daily.lessons = S.daily.lessons || 0;
    if (S.daily.lessons >= 5) return toast(`${n} is tired of lessons. Try again tomorrow.`);
    const m = modal(`
      <h2>Teach ${n} a trick</h2>
      <p class="small muted">Known tricks: ${cat.tricks.length ? listJoin(cat.tricks) : 'none yet'}. Lessons left today: ${5 - S.daily.lessons}.</p>
      ${S.pantry.treats ? `<label class="check"><input type="checkbox" id="use-treat" checked> Use a treat (better chance, ${S.pantry.treats} left)</label>` : '<p class="small muted">Tip: treats from the supermarket make training easier.</p>'}
      <div class="trick-grid">${left.map((t) => `<button class="btn" data-trick="${t}">${t}</button>`).join('')}</div>
      <div class="row-end"><button class="btn ghost" data-close>Done</button></div>`);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-trick]');
      if (!b) return;
      const useTreat = $('#use-treat')?.checked;
      closeModal();
      teachTrick(b.dataset.trick, useTreat);
    });
  },

  walk() {
    const cat = S.cat;
    const n = h(cat.name);
    if (S.daily.walked) return toast(`You already went for a walk with ${n} today.`);
    if (cat.sick) return toast(`${n} is too sick for a walk.`, 'warn');
    if (!chance(willing(cat, 'walk'))) {
      cat.trust = clamp(cat.trust + 2, 0, 100);
      pose(); catBusyWith(5000); hideCat();
      toast(`${n} doesn't want to go outside yet. Build more trust and try again.`);
      afterAction();
      return;
    }
    S.daily.walked = true;
    cat.happiness = clamp(cat.happiness + 10, 0, 100);
    cat.health = clamp(cat.health + 3, 0, 100);
    track(S, 'walks');
    afterAction();
    const m = modal(`
      <div class="walk-scene">
        <div class="sun"></div><div class="hill h1"></div><div class="hill h2"></div>
        <div class="wtree t1">${TREE(0)}</div><div class="wtree t2">${TREE(1)}</div><div class="wtree t3">${TREE(0)}</div>
        <div class="path"></div>
        <div class="walkers"><div class="walker-person">${LEASH_PERSON}</div><div class="leash"></div><div class="walker-cat">${catWalkSVG(cat, 'w')}</div></div>
      </div>
      <p class="center">You walked outside with ${n}. ${cat.personality === 'brave' || cat.personality === 'curious' ? `${n} loved exploring!` : `${n} enjoyed the fresh air.`}</p>
      <div class="row-end"><button class="btn primary" data-close>Back home</button></div>`, { cls: 'walk-modal' });
  },

  tidy() {
    S.home.vaseBroken = false;
    drawFurniture();
    toast('You swept up the pieces and put a new vase on the shelf.');
    afterAction();
  },

  sleep() {
    const d = S.daily;
    const n = h(S.cat.name);
    const missing = [];
    if (!d.played) missing.push(`play with ${n}`);
    if (!d.fed) missing.push(`give ${n} food`);
    if (!d.watered) missing.push(`give ${n} water`);
    if (!missing.length) return doSleep();
    const m = modal(`
      <h2>Go to sleep?</h2>
      <p>You still need to ${listJoin(missing)} today. Skipping care makes ${n} less healthy and happy.</p>
      <div class="row-end"><button class="btn ghost" data-close>Not yet</button><button class="btn primary" id="sleep-anyway">Sleep anyway</button></div>`);
    m.querySelector('#sleep-anyway').onclick = () => { closeModal(); doSleep(); };
  },
};

function doFeed(id) {
  const cat = S.cat;
  const it = itemById(id);
  S.pantry.foods[id]--;
  if (S.pantry.foods[id] <= 0) delete S.pantry.foods[id];
  S.home.foodBowl = 1;
  S.daily.fed = true;
  track(S, 'fedDays');
  drawFurniture();
  pose(); setCatMood('calm'); catBusyWith(5000);
  moveTo(SPOT.foodBowl, () => {
    pose('eating'); say('nom nom');
    later(2500, () => {
      pose();
      S.home.foodBowl = 0.25;
      drawFurniture();
      if (!allergyCheck(it)) {
        cat.happiness = clamp(cat.happiness + 5, 0, 100);
        cat.health = clamp(cat.health + 4, 0, 100);
        setCatMood('purr');
      }
      afterAction();
    });
  });
  afterAction();
}

// Returns true if the cat reacted to an allergen.
function allergyCheck(item) {
  const cat = S.cat;
  const hit = (item.ingredients || []).filter((x) => cat.hidden.allergies.includes(x));
  if (!hit.length) return false;
  cat.health = clamp(cat.health - 15, 5, 100);
  cat.happiness = clamp(cat.happiness - 10, 0, 100);
  setCatMood('hiss'); pose('shake'); say('*scratch scratch*', 2200);
  const msg = `${cat.name} is allergic to ${listJoin(hit)}! Check the vet's allergy note.`;
  toast(h(msg), 'warn');
  notify(S, msg, 'sick');
  if (chance(0.35) && !cat.sick) { cat.sick = 'an allergic reaction'; notify(S, `${cat.name} is sick from an allergic reaction. Visit the vet.`, 'sick'); }
  return true;
}

function teachTrick(trick, useTreat) {
  const cat = S.cat;
  const n = h(cat.name);
  S.daily.lessons = (S.daily.lessons || 0) + 1;
  let p = willing(cat, 'learn') * 0.75;
  if (useTreat && S.pantry.treats > 0) {
    S.pantry.treats--;
    track(S, 'treats');
    p += 0.25;
    if (allergyCheck(itemById('treats'))) p -= 0.25;
  }
  pose(); catBusyWith(3500);
  if (chance(clamp(p, 0.05, 0.95))) {
    cat.tricks.push(trick);
    cat.trust = clamp(cat.trust + 3, 0, 100);
    track(S, 'tricks');
    pose('trick'); setCatMood('happy'); say(`${trick}!`);
    toast(`${n} learned a new trick: <b>${trick}</b>!`, 'good');
  } else {
    cat.trust = clamp(cat.trust + 1, 0, 100);
    setCatMood('calm'); say('?');
    toast(`${n} doesn't get "${trick}" yet. Try again.`);
  }
  afterAction();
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
    const urgent = msgs.filter((m) => /vet|unwell|sick/i.test(m));
    if (urgent.length && document.hidden) systemNotify(urgent[0]);
  }, 1400);
}

function showMorning(msgs, away = false) {
  modal(`
    <h2>Good morning! Day ${S.day}</h2>
    <ul class="morning">${msgs.map((m) => `<li>${h(m)}</li>`).join('')}</ul>
    ${S.cat && (S.phase === 'free') ? `<p class="small muted">Today: play with ${h(S.cat.name)}, give food and give water.</p>` : ''}
    <div class="row-end"><button class="btn primary" data-close>Start the day</button></div>`, { cls: away ? 'away' : '' });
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

function showBag() {
  const cat = S.cat;
  const foods = Object.entries(S.pantry.foods).filter(([, n]) => n > 0);
  const daysToBirthday = RULES.daysPerYear - cat.ageDays;
  const m = modal(`
    <h2>Your bag</h2>
    <div class="cat-card">
      <div class="cat-card-art">${catSVG(cat, 'calm', 'b')}</div>
      <dl>
        <dt>Name</dt><dd>${h(cat.name)}</dd>
        <dt>Age</dt><dd>${ageLabel(cat)} · next birthday in ${daysToBirthday} day${daysToBirthday === 1 ? '' : 's'}</dd>
        <dt>Race</dt><dd>${raceLabel(cat)}</dd>
        <dt>Personality</dt><dd>${PERSONALITIES[cat.personality].label}</dd>
        ${cat.vetDone ? `<dt>Scars</dt><dd>${cat.hidden.scars ? h(cat.hidden.scars) : 'None'}</dd>
        <dt>Sick risk</dt><dd>${cap(cat.hidden.sickRisk)}</dd>
        <dt>Next vet visit</dt><dd>Day ${cat.nextVetDay}</dd>` : '<dt>Vet</dt><dd>Not examined yet</dd>'}
        <dt>Tricks</dt><dd>${cat.tricks.length ? listJoin(cat.tricks) : 'None yet'}</dd>
      </dl>
    </div>
    ${paperHTML()}
    <h3>Supplies</h3>
    <ul class="supplies">
      ${foods.length ? foods.map(([id, n]) => `<li>${h(itemById(id).name)}: ${n} meal${n === 1 ? '' : 's'}</li>`).join('') : '<li>No cat food</li>'}
      <li>Treats: ${S.pantry.treats}</li>
      ${S.owned.brush ? '<li>Grooming brush</li>' : ''}
      ${S.owned.harness ? '<li>Harness &amp; leash</li>' : ''}
      ${S.bag.length ? `<li>Not put down yet: ${listJoin(S.bag.map((id) => itemById(id).name))}</li>` : ''}
    </ul>
    <div class="row-between">
      <button class="btn ghost danger" id="new-game">New game</button>
      <button class="btn primary" data-close>Close</button>
    </div>`);
  m.querySelector('#new-game').onclick = () => {
    const c = modal(`<h2>Start a new game?</h2><p>This deletes your progress with ${h(cat.name)}.</p>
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
window.__gameOfCat = { get state() { return S; }, go, save: () => save(S) };

boot();
