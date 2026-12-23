// Kocie dni: the places around town you can visit (bakery, park, library, allotment).
import {
  ICONS, BUILDINGS, MAP_ART, TREE, BOOKSHELF, GLOBE, ARMCHAIR, windowSVG, ownerSVG,
  OVEN, BREAD_SHELF, BAKERY_COUNTER, COOKIE_JAR, BAKERY_WINDOW, ROLL,
  PIGEON, PARK_BUSH, PARK_HEAP, SANDPIT, PARK_BIN, LIB_DESK, BOOK_PILE,
  SHED, SCARECROW, WATER_CAN, GARDEN_BED,
} from './art.js';
import { catSVG, generateCat } from './cats.js';
import { NAMES, BED_NIGHTS as NIGHT_GROWTH } from './data.js';
import { save, notify, track, capacity, adoptCat } from './state.js';
import { $, later, onCleanup, burst, modal, closeModal, toast, sceneEl } from './ui.js';
import { chance, pick, rand, randInt, shuffle, euro, escapeHtml as h } from './util.js';
import { t, catP } from './i18n.js';
import { season, weather, weatherHTML } from './season.js';

export const TOWN_PLACES = { bakery: 'Bakery', park: 'Park', library: 'Town library', allotment: 'Allotment' };

// Prices and pay.
const COOKIES = { price: 5, treats: 6 };
const SEED = 3;
const BERRY_PAY = 12;
const ROLL_PAY = { golden: 5, pale: 2 };
const QUIZ_PAY = 10;

// The people you meet.
const BAKER = { hair: 'buns', hairColor: '#e6dccf', skin: '#f1c9a5', face: 'rosy', glasses: 'round', topStyle: 'chef', top: '#ffffff', bottom: 'trousers', bottomColor: '#3a3550', shoes: 'sneakers', shoeColor: '#ffffff', hat: 'chef', neck: 'none', accent: '#e8577a' };
const LIBRARIAN = { hair: 'bob', hairColor: '#3b2a20', skin: '#c18a5e', face: 'lashes', glasses: 'cateye', topStyle: 'cardigan', pattern: 'plain', top: '#5aae7a', bottom: 'pleated', bottomColor: '#5a6f99', shoes: 'maryjanes', shoeColor: '#7a3a1e', hat: 'none', neck: 'pearls', accent: '#f6d55c' };
const GARDENER = { hair: 'short', hairColor: '#cfcfcf', skin: '#e8b48e', face: 'moustache', glasses: 'none', topStyle: 'shirt', pattern: 'checks', top: '#c0504d', bottom: 'overalls', bottomColor: '#4a6fa5', shoes: 'wellies', shoeColor: '#3d7a3d', hat: 'sunhat', neck: 'none', accent: '#f2c14e' };

const SAYS = {
  baker: ['Fresh rolls every morning!', 'The secret is patience, and a warm oven.', 'My fish cookies are the favourite of every cat in town.', 'The windmill grinds my flour. Listen to it creak!'],
  librarian: ['Shh… this is a library.', 'Every book about cats is on the second shelf.', 'Professor has slept here since the library opened.', 'Reading a book is the best way to win my quiz.'],
  gardener: ['Water your beds every day, and they grow a little every night.', 'Catnip loves the sun. Cats love catnip.', 'Strawberries taste best when you grow them yourself.', 'The scarecrow is no good. The crows love him.'],
};

let S, go, passTime, refresh, place;
const HEART = `<span class="fx-heart">${ICONS.heart}</span>`;
const COIN = `<span class="fx-coin">${ICONS.coin}</span>`;
const EMOJI = (e) => `<span class="fx-emoji">${e}</span>`;

export function renderTown(ctx, where) {
  ({ S, go, passTime } = ctx);
  refresh = ctx.updateChrome || (() => {});
  place = where;
  newDay();
  ({ bakery, park, library, allotment })[where]();
}

// Daily things start again on a new day.
function newDay() {
  const tw = S.town;
  if (tw.day === S.day) return;
  tw.day = S.day;
  tw.shift = false;
  tw.search = null;
  tw.quiz = false;
  tw.strayPet = 0;
  if (!tw.stray && S.day >= tw.strayNext) tw.stray = strayCat();
  tw.strayHere = !!tw.stray && chance(0.65);
  if (weather() === 'rain') for (const b of tw.beds) if (b && b.stage < NIGHT_GROWTH) b.wet = true;
}

const used = () => new Set([...S.cats, ...S.shelter].map((c) => c.name).filter(Boolean));
function strayCat() {
  const c = generateCat(used());
  c.name = '';
  c.price = 0;
  c.rescued = true;
  return c;
}

// ---- the shared frame: a picture with the people, and a panel of things to do ----
const say = (key, text, ms = 3200) => {
  const el = $(`[data-say="${key}"]`);
  if (!el) return;
  el.innerHTML = text;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), ms);
};
const msg = (text) => { const m = $('#tw-msg'); if (m) m.innerHTML = text; };
const act = (id, label, meta, disabled = false) => `<button class="btn tw-act" data-act="${id}" ${disabled ? 'disabled' : ''}><b>${label}</b>${meta ? `<small>${meta}</small>` : ''}</button>`;
const minutes = (m) => (m >= 60 ? t('{count} h', { count: m / 60 }) : t('{count} min', { count: m }));
const owner = () => `<div class="tw-o tw-owner"><div class="say" data-say="me"></div>${ownerSVG(S.owner)}</div>`;

function frame(stage, intro) {
  sceneEl.innerHTML = `
    <div class="town town-${place}">
      <div class="tw-view"><div class="tw-stage">${stage}</div></div>
      <div class="card tw-panel">
        <div class="tw-head">${BUILDINGS[place]}<div><h2>${t(TOWN_PLACES[place])}</h2><p class="tw-msg" id="tw-msg">${intro}</p></div></div>
        <div class="tw-acts" id="tw-acts"></div>
      </div>
    </div>`;
  // On a phone the picture is wider than the screen: start with the middle in view.
  const view = $('.tw-view');
  requestAnimationFrame(() => { view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2; });
}
function spend(min) {
  passTime(min);
  save(S);
  refresh();
}
function earn(amount) {
  S.money += amount;
  save(S);
  refresh();
}

// ---- the bakery in the windmill ----
function bakery() {
  frame(`
    <div class="tw-wall"></div><div class="tw-floor"></div>
    <div class="tw-o bk-window">${BAKERY_WINDOW}</div>
    <div class="tw-o bk-oven">${OVEN}</div>
    <div class="tw-o bk-shelf">${BREAD_SHELF}</div>
    <div class="tw-o bk-baker" data-tap="baker"><div class="say" data-say="baker"></div>${ownerSVG(BAKER, 'wave')}</div>
    <div class="tw-o bk-counter">${BAKERY_COUNTER}</div>
    <div class="tw-o bk-jar" data-tap="jar">${COOKIE_JAR}</div>
    ${owner()}`, t('It smells of fresh bread. The baker waves at you from behind the counter.'));
  const draw = () => {
    $('#tw-acts').innerHTML = act('shift', t('Help the baker'), S.town.shift ? t('Done for today') : `${minutes(60)} · ${t('up to {money}', { money: euro(6 * ROLL_PAY.golden) })}`, S.town.shift)
      + act('cookies', t('Fish cookies for your cats'), `${euro(COOKIES.price)} · ${t('{count} treats', { count: COOKIES.treats })}`, S.money < COOKIES.price);
  };
  draw();
  later(600, () => say('baker', t('Good morning! Hungry?')));
  sceneEl.querySelector('.town').addEventListener('click', (e) => {
    const tap = e.target.closest('[data-tap]')?.dataset.tap;
    if (tap === 'baker') say('baker', t(pick(SAYS.baker)));
    const a = e.target.closest('[data-act]')?.dataset.act || (tap === 'jar' ? 'cookies' : null);
    if (a === 'cookies') {
      if (S.money < COOKIES.price) return toast(t('You need {price} but have {money}.', { price: euro(COOKIES.price), money: euro(S.money) }), 'warn');
      S.money -= COOKIES.price;
      S.pantry.treats += COOKIES.treats;
      save(S); refresh(); draw();
      say('baker', t('Here you are! Baked with real fish.'));
      toast(t('{count} fish cookies are in your pantry. Give them as treats.', { count: COOKIES.treats }), 'good');
    }
    if (a === 'shift' && !S.town.shift) rollGame(draw);
  });
}

// The baking game: take every roll out of the oven when it is golden.
function rollGame(done) {
  const COL = { dough: [246, 231, 200], pale: [238, 205, 140], golden: [214, 146, 62], burnt: [74, 44, 24] };
  const lerp = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
  const colour = (p) => (p < 0.8 ? lerp(COL.dough, COL.pale, p / 0.8) : p < 1 ? lerp(COL.pale, COL.golden, (p - 0.8) / 0.2) : p < 1.45 ? lerp(COL.golden, COL.golden.map((v) => v * 0.85), (p - 1) / 0.45) : lerp(COL.golden.map((v) => v * 0.85), COL.burnt, Math.min(1, (p - 1.45) / 0.45)));
  const state = (p) => (p < 0.8 ? 'dough' : p < 1 ? 'pale' : p < 1.45 ? 'golden' : 'burnt');
  const rolls = shuffle(Array.from({ length: 6 }, (_, i) => ({ dur: 2600 + i * 900 + rand(0, 700), p: 0, out: null })));
  const m = modal(`<h2>${t('Golden rolls')}</h2>
    <p>${t('Take each roll out of the oven when it is golden brown. Too early and it is still dough, too late and it burns!')}</p>
    <div class="rolls">${rolls.map((r, i) => `<button class="roll" data-i="${i}" aria-label="${t('Roll')}">${ROLL}<i class="roll-tag"></i></button>`).join('')}</div>
    <p class="roll-msg" id="roll-msg">${t('Watch the colour…')}</p>
    <div class="row-end"><button class="btn primary" id="roll-ok" hidden>${t('OK')}</button></div>`, { cls: 'roll-modal', locked: true });
  const btns = [...m.querySelectorAll('.roll')];
  const t0 = performance.now();
  const take = (i, auto = false) => {
    const r = rolls[i];
    if (r.out) return;
    r.out = state(r.p);
    const b = btns[i];
    b.classList.add('out', r.out);
    b.querySelector('.roll-tag').textContent = { dough: t('Dough'), pale: t('Pale'), golden: t('Golden!'), burnt: t('Burnt') }[r.out];
    if (!auto && r.out === 'golden') burst(b, b.clientWidth / 2, 10, EMOJI('✨'), 'sparkle');
    if (rolls.every((x) => x.out)) finish();
  };
  const tick = () => {
    const now = performance.now() - t0;
    rolls.forEach((r, i) => {
      if (r.out) return;
      r.p = now / r.dur;
      btns[i].style.setProperty('--bake', colour(r.p));
      btns[i].classList.toggle('smoking', r.p >= 1.45);
      if (r.p >= 1.9) take(i, true);
    });
  };
  const timer = setInterval(tick, 60);
  onCleanup(() => clearInterval(timer));
  m.addEventListener('click', (e) => { const b = e.target.closest('.roll'); if (b) take(+b.dataset.i); });
  function finish() {
    clearInterval(timer);
    const golden = rolls.filter((r) => r.out === 'golden').length;
    const pay = rolls.reduce((s, r) => s + (ROLL_PAY[r.out] || 0), 0);
    S.town.shift = true;
    S.money += pay;
    if (golden) track(S, 'golden', golden);
    spend(60);
    $('#roll-msg').innerHTML = `${t('Golden rolls: {count} of 6.', { count: golden })} ${pay ? t('The baker pays you {money}.', { money: `<b>${euro(pay)}</b>` }) : t('The baker laughs: "Everyone burns a few at first!"')}`;
    const ok = $('#roll-ok');
    ok.hidden = false;
    ok.onclick = () => { closeModal(); done(); say('baker', golden >= 4 ? t('You are a natural baker!') : t('Thank you for helping!')); };
  }
}

// ---- the park and playground ----
const SPOTS = ['bench', 'bush', 'heap', 'sand', 'bin'];
function park() {
  const tw = S.town;
  const sn = season();
  frame(`
    <div class="tw-sky"><div class="clouds" aria-hidden="true"><i></i><i></i><i></i></div></div><div class="pk-hills"></div><div class="tw-grass"></div><div class="pk-path"></div>
    <div class="tw-o pk-tree1">${TREE(0, sn)}</div><div class="tw-o pk-tree2">${TREE(1, sn)}</div><div class="tw-o pk-tree3">${TREE(0, sn)}</div>
    <div class="tw-o pk-swings">${MAP_ART.swings}</div>
    <div class="tw-o pk-bench spot" data-spot="bench">${MAP_ART.bench}</div>
    ${tw.stray && tw.strayHere ? `<div class="tw-o pk-stray" data-tap="stray" style="--s:${tw.stray.size}"><div class="say" data-say="stray"></div>${catSVG(tw.stray, 'calm', 'pk')}</div>` : ''}
    <div class="tw-o pk-sand spot" data-spot="sand">${SANDPIT()}</div>
    <div class="tw-o pk-bush spot" data-spot="bush">${PARK_BUSH()}</div>
    <div class="tw-o pk-heap spot" data-spot="heap">${PARK_HEAP()}</div>
    <div class="tw-o pk-bin spot" data-spot="bin">${PARK_BIN}</div>
    <div class="pk-birds" id="pk-birds"></div>
    ${owner()}
    ${weatherHTML(0.6)}`, tw.stray && tw.strayHere ? t('A cat is sitting on the park bench, watching the pigeons.') : t('The swings creak in the wind. Pigeons strut along the path.'));
  const draw = () => {
    const s = tw.search;
    $('#tw-acts').innerHTML = act('pigeons', t('Feed the pigeons'), minutes(10))
      + act('search', t('Look for lost coins'), s ? (s.tries ? t('{count} looks left: tap a hiding place', { count: s.tries }) : t('Done for today')) : t('3 looks a day'), !!s && !s.tries)
      + (tw.stray && tw.strayHere ? act('stray', t('Pet the cat on the bench'), tw.strayPet ? t('Petted today') : minutes(10)) : '');
    sceneEl.querySelector('.town').classList.toggle('searching', !!s && s.tries > 0);
  };
  draw();
  sceneEl.querySelector('.town').addEventListener('click', (e) => {
    const spot = e.target.closest('[data-spot]');
    const a = e.target.closest('[data-act]')?.dataset.act || (e.target.closest('[data-tap="stray"]') ? 'stray' : null);
    if (spot && tw.search && tw.search.tries) return look(spot, draw);
    if (a === 'search') {
      if (!tw.search) {
        const hidden = shuffle(SPOTS).slice(0, 2);
        tw.search = { tries: 3, looked: [], coins: Object.fromEntries(hidden.map((k) => [k, randInt(2, 12)])) };
        save(S);
      }
      msg(t('Tap a hiding place to look there: the bench, the bush, the sandpit and more.'));
      draw();
    }
    if (a === 'pigeons') feedPigeons();
    if (a === 'stray') petStray(draw);
  });
}

function look(el, draw) {
  const s = S.town.search;
  const k = el.dataset.spot;
  if (s.looked.includes(k)) return msg(t('Nothing more to find there.'));
  s.looked.push(k);
  s.tries--;
  el.classList.add('looked', 'wiggle');
  setTimeout(() => el.classList.remove('wiggle'), 600);
  const found = s.coins[k];
  if (found) {
    S.money += found;
    track(S, 'coins');
    burst(el, el.clientWidth / 2, el.clientHeight / 3, COIN, 'coin', 3);
    msg(t('You found {money}!', { money: `<b>${euro(found)}</b>` }));
    toast(t('You found {money} in the park!', { money: euro(found) }), 'good');
  } else {
    const sn = season();
    msg(t({ bench: 'Only an old sweet wrapper under the bench.', bush: 'Just leaves and a surprised sparrow.', sand: 'Just sand and a lost toy spade.', bin: 'Just rubbish. Better wash your hands!',
      heap: sn === 'winter' ? 'Only snow. Brrr!' : sn === 'autumn' ? 'Only crunchy leaves.' : 'Only grass and a ladybird.' }[k]));
  }
  if (!s.tries) later(1600, () => msg(t('That is enough looking for today. Come back tomorrow!')));
  spend(5);
  draw();
}

function feedPigeons() {
  const box = $('#pk-birds');
  if (!box || box.childElementCount) return;
  spend(10);
  const me = $('.tw-owner');
  me.classList.add('throw');
  setTimeout(() => me.classList.remove('throw'), 700);
  box.innerHTML = `<i class="crumbs"></i>${Array.from({ length: 6 }, (_, i) => `<i class="pg" style="--x:${44 + i * 5.2 + rand(-1.5, 1.5)}cqw;--from:${i % 2 ? 112 : -12}cqw;--d:${i * 0.25}s;--f:${i % 2 ? -1 : 1}">${PIGEON}</i>`).join('')}`;
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('landed')));
  msg(t('The pigeons come running for the crumbs. Coo coo!'));
  later(7000, () => { box.classList.add('gone'); });
  later(8600, () => { box.innerHTML = ''; box.classList.remove('landed', 'gone'); });
}

function petStray(draw) {
  const tw = S.town;
  if (!tw.stray || !tw.strayHere) return;
  const el = $('.pk-stray');
  if (el) burst(el, el.clientWidth / 2, 0, HEART, 'heart', 3);
  if (tw.strayPet) { say('stray', t('Prrr…')); return; }
  tw.strayPet = 1;
  tw.strayDays++;
  spend(10);
  draw();
  if (tw.strayDays === 1) { say('stray', t('Mrrp?')); msg(t('The cat sniffs your hand… and lets you scratch behind its ears.')); return; }
  if (tw.strayDays === 2) { say('stray', t('Prrr…')); msg(t('The cat purrs and rubs against your legs. It remembers you!')); return; }
  say('stray', t('Meow!'));
  msg(t('The cat follows you everywhere. Maybe it wants a home?'));
  later(1200, () => offerStray(tw.stray));
}

// The stray from the park can come home with you, or wait at the cat asylum.
function offerStray(cat) {
  const room = S.cats.length < capacity(S);
  const tw = S.town;
  const gone = () => { tw.stray = null; tw.strayHere = false; tw.strayDays = 0; tw.strayNext = S.day + 6; };
  const m = modal(`<h2>${t('A new friend?')}</h2>
    <div class="rescue-pic">${catSVG(cat, 'happy', 'offer')}</div>
    <p>${t('The cat from the park bench has no home. It has decided you are its human.')}</p>
    <p class="small muted">${cat.ageYears === 0 ? t('A kitten') : t('{count} years old', { count: cat.ageYears })} · ${cat.sex === 'f' ? `♀ ${t('Female')}` : `♂ ${t('Male')}`}</p>
    ${room ? `<label class="field">${t('Name')} <input id="rc-name" maxlength="16" placeholder="${t('Give the cat a name')}"></label>`
    : `<p>${t('Your house is full, so the cat will wait for you at the cat asylum, free of charge. Build a new room and adopt it there.')}</p>`}
    <div class="row-end"><button class="btn ghost" id="rc-later">${t('Not now')}</button><button class="btn ${room ? 'ghost' : 'primary'}" id="rc-asylum">${t('Take it to the cat asylum')}</button>${room ? `<button class="btn primary" id="rc-home">${t('Take the cat home')}</button>` : ''}</div>`, { cls: 'rescue-modal', locked: true });
  m.querySelector('#rc-later').onclick = () => { closeModal(); msg(t('The cat watches you go. It will be here another day.')); };
  m.querySelector('#rc-asylum').onclick = () => {
    gone();
    S.shelter.push(cat);
    notify(S, t('A rescued cat is waiting for you at the cat asylum. You can adopt it for free.'), 'info');
    save(S);
    closeModal();
    toast(t('The cat is safe and sound at the cat asylum.'), 'good');
    go('park');
  };
  const home = m.querySelector('#rc-home');
  if (home) home.onclick = () => {
    const name = m.querySelector('#rc-name').value.trim().slice(0, 16) || pick(NAMES.filter((n) => !used().has(n)));
    gone();
    const c = adoptCat(S, cat, name);
    c.trust = 55;
    c.happiness = 75;
    notify(S, t('{n} came home with you from the park.', catP(c, { n: c.name })), 'good');
    save(S);
    closeModal();
    toast(t('{n} is part of the family now! Take {n} to the vet for a check-up soon.', catP(c)), 'good');
    refresh();
    go('park');
  };
}

// ---- the library ----
// Cat facts for the quiz and the books: the right answer comes first.
const QUIZ = [
  { q: 'How many hours a day does an adult cat usually sleep?', a: ['12 to 16 hours', 'About 4 hours', 'About 22 hours'], fact: 'Cats sleep 12 to 16 hours a day. Kittens and old cats sleep even more.' },
  { q: 'What does it mean when a cat blinks at you slowly?', a: ['It trusts you', 'It is angry', 'It is hungry'], fact: 'A slow blink is a cat kiss. Blink back slowly and see what happens!' },
  { q: 'Is cow\'s milk good for cats?', a: ['No, most cats cannot digest it', 'Yes, every day', 'Only on Sundays'], fact: 'Most grown-up cats get a tummy ache from milk. Fresh water is the best drink.' },
  { q: 'How many toes does a cat usually have?', a: ['18', '20', '16'], fact: 'Five toes on each front paw and four on each back paw: 18 in all.' },
  { q: 'A cat holds its tail straight up. What does it mean?', a: ['Hello, I am happy to see you!', 'I am scared', 'I want to fight'], fact: 'A tail held high is a friendly hello. A puffed-up tail means the cat is scared.' },
  { q: 'Which plant makes many cats go wild?', a: ['Catnip', 'Parsley', 'Lettuce'], fact: 'Catnip makes many cats roll, play and purr for about ten minutes. Kittens do not feel it yet.' },
  { q: 'Which of these flowers is poisonous to cats?', a: ['Lilies', 'Sunflowers', 'Roses'], fact: 'Lilies are very dangerous for cats, even their pollen. Keep them out of a cat home.' },
  { q: 'What are a cat\'s whiskers for?', a: ['Feeling their way and measuring gaps', 'Just for looks', 'Hearing'], fact: 'Whiskers feel the air around the cat. If the whiskers fit through a gap, the cat fits too.' },
  { q: 'Why do cats knead with their paws?', a: ['It is a happy habit from kittenhood', 'Their paws are cold', 'They are making bread'], fact: 'Kittens knead their mother when they drink milk. Grown-up cats knead when they feel happy and safe.' },
  { q: 'How high can a cat jump?', a: ['About five times its own height', 'Only its own height', 'Ten metres'], fact: 'A cat can jump about five times its own height, thanks to its strong back legs.' },
  { q: 'Why do cats scratch things?', a: ['To keep their claws healthy and leave their scent', 'Because they are bored of you', 'To sharpen their teeth'], fact: 'Scratching keeps claws healthy and leaves a scent mark. A scratching post saves your sofa!' },
  { q: 'A cat rolls over and shows its tummy. What does it mean?', a: ['It trusts you', 'It wants a tummy rub, always', 'It is too hot'], fact: 'A cat that shows its tummy feels safe with you. But many cats do not like tummy rubs!' },
  { q: 'How many teeth does a grown-up cat have?', a: ['30', '42', '12'], fact: 'Grown-up cats have 30 teeth. Kittens have 26 milk teeth.' },
  { q: 'When are cats most awake?', a: ['At dawn and at dusk', 'At noon', 'Only at midnight'], fact: 'Cats are most awake when the sun comes up and when it goes down: perfect hunting light.' },
  { q: 'How do cats say hello to each other?', a: ['They touch noses', 'They shake paws', 'They wave their tails in circles'], fact: 'Friendly cats touch noses to say hello, and rub their heads together.' },
  { q: 'Why does a cat rub its head against you?', a: ['To mark you as its friend', 'Because it itches', 'To push you away'], fact: 'Cats have scent glands on their cheeks. A head rub means: you belong to me!' },
  { q: 'How often should a cat see the vet for a check-up?', a: ['At least once a year', 'Only when it is very sick', 'Every week'], fact: 'A yearly check-up with the vet keeps a cat healthy, with its vaccines up to date.' },
  { q: 'Where do cats sweat?', a: ['Through the pads of their paws', 'Under their arms', 'On their nose'], fact: 'Cats sweat through the pads of their paws. When they are nervous, they leave damp paw prints!' },
];

function libCat() {
  if (!S.town.libCat) { const c = generateCat(new Set()); c.name = 'Professor'; S.town.libCat = c; save(S); }
  return S.town.libCat;
}

function library() {
  const cat = libCat();
  frame(`
    <div class="tw-wall"></div><div class="tw-floor"></div>
    <div class="tw-o lb-shelf1">${BOOKSHELF}</div><div class="tw-o lb-shelf2">${BOOKSHELF}</div><div class="tw-o lb-shelf3">${BOOKSHELF}</div>
    <div class="tw-o lb-window">${windowSVG('#5a6f99', '#3f5078')}</div>
    <div class="tw-o lb-librarian" data-tap="librarian"><div class="say" data-say="librarian"></div>${ownerSVG(LIBRARIAN)}</div>
    <div class="tw-o lb-desk">${LIB_DESK}</div>
    <div class="tw-o lb-globe">${GLOBE}</div>
    <div class="tw-o lb-chair">${ARMCHAIR}</div>
    <div class="tw-o lb-books">${BOOK_PILE}</div>
    <div class="tw-o lb-cat" data-tap="libcat" style="--s:${cat.size}"><div class="say" data-say="libcat"></div>${catSVG(cat, 'sleep', 'lb')}</div>
    ${owner()}`, t('It is quiet here. {n}, the library cat, is asleep on a pile of books.', { n: t('Professor') }));
  const draw = () => {
    $('#tw-acts').innerHTML = act('quiz', t('Cat quiz'), S.town.quiz ? t('Done for today') : `${minutes(30)} · ${t('{money} for each right answer', { money: euro(QUIZ_PAY) })}`, S.town.quiz)
      + act('read', t('Read a book about cats'), minutes(20));
  };
  draw();
  sceneEl.querySelector('.town').addEventListener('click', (e) => {
    const tap = e.target.closest('[data-tap]')?.dataset.tap;
    if (tap === 'librarian') say('librarian', t(pick(SAYS.librarian)));
    if (tap === 'libcat') { say('libcat', 'Zzz…'); say('librarian', t('Shh… let {n} sleep.', { n: t('Professor') })); }
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'quiz' && !S.town.quiz) quiz(draw);
    if (a === 'read') readBook();
  });
}

function readBook() {
  const tw = S.town;
  const fresh = QUIZ.map((_, i) => i).filter((i) => !tw.read.includes(i));
  const i = pick(fresh.length ? fresh : QUIZ.map((_, k) => k));
  tw.read = [...tw.read.filter((x) => x !== i), i].slice(-QUIZ.length + 1);
  spend(20);
  modal(`<div class="open-book"><div class="ob-page"><h3>${t('Did you know?')}</h3><p>${t(QUIZ[i].fact)}</p></div><div class="ob-page ob-pic">${catSVG(libCat(), pick(['calm', 'happy', 'purr']), 'book')}</div></div>
    <p class="small muted">${t('What you read here may come up in the quiz.')}</p>
    <div class="row-end"><button class="btn primary" data-close>${t('Close the book')}</button></div>`, { cls: 'book-modal' });
}

function quiz(done) {
  const tw = S.town;
  const pool = QUIZ.map((_, i) => i).filter((i) => !tw.asked.includes(i));
  const qs = shuffle(pool.length >= 3 ? pool : QUIZ.map((_, i) => i)).slice(0, 3);
  tw.asked = [...tw.asked, ...qs].slice(-12);
  let n = 0, right = 0;
  const m = modal('<div id="qz"></div>', { cls: 'quiz-modal', locked: true });
  const box = m.querySelector('#qz');
  const ask = () => {
    const q = QUIZ[qs[n]];
    const answers = shuffle(q.a.map((text, k) => ({ text, ok: k === 0 })));
    box.innerHTML = `<p class="small muted">${t('Question {n} of 3', { n: n + 1 })}</p><h2>${t(q.q)}</h2>
      <div class="qz-answers">${answers.map((x, k) => `<button class="btn qz-a" data-k="${k}">${t(x.text)}</button>`).join('')}</div>
      <p class="qz-fact" id="qz-fact"></p><div class="row-end"><button class="btn primary" id="qz-next" hidden>${n < 2 ? t('Next question') : t('See the result')}</button></div>`;
    box.querySelector('.qz-answers').onclick = (e) => {
      const b = e.target.closest('.qz-a');
      if (!b || box.querySelector('.qz-a.picked')) return;
      const ok = answers[+b.dataset.k].ok;
      if (ok) right++;
      b.classList.add('picked');
      box.querySelectorAll('.qz-a').forEach((x, k) => { x.disabled = true; if (answers[k].ok) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      $('#qz-fact').innerHTML = `<b>${ok ? t('Right!') : t('Not quite.')}</b> ${t(q.fact)}`;
      const next = $('#qz-next');
      next.hidden = false;
      next.onclick = () => { n++; if (n < 3) ask(); else end(); };
    };
  };
  const end = () => {
    tw.quiz = true;
    const pay = right * QUIZ_PAY;
    S.money += pay;
    if (right) track(S, 'quiz', right);
    spend(30);
    box.innerHTML = `<h2>${t('Right answers: {count} of 3', { count: right })}</h2>
      <p>${pay ? t('The librarian gives you {money} from the quiz jar.', { money: `<b>${euro(pay)}</b>` }) : t('Never mind! Read a book about cats and try again tomorrow.')}</p>
      <div class="row-end"><button class="btn primary" data-close>${t('OK')}</button></div>`;
    done();
    say('librarian', right === 3 ? t('Brilliant! You know your cats.') : t('Come back tomorrow for new questions.'));
  };
  ask();
}

// ---- the allotment ----
const CROPS = { catnip: 'Catnip', berries: 'Strawberries' };
function allotment() {
  frame(`
    <div class="tw-sky"><div class="clouds" aria-hidden="true"><i></i><i></i><i></i></div></div><div class="al-hedge"></div><div class="tw-grass"></div>
    <div class="tw-o al-shed">${SHED()}</div>
    <div class="tw-o al-scare">${SCARECROW}</div>
    <div class="tw-o al-gardener" data-tap="gardener"><div class="say" data-say="gardener"></div>${ownerSVG(GARDENER, 'wave')}</div>
    <div class="al-beds"></div>
    <div class="tw-o al-can">${WATER_CAN}</div>
    ${owner()}
    ${weatherHTML(0.6)}`, season() === 'winter' ? t('The beds are under little greenhouses for the winter, so your plants still grow.') : t('Your neighbour lends you three garden beds. Sow seeds, water them every day and watch them grow.'));
  drawBeds();
  later(600, () => say('gardener', t('Hello, neighbour!')));
  sceneEl.querySelector('.town').addEventListener('click', (e) => {
    if (e.target.closest('[data-tap="gardener"]')) say('gardener', t(pick(SAYS.gardener)));
    const b = e.target.closest('[data-bed]');
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'water') return waterAll();
    if (b) bedAction(+b.dataset.bed, a);
  });
}

const bedState = (b) => (!b ? t('Empty') : b.stage >= NIGHT_GROWTH ? t('Ready to pick!') : `${b.wet ? t('Watered today') : t('Needs water')} · ${t('{count} more days', { count: NIGHT_GROWTH - b.stage })}`);
function drawBeds() {
  const beds = S.town.beds;
  $('.al-beds').innerHTML = beds.map((b, i) => `<div class="tw-o al-bed al-bed${i} ${b && b.stage >= NIGHT_GROWTH ? 'ripe' : ''}" data-bed="${i}" role="button" tabindex="0" aria-label="${t('Garden bed {n}', { n: i + 1 })}">${GARDEN_BED(b ? b : {})}</div>`).join('');
  const dry = beds.filter((b) => b && !b.wet && b.stage < NIGHT_GROWTH).length;
  $('#tw-acts').innerHTML = `<div class="al-list">${beds.map((b, i) => `<div class="al-row"><span><b>${b ? t(CROPS[b.crop]) : t('Garden bed {n}', { n: i + 1 })}</b><small>${bedState(b)}</small></span>
    ${!b ? `<button class="btn small" data-bed="${i}" data-act="sow-catnip">${t('Sow catnip')} · ${euro(SEED)}</button><button class="btn small" data-bed="${i}" data-act="sow-berries">${t('Sow strawberries')} · ${euro(SEED)}</button>`
      : b.stage >= NIGHT_GROWTH ? `<button class="btn small primary" data-bed="${i}" data-act="pick">${t('Pick')}</button>`
        : !b.wet ? `<button class="btn small" data-bed="${i}" data-act="water1">${t('Water it')}</button>` : ''}</div>`).join('')}</div>
    ${dry > 1 ? act('water', t('Water all the beds'), minutes(10)) : ''}`;
}

function bedAction(i, a) {
  const tw = S.town;
  const b = tw.beds[i];
  if (!b) {
    const crop = a === 'sow-catnip' ? 'catnip' : a === 'sow-berries' ? 'berries' : null;
    if (!crop) return msg(t('An empty bed. Choose what to sow below.'));
    if (S.money < SEED) return toast(t('You need {price} but have {money}.', { price: euro(SEED), money: euro(S.money) }), 'warn');
    S.money -= SEED;
    tw.beds[i] = { crop, stage: 0, wet: weather() === 'rain' };
    msg(crop === 'catnip' ? t('You sow catnip seeds. Water them every day!') : t('You plant little strawberry plants. Water them every day!'));
    spend(10);
    return drawBeds();
  }
  if (b.stage >= NIGHT_GROWTH) {
    tw.beds[i] = null;
    track(S, 'harvests');
    const el = $(`.al-bed${i}`);
    if (b.crop === 'catnip') {
      S.pantry.catnip += 4;
      if (el) burst(el, el.clientWidth / 2, 20, EMOJI('🌿'), 'sparkle', 3);
      msg(t('You pick a big bunch of catnip: 4 portions for your cats.'));
      toast(t('Catnip is in the kitchen cupboard. Use it for a crazy cat moment.'), 'good');
    } else {
      S.money += BERRY_PAY;
      if (el) burst(el, el.clientWidth / 2, 20, EMOJI('🍓'), 'sparkle', 3);
      msg(t('You pick a basket of strawberries. The baker buys them for {money}.', { money: `<b>${euro(BERRY_PAY)}</b>` }));
      say('gardener', t('Well done!'));
    }
    spend(10);
    return drawBeds();
  }
  if (!b.wet) return water([i], 5);
  msg(t('This bed is watered for today. It grows a little every night.'));
}

function waterAll() {
  const dry = S.town.beds.map((b, i) => (b && !b.wet && b.stage < NIGHT_GROWTH ? i : -1)).filter((i) => i >= 0);
  if (dry.length) water(dry, 10);
}
function water(list, min) {
  const can = $('.al-can');
  can.style.setProperty('--x', `${[20, 45, 70][list[0]]}cqw`);
  can.classList.add('pouring');
  for (const i of list) S.town.beds[i].wet = true;
  spend(min);
  later(1300, () => { can.classList.remove('pouring'); drawBeds(); msg(t('Splish splash! The plants drink up the water.')); });
}
