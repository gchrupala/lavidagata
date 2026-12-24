// Kocie dni: the places around town you can visit (bakery, park, library, allotment).
import {
  ICONS, BUILDINGS, MAP_ART, TREE, BOOKSHELF, GLOBE, ARMCHAIR, windowSVG, ownerSVG,
  OVEN, BREAD_SHELF, BAKERY_COUNTER, COOKIE_JAR, BAKERY_WINDOW, ROLL, BAKES, ICED_COOKIE, LAYER_CAKE, CAKE_TOPS,
  PAPER_BAG, DISH, DISH_KINDS, FIRE_OVEN, HEAT_GAUGE,
  PIGEON, PARK_BUSH, PARK_HEAP, SANDPIT, PARK_BIN, LIB_DESK, BOOK_PILE,
  SHED, SCARECROW, WATER_CAN, GARDEN_BED,
} from './art.js';
import { catSVG, generateCat } from './cats.js';
import { NAMES, OWNER_OPTIONS, BED_NIGHTS as NIGHT_GROWTH } from './data.js';
import { save, notify, track, capacity, adoptCat } from './state.js';
import { $, later, onCleanup, burst, modal, closeModal, toast, sceneEl } from './ui.js';
import { chance, pick, rand, randInt, shuffle, euro, escapeHtml as h } from './util.js';
import { t, catP, locale } from './i18n.js';
import { season, weather, weatherHTML } from './season.js';

export const TOWN_PLACES = { bakery: 'Bakery', park: 'Park', library: 'Town library', allotment: 'Allotment' };

// Prices and pay.
const COOKIES = { price: 5, treats: 6 };
const SEED = 3;
const BERRY_PAY = 12;
const ROLL_PAY = { golden: 5, pale: 2 };
const QUIZ_PAY = 8;
const QUIZ_LEN = 5;
const QUIZ_BONUS = 10; // for getting every question right

// The people you meet.
const BAKER = { hair: 'buns', hairColor: '#e6dccf', skin: '#f1c9a5', face: 'rosy', glasses: 'round', topStyle: 'chef', top: '#ffffff', bottom: 'trousers', bottomColor: '#3a3550', shoes: 'sneakers', shoeColor: '#ffffff', hat: 'chef', neck: 'none', accent: '#e8577a' };
const LIBRARIAN = { hair: 'bob', hairColor: '#3b2a20', skin: '#c18a5e', face: 'lashes', glasses: 'cateye', topStyle: 'cardigan', pattern: 'plain', top: '#5aae7a', bottom: 'pleated', bottomColor: '#5a6f99', shoes: 'maryjanes', shoeColor: '#7a3a1e', hat: 'none', neck: 'pearls', accent: '#f6d55c' };
const GARDENER = { hair: 'short', hairColor: '#cfcfcf', skin: '#e8b48e', face: 'moustache', glasses: 'none', topStyle: 'shirt', pattern: 'checks', top: '#c0504d', bottom: 'overalls', bottomColor: '#4a6fa5', shoes: 'wellies', shoeColor: '#3d7a3d', hat: 'sunhat', neck: 'none', accent: '#f2c14e' };

// What people say when you tap them. Each tap brings a line you have not heard lately.
// Some lines depend on the time of day, the season, the weather or what you are up to.
const LINES = {
  baker: ['Fresh rolls every morning!', 'The secret is patience, and a warm oven.', 'My fish cookies are the favourite of every cat in town.',
    'The windmill grinds my flour. Listen to it creak!', 'I get up at four o\'clock to light the oven.', 'A pinch of salt makes the sweetest bread. Funny, isn\'t it?',
    'My grandmother baked in this very windmill.', 'Flour everywhere! Even in my hair.', 'Once a cat sneaked in and slept in a flour sack. A white cat came out!',
    'Poppy seed rolls or sesame rolls? I can never decide.', 'Dough needs a warm place to rise, just like a cat needs a warm place to nap.',
    'The pigeons in the park love my crumbs.', 'Never open the oven door too early, or the cake falls flat!', 'The miller says the wind is good today.',
    'My doughnuts sell out before noon.', 'Rye, wheat, spelt… every flour has its own smell.', 'A loaf sounds hollow when you knock on it. That means it is ready.',
    'I sing to my sourdough. It rises better.'],
  librarian: ['Shh… this is a library.', 'Every book about cats is on the second shelf.', '{p} has slept here since the library opened.',
    'Reading a book is the best way to win my quiz.', 'Please bring your books back on time. {p} checks!', 'We have four thousand books, and two hundred of them are about cats.',
    'Our oldest book is about a ship\'s cat.', '{p} once slept on a dictionary for a whole week.', 'A good book and a purring cat: what more could you want?',
    'Story time for children is on Saturdays.', 'Someone used a slice of ham as a bookmark. {p} found it.', 'I am reading a mystery. The cat did it!',
    'Old books smell of dust and vanilla. I love it.', 'Libraries are like cats: quiet, warm and full of secrets.', 'Psst… the quiz jar is nearly full today.'],
  gardener: ['Water your beds every day, and they grow a little every night.', 'Catnip loves the sun. Cats love catnip.', 'Strawberries taste best when you grow them yourself.',
    'The scarecrow is no good. The crows love him.', 'My tomatoes won a prize at the town fair.', 'Slugs! They eat everything but the weeds.',
    'I talk to my plants. They are good listeners.', 'Worms are a gardener\'s best friends.', 'A cat once dug up all my carrots. I forgave her.',
    'The secret is good compost. And patience.', 'My knees are old, but my pumpkins are young!', 'Bees, ladybirds and frogs all help in the garden.',
    'Never plant mint next to anything else. It takes over!', 'I named my wheelbarrow Gertrude.', 'Catnip is a kind of mint. That is why it spreads so fast.',
    'The baker buys all my strawberries for her cakes.'],
  stray: ['Mrrp?', 'Prrr…', 'Meow!', '*yawns*', '*stretches*', '*watches the pigeons*', '*slow blink*', '*kneads the bench*', 'Mew?', '*rubs its cheek on your hand*'],
  libcat: ['Zzz…', '*snores softly*', '*twitches a whisker*', 'Mrrm…', '*rolls over*', '*opens one eye… and closes it again*', '*dreams of fish*', '*paws twitch*'],
  hush: ['Shh… let {p} sleep.', '{p} is dreaming of fish.', '{p} is the real boss here.', 'Careful, {p} sleeps on the books I need.', '{p} has read every book here. Well, slept on them.'],
};
const GREET = {
  baker: { morning: ['Good morning! Hungry?', 'Morning! The first rolls are still warm.'], day: ['Hello! Come in, come in!', 'Welcome to the windmill bakery!'], evening: ['Good evening! There are still a few rolls left.', 'Just in time: I close soon!'] },
  librarian: { morning: ['Good morning… quietly, please.', 'Morning! The newspapers have just arrived.'], day: ['Hello! Welcome to the library.', 'Ah, a reader! Welcome.'], evening: ['Good evening. We close at eight.', 'Evening is the best time for reading.'] },
  gardener: { morning: ['Morning! The early bird gets the worm.', 'Good morning! The dew is still on the leaves.'], day: ['Hello, neighbour!', 'Welcome to the allotment!'], evening: ['Good evening! Time to water, before the sun goes down.', 'Evening, neighbour! The frogs are starting to sing.'] },
};
const daypart = () => (S.clock < 11 * 60 ? 'morning' : S.clock >= 18 * 60 ? 'evening' : 'day');

// Lines that fit the moment. Items are English keys, or [key, params].
function moment(who) {
  const sn = season(), w = weather(), tw = S.town;
  const cat = S.cats.length ? pick(S.cats) : null;
  const out = [];
  if (who === 'baker') {
    out.push({ winter: 'In winter everyone wants gingerbread.', spring: 'Spring is here: time for poppy seed cake!', summer: 'In summer the oven makes this place as hot as a desert!', autumn: 'Plum cake season! The plums come from the allotment.' }[sn]);
    if (w === 'rain') out.push('Rainy days are good for business. Everyone wants something warm.');
    if (w === 'snow') out.push('Shake the snow off your boots, please!');
    if (daypart() === 'evening') out.push('Tomorrow I start at dawn again. Bakers go to bed early!');
    out.push(tw.shift ? 'Thank you again for your help today.' : 'I could use a hand today, if you have time.');
    if (cat) out.push(['How is {n} doing? I hope {n} likes my fish cookies.', catP(cat)]);
  }
  if (who === 'librarian') {
    out.push({ winter: 'In winter everyone comes to read by the radiator.', spring: 'In spring the birds sing outside the window. {p} listens with one ear.', summer: 'In summer everyone reads in the park. It is so quiet here.', autumn: 'Autumn is the best time for a long book and a cup of tea.' }[sn]);
    if (w === 'rain') out.push('Rainy days are reading days.');
    if (w === 'snow') out.push('Snow outside, books inside. Perfect!');
    out.push(tw.quiz ? 'New questions tomorrow!' : 'Have you tried my quiz today?');
    if (cat) out.push(['Does {n} like books? Most cats like sitting on them.', catP(cat)]);
  }
  if (who === 'gardener') {
    out.push({ winter: 'In winter the garden sleeps. So do I, after lunch.', spring: 'Spring! Everything wants to grow at once.', summer: 'Hot days mean lots of watering.', autumn: 'Autumn is harvest time. My shed is full of apples.' }[sn]);
    if (w === 'rain') out.push('The rain saves me carrying the watering can!');
    if (w === 'snow') out.push('Snow keeps the soil warm, like a blanket.');
    const beds = tw.beds.filter(Boolean);
    if (!beds.length) out.push('Your beds are empty. Sow something!');
    if (beds.some((b) => b.stage >= NIGHT_GROWTH)) out.push('Something in your beds is ready to pick!');
    if (beds.some((b) => !b.wet && b.stage < NIGHT_GROWTH)) out.push('Your plants look thirsty.');
    if (cat) out.push(['Does {n} like catnip? Mine rolls in it for hours.', catP(cat)]);
  }
  return out.filter(Boolean);
}

// Little presents, once a day, now and then.
const GIFTS = {
  baker: { line: 'Here, a broken fish cookie for your cat. On the house!', give: () => { S.pantry.treats += 1; }, note: '+1 treat' },
  gardener: { line: 'Take a sprig of catnip from my bed. Your cats will love it.', give: () => { S.pantry.catnip += 1; }, note: '+1 catnip' },
};

// Picks a line not heard lately and says it.
function chat(who, greet = false) {
  const tw = S.town;
  const P = { p: t('Professor') };
  if (greet) return say(who, t(pick(GREET[who][daypart()]), P));
  const gift = GIFTS[who];
  if (gift && !tw.gifts.includes(who) && tw.chats > 1 && chance(0.3)) {
    tw.gifts.push(who);
    gift.give();
    save(S); refresh();
    say(who, t(gift.line));
    return toast(t(gift.note), 'good');
  }
  tw.chats++;
  const now = moment(who).map((x) => (Array.isArray(x) ? x : [x, {}]));
  const all = [...(LINES[who] || []).map((x) => [x, {}]), ...now];
  // The librarian also tells you facts from the quiz.
  if (who === 'librarian') QUIZ.forEach((q, i) => all.push([`#${i}`, {}]));
  const heard = tw.heard[who] || [];
  let fresh = all.filter(([k]) => !heard.includes(k));
  if (!fresh.length) fresh = all;
  // Lines about the moment come up more often, and so do facts.
  const nowFresh = fresh.filter((x) => now.includes(x));
  const facts = fresh.filter(([k]) => k[0] === '#');
  const [k, params] = nowFresh.length && chance(0.4) ? pick(nowFresh) : facts.length && chance(0.4) ? pick(facts) : pick(fresh);
  tw.heard[who] = [...heard.filter((x) => x !== k), k].slice(-Math.max(1, all.length - 3));
  const text = k[0] === '#' ? `${t('Did you know?')} ${t(QUIZ[+k.slice(1)].fact)}` : t(k, { ...P, ...params });
  say(who === 'hush' ? 'librarian' : who, text, Math.min(8000, 2200 + text.length * 45));
}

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
  tw.job = newJob(tw.job);
  tw.search = null;
  tw.quiz = false;
  tw.strayPet = 0;
  tw.gifts = [];
  tw.chats = 0;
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
// The baker needs help with a different job every day.
const SERVE = { customers: [1, 2, 2, 3, 3], pay: 4, tip: 1 };
const ICING = { rounds: [3, 4, 4, 5, 6], pay: 5 };
const CAKES = { count: 4, pay: 7, cheap: 2 };
const TILL = { customers: [1, 1, 2, 2, 3], pay: 4, tip: 1 };
const PAIRS = { best: 24, worst: 8, par: 32 };
const WASH = { dishes: 5, pay: 5, time: 60000 };
const FIRE = { loaves: 3, need: 6000, time: 50000, pay: 8, cheap: 3 };
const JOBS = {
  rolls: { verb: 'Bake golden rolls', ask: 'Can you watch the rolls in the oven today?', max: 6 * ROLL_PAY.golden, run: rollGame },
  serve: { verb: 'Serve the customers', ask: 'It is so busy today! Can you serve the customers?', max: SERVE.customers.length * (SERVE.pay + SERVE.tip), run: serveGame },
  decorate: { verb: 'Decorate the cookies', ask: 'The cookies need their icing. Can you help?', max: ICING.rounds.length * ICING.pay, run: cookieGame },
  cakes: { verb: 'Make the cake orders', ask: 'So many cake orders today! Can you help me?', max: CAKES.count * CAKES.pay, run: cakeGame },
  till: { verb: 'Work at the till', ask: 'Can you work at the till today? Mind the change!', max: TILL.customers.length * (TILL.pay + TILL.tip), run: tillGame },
  pairs: { verb: 'Find the pastry pairs', ask: 'Oh dear, all my paper bags got mixed up! Can you sort them out?', max: PAIRS.best, run: pairsGame },
  wash: { verb: 'Do the washing-up', ask: 'Look at all these dirty dishes! Can you wash them?', max: WASH.dishes * WASH.pay, run: washGame },
  fire: { verb: 'Mind the fire', ask: 'The big loaves need a steady fire today. Can you mind the oven?', max: FIRE.loaves * FIRE.pay, run: fireGame },
};
const newJob = (old) => pick(Object.keys(JOBS).filter((j) => j !== old));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function bakery() {
  const tw = S.town;
  if (!JOBS[tw.job]) tw.job = newJob();
  const job = JOBS[tw.job];
  frame(`
    <div class="tw-wall"></div><div class="tw-floor"></div>
    <div class="tw-o bk-window">${BAKERY_WINDOW}</div>
    <div class="tw-o bk-oven">${OVEN}</div>
    <div class="tw-o bk-shelf">${BREAD_SHELF}</div>
    <div class="tw-o bk-baker" data-tap="baker"><div class="say" data-say="baker"></div>${ownerSVG(BAKER, 'wave')}</div>
    <div class="tw-o bk-counter">${BAKERY_COUNTER}</div>
    <div class="tw-o bk-jar" data-tap="jar">${COOKIE_JAR}</div>
    ${owner()}`, `${t('It smells of fresh bread.')} ${tw.shift ? t('The baker waves at you from behind the counter.') : t('The baker waves at you: “{ask}”', { ask: t(job.ask) })}`);
  const draw = () => {
    $('#tw-acts').innerHTML = act('shift', t(job.verb), tw.shift ? t('Done for today') : `${minutes(60)} · ${t('up to {money}', { money: euro(job.max) })}`, tw.shift)
      + act('cookies', t('Fish cookies for your cats'), `${euro(COOKIES.price)} · ${t('{count} treats', { count: COOKIES.treats })}`, S.money < COOKIES.price);
  };
  draw();
  later(600, () => chat('baker', true));
  sceneEl.querySelector('.town').addEventListener('click', (e) => {
    const tap = e.target.closest('[data-tap]')?.dataset.tap;
    if (tap === 'baker') chat('baker');
    const a = e.target.closest('[data-act]')?.dataset.act || (tap === 'jar' ? 'cookies' : null);
    if (a === 'cookies') {
      if (S.money < COOKIES.price) return toast(t('You need {price} but have {money}.', { price: euro(COOKIES.price), money: euro(S.money) }), 'warn');
      S.money -= COOKIES.price;
      S.pantry.treats += COOKIES.treats;
      save(S); refresh(); draw();
      say('baker', t(pick(['Here you are! Baked with real fish.', 'Fresh from the oven! Careful, still warm.', 'Your cats are lucky. These are my best ones!'])));
      toast(t('{count} fish cookies are in your pantry. Give them as treats.', { count: COOKIES.treats }), 'good');
    }
    if (a === 'shift' && !tw.shift) job.run(draw);
  });
}

// The end of a job: pay, a word from the baker, and back to the bakery.
function endShift(m, pay, line, done, great) {
  S.town.shift = true;
  S.money += pay;
  track(S, 'shifts');
  spend(60);
  const end = m.querySelector('.job-end');
  end.innerHTML = `<p>${line} ${pay ? t('The baker pays you {money}.', { money: `<b>${euro(pay)}</b>` }) : t('The baker laughs: “Never mind, practice makes perfect!”')}</p>
    <div class="row-end"><button class="btn primary">${t('OK')}</button></div>`;
  end.querySelector('button').onclick = () => { closeModal(); done(); say('baker', great ? t('You are a natural baker!') : t('Thank you for helping!')); };
  end.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// Golden rolls: take every roll out of the oven when it is golden.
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
    <div class="job-end"></div>`, { cls: 'roll-modal', locked: true });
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
    if (golden) track(S, 'golden', golden);
    $('#roll-msg').textContent = '';
    endShift(m, pay, t('Golden rolls: {count} of 6.', { count: golden }), done, golden >= 4);
  }
}

// Serve the customers: give each one what they ask for, before they lose patience.
const ITEMS = { loaf: 'Loaf of bread', baguette: 'Baguette', croissant: 'Croissant', pretzel: 'Pretzel', cookie: 'Fish cookie', doughnut: 'Doughnut' };
const townsfolk = () => ({
  hair: pick(OWNER_OPTIONS.hair)[0], hairColor: pick(OWNER_OPTIONS.hairColor.slice(0, 13)), skin: pick(OWNER_OPTIONS.skin),
  face: pick(['plain', 'grin', 'smirk', 'freckles', 'lashes', 'rosy', 'moustache', 'beard', 'sleepy', 'wink']),
  glasses: pick(['none', 'none', 'none', 'round', 'square', 'cateye', 'sunglasses']),
  topStyle: pick(['tee', 'long', 'puff', 'shirt', 'hoodie', 'sweater', 'turtleneck', 'cardigan', 'jacket', 'raincoat', 'dress', 'vest']),
  pattern: pick(['plain', 'plain', 'plain', 'stripes', 'dots', 'checks', 'flower', 'heart', 'star']), top: pick(OWNER_OPTIONS.top),
  hat: pick(['none', 'none', 'none', 'none', 'beanie', 'cap', 'beret', 'sunhat', 'bow', 'headband', 'flower']),
  neck: pick(['none', 'none', 'scarf', 'necklace', 'bowtie']), back: 'none', hold: 'none', accent: pick(OWNER_OPTIONS.top),
});
function serveGame(done) {
  const kinds = Object.keys(ITEMS);
  const total = SERVE.customers.length;
  let n = -1, pay = 0, served = 0, order, got, left, full, busy = true, timer = null;
  const m = modal(`<h2>${t('Serve the customers')}</h2>
    <p class="small">${t('Each customer shows you what they want. Tap the right things on the trays before they run out of patience.')}</p>
    <div class="sv-shop"><div class="sv-cust" id="sv-cust"></div><div class="sv-order" id="sv-order"></div></div>
    <div class="sv-patience" aria-hidden="true"><i id="sv-bar"></i></div>
    <div class="sv-trays">${kinds.map((k) => `<button class="sv-item" data-item="${k}">${BAKES[k]}<small>${t(ITEMS[k])}</small></button>`).join('')}</div>
    <p class="roll-msg" id="sv-msg"></p>
    <div class="job-end"></div>`, { cls: 'job-modal', locked: true });
  const drawOrder = () => {
    $('#sv-order').innerHTML = Object.entries(order).map(([k, c]) => `<span class="sv-want ${(got[k] || 0) >= c ? 'ok' : ''}">${BAKES[k]}<b>${got[k] || 0}/${c}</b></span>`).join('');
  };
  const next = () => {
    n++;
    if (n >= total) return finish();
    order = {};
    for (let i = 0; i < SERVE.customers[n]; i++) { const k = pick(kinds); order[k] = (order[k] || 0) + 1; }
    got = {};
    full = left = 15000 - n * 900;
    const c = $('#sv-cust');
    c.className = 'sv-cust';
    c.innerHTML = ownerSVG(townsfolk(), 'wave', 'upper');
    requestAnimationFrame(() => c.classList.add('in'));
    drawOrder();
    $('#sv-msg').textContent = t('Customer {n} of {count}', { n: n + 1, count: total });
    busy = false;
  };
  const leave = (happy) => {
    busy = true;
    const c = $('#sv-cust');
    c.classList.add(happy ? 'happy' : 'cross');
    later(900, () => { c.classList.add('out'); });
    later(1500, next);
  };
  timer = setInterval(() => {
    if (busy) return;
    left -= 100;
    const bar = $('#sv-bar');
    if (bar) { bar.style.width = `${Math.max(0, left / full) * 100}%`; bar.classList.toggle('low', left / full < 0.3); }
    if (left <= 0) { $('#sv-msg').textContent = t('Too slow! The customer leaves without buying anything.'); leave(false); }
  }, 100);
  onCleanup(() => clearInterval(timer));
  m.querySelector('.sv-trays').addEventListener('click', (e) => {
    const b = e.target.closest('[data-item]');
    if (!b || busy) return;
    const k = b.dataset.item;
    if (!order[k] || (got[k] || 0) >= order[k]) {
      left -= 1500;
      b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle');
      $('#sv-msg').textContent = t('The customer did not ask for that!');
      return;
    }
    got[k] = (got[k] || 0) + 1;
    drawOrder();
    if (Object.entries(order).some(([x, c]) => (got[x] || 0) < c)) return;
    const tip = left / full > 0.5 ? SERVE.tip : 0;
    pay += SERVE.pay + tip;
    served++;
    const c = $('#sv-cust');
    burst(c, c.clientWidth / 2, 20, COIN, 'coin', tip ? 2 : 1);
    $('#sv-msg').textContent = tip ? t('Thank you! And here is a tip for being so quick.') : t('Thank you, have a nice day!');
    leave(true);
  });
  later(500, next);
  function finish() {
    clearInterval(timer);
    $('#sv-msg').textContent = '';
    endShift(m, pay, t('Customers served: {count} of {total}.', { count: served, total }), done, served >= total - 1);
  }
}

// Decorate the cookies: watch the baker ice a cookie, then copy the colours in the same order.
const ICING_COLOURS = { '#f28bb6': 'Pink icing', '#f6d55c': 'Yellow icing', '#6fb3e8': 'Blue icing', '#7cc47a': 'Green icing', '#fbfaf6': 'White icing' };
function cookieGame(done) {
  const cols = Object.keys(ICING_COLOURS);
  const total = ICING.rounds.length;
  let r = -1, good = 0, pattern = [], mine = [];
  const m = modal(`<h2>${t('Decorate the cookies')}</h2>
    <p class="small">${t('Watch the baker ice a cookie. Then copy it: tap the colours in the same order, from the top and round like a clock.')}</p>
    <div class="ck-row"><figure><div class="ck-pic" id="ck-model"></div><figcaption>${t('The baker’s cookie')}</figcaption></figure><figure><div class="ck-pic" id="ck-mine"></div><figcaption>${t('Your cookie')}</figcaption></figure></div>
    <div class="ck-colours">${cols.map((c) => `<button class="ck-c" data-c="${c}" style="--c:${c}" aria-label="${t(ICING_COLOURS[c])}" disabled></button>`).join('')}</div>
    <p class="roll-msg" id="ck-msg"></p>
    <div class="job-end"></div>`, { cls: 'job-modal', locked: true });
  const lock = (on) => m.querySelectorAll('.ck-c').forEach((b) => { b.disabled = on; });
  const say2 = (text) => { $('#ck-msg').innerHTML = text; };
  const round = async () => {
    r++;
    if (r >= total) return finish();
    const len = ICING.rounds[r];
    pattern = Array.from({ length: len }, () => pick(cols));
    mine = [];
    lock(true);
    $('#ck-mine').innerHTML = ICED_COOKIE([], len);
    $('#ck-model').innerHTML = ICED_COOKIE([], len);
    say2(t('Cookie {n} of {count}: watch closely…', { n: r + 1, count: total }));
    await wait(700);
    for (let i = 1; i <= len; i++) {
      if (!m.isConnected) return;
      $('#ck-model').innerHTML = ICED_COOKIE(pattern.slice(0, i), len);
      await wait(700);
    }
    await wait(800);
    if (!m.isConnected) return;
    $('#ck-model').innerHTML = `<div class="ck-cover">${ICED_COOKIE([], len)}<b>?</b></div>`;
    say2(t('Your turn! Tap the colours.'));
    lock(false);
  };
  m.querySelector('.ck-colours').addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]');
    if (!b || b.disabled) return;
    const i = mine.length;
    mine.push(b.dataset.c);
    const len = pattern.length;
    const wrong = mine[i] !== pattern[i];
    $('#ck-mine').innerHTML = ICED_COOKIE(mine, len, wrong ? i : -1);
    if (!wrong && mine.length < len) return;
    lock(true);
    $('#ck-model').innerHTML = ICED_COOKIE(pattern, len);
    if (wrong) say2(t('Oops, that colour is different. On to the next cookie!'));
    else {
      good++;
      const pic = $('#ck-mine');
      burst(pic, pic.clientWidth / 2, 20, EMOJI('✨'), 'sparkle', 3);
      say2(t('A perfect copy!'));
    }
    later(1700, round);
  });
  round();
  function finish() {
    say2('');
    endShift(m, good * ICING.pay, t('Perfect cookies: {count} of {total}.', { count: good, total }), done, good >= total - 1);
  }
}

// Cake orders: build each cake just like the picture, from the bottom layer up.
const SPONGES = { '#7a4a2a': 'Chocolate sponge', '#f2a0b8': 'Strawberry sponge', '#f6e0a0': 'Vanilla sponge', '#a8dcc0': 'Mint sponge' };
const TOPS = { cherries: 'Cherries', berries: 'Strawberries', sprinkles: 'Sprinkles', candles: 'Candles' };
const topIcon = (top) => LAYER_CAKE({ layers: ['#f6e0a0', '#f6e0a0', '#f6e0a0'], top }).replace('viewBox="0 0 120 122"', 'viewBox="16 2 88 52"');
function cakeGame(done) {
  const layerCols = Object.keys(SPONGES);
  let n = -1, good = 0, pay = 0, want, mine;
  const m = modal(`<h2>${t('Cake orders')}</h2>
    <p class="small">${t('Make each cake just like the picture: three layers from the bottom up, then the top.')}</p>
    <div class="ck-row"><figure><div class="ca-pic" id="ca-want"></div><figcaption>${t('The order')}</figcaption></figure><figure><div class="ca-pic" id="ca-mine"></div><figcaption>${t('Your cake')}</figcaption></figure></div>
    <div class="ca-picks">
      <div class="ca-group" id="ca-layers">${layerCols.map((c) => `<button class="btn ca-b" data-layer="${c}"><i class="ca-sw" style="--c:${c}"></i>${t(SPONGES[c])}</button>`).join('')}</div>
      <div class="ca-group" id="ca-tops">${CAKE_TOPS.map((k) => `<button class="btn ca-b" data-top="${k}">${topIcon(k)}${t(TOPS[k])}</button>`).join('')}</div>
    </div>
    <div class="row-end"><button class="btn ghost small" id="ca-redo">${t('Start this cake again')}</button></div>
    <p class="roll-msg" id="ca-msg"></p>
    <div class="job-end"></div>`, { cls: 'job-modal', locked: true });
  const show = () => {
    $('#ca-mine').innerHTML = LAYER_CAKE(mine);
    const stage = mine.top ? 'done' : mine.layers.length < 3 ? 'layers' : 'tops';
    m.querySelectorAll('[data-layer]').forEach((b) => { b.disabled = stage !== 'layers'; });
    m.querySelectorAll('[data-top]').forEach((b) => { b.disabled = stage !== 'tops'; });
    $('#ca-redo').disabled = stage === 'done' || !mine.layers.length;
  };
  const next = () => {
    n++;
    if (n >= CAKES.count) return finish();
    want = { layers: Array.from({ length: 3 }, () => pick(layerCols)), top: pick(CAKE_TOPS) };
    mine = { layers: [], top: '' };
    $('#ca-want').innerHTML = LAYER_CAKE(want);
    $('#ca-msg').textContent = t('Cake {n} of {count}', { n: n + 1, count: CAKES.count });
    show();
  };
  m.addEventListener('click', (e) => {
    if (e.target.closest('#ca-redo')) { mine = { layers: [], top: '' }; return show(); }
    const b = e.target.closest('.ca-b');
    if (!b || b.disabled) return;
    if (b.dataset.layer) { mine.layers.push(b.dataset.layer); return show(); }
    mine.top = b.dataset.top;
    show();
    const right = mine.top === want.top && mine.layers.every((c, i) => c === want.layers[i]);
    const pic = $('#ca-mine');
    if (right) {
      good++;
      pay += CAKES.pay;
      burst(pic, pic.clientWidth / 2, 20, EMOJI('🎂'), 'sparkle', 3);
      $('#ca-msg').textContent = t('Just like the picture! The customer is delighted.');
    } else {
      pay += CAKES.cheap;
      $('#ca-msg').textContent = t('A bit different from the picture. The customer buys it anyway, but for less.');
    }
    later(1800, next);
  });
  next();
  function finish() {
    $('#ca-msg').textContent = '';
    endShift(m, pay, t('Perfect cakes: {count} of {total}.', { count: good, total: CAKES.count }), done, good >= CAKES.count - 1);
  }
}

// The till: each customer pays with a note; give the change by counting up from the price.
const PRICES = { loaf: 240, baguette: 180, croissant: 120, pretzel: 90, cookie: 50, doughnut: 130 };
const COINS = [200, 100, 50, 20, 10];
const cents = (c) => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(c / 100);
const coinLabel = (c) => (c >= 100 ? euro(c / 100) : t('{count}c', { count: c }));
const fewestCoins = (c) => COINS.reduce((n, v) => { n += Math.floor(c / v); c %= v; return n; }, 0);
function tillGame(done) {
  const total = TILL.customers.length;
  let n = -1, pay = 0, right = 0, price = 0, paid = 0, given = [], busy = true;
  const m = modal(`<h2>${t('At the till')}</h2>
    <p class="small">${t('Each customer pays with a note. Give back the change: tap coins until the price and your coins add up to the note.')}</p>
    <div class="sv-shop"><div class="sv-cust" id="tl-cust"></div><div class="tl-bill" id="tl-bill"></div></div>
    <div class="tl-sum" id="tl-sum"></div>
    <div class="tl-given" id="tl-given" data-empty="${t('Your coins go here. Tap one to take it back.')}"></div>
    <div class="tl-coins">${COINS.map((v) => `<button class="tl-coin c${v}" data-coin="${v}">${coinLabel(v)}</button>`).join('')}</div>
    <div class="row-end tl-btns"><button class="btn ghost small" id="tl-clear">${t('Take all the coins back')}</button><button class="btn primary" id="tl-give">${t('Give the change')}</button></div>
    <p class="roll-msg" id="tl-msg"></p>
    <div class="job-end"></div>`, { cls: 'job-modal', locked: true });
  const draw = () => {
    const sum = given.reduce((a, v) => a + v, 0);
    const st = price + sum === paid ? 'ok' : price + sum > paid ? 'over' : '';
    const el = $('#tl-sum');
    el.className = `tl-sum ${st}`;
    el.innerHTML = `${t('Price')} <b>${cents(price)}</b> + ${t('your coins')} <b>${cents(sum)}</b> = <b>${cents(price + sum)}</b>${st === 'ok' ? ' ✓' : st === 'over' ? ` <small>${t('Too much!')}</small>` : ''}`;
    $('#tl-given').innerHTML = given.map((v, i) => `<button class="tl-coin sm c${v}" data-back="${i}" aria-label="${t('Take back')}">${coinLabel(v)}</button>`).join('');
    m.querySelectorAll('.tl-coin[data-coin]').forEach((b) => { b.disabled = busy; });
    $('#tl-give').disabled = busy || !given.length;
    $('#tl-clear').disabled = busy || !given.length;
  };
  const next = () => {
    n++;
    if (n >= total) return finish();
    const items = Array.from({ length: TILL.customers[n] }, () => pick(Object.keys(PRICES)));
    price = items.reduce((a, k) => a + PRICES[k], 0);
    paid = price <= 500 && !(n === total - 1 && chance(0.5)) ? 500 : price <= 1000 ? 1000 : 2000;
    given = [];
    const c = $('#tl-cust');
    c.className = 'sv-cust';
    c.innerHTML = ownerSVG(townsfolk(), 'wave', 'upper');
    requestAnimationFrame(() => c.classList.add('in'));
    $('#tl-bill').innerHTML = `${items.map((k) => `<div class="tl-line">${BAKES[k]}<span>${t(ITEMS[k])}</span><b>${cents(PRICES[k])}</b></div>`).join('')}
      <div class="tl-line tl-total"><span>${t('Total')}</span><b>${cents(price)}</b></div>
      <div class="tl-line tl-paid"><span>${t('Pays with')}</span><b class="tl-note n${paid / 100}">${euro(paid / 100)}</b></div>`;
    $('#tl-msg').textContent = t('Customer {n} of {count}', { n: n + 1, count: total });
    busy = false;
    draw();
  };
  m.addEventListener('click', (e) => {
    if (busy) return;
    const coin = e.target.closest('[data-coin]'), back = e.target.closest('[data-back]');
    if (coin) { given.push(+coin.dataset.coin); given.sort((a, b) => b - a); return draw(); }
    if (back) { given.splice(+back.dataset.back, 1); return draw(); }
    if (e.target.closest('#tl-clear')) { given = []; return draw(); }
    if (!e.target.closest('#tl-give')) return;
    const change = paid - price, sum = given.reduce((a, v) => a + v, 0);
    busy = true;
    const c = $('#tl-cust');
    if (sum === change) {
      const tip = given.length === fewestCoins(change) ? TILL.tip : 0;
      right++;
      pay += TILL.pay + tip;
      burst(c, c.clientWidth / 2, 20, COIN, 'coin', tip ? 2 : 1);
      $('#tl-msg').textContent = tip ? t('Exactly right, and with the fewest coins! Here is a tip.') : t('Exactly right, thank you!');
      c.classList.add('happy');
    } else {
      $('#tl-msg').textContent = t('That is not right: the change was {money}.', { money: cents(change) });
      c.classList.add('cross');
    }
    draw();
    later(1600, () => c.classList.add('out'));
    later(2200, next);
  });
  later(500, next);
  function finish() {
    $('#tl-msg').textContent = '';
    busy = true;
    endShift(m, pay, t('Right change: {count} of {total}.', { count: right, total }), done, right >= total - 1);
  }
}

// Pastry pairs: the paper bags got mixed up. Open two at a time to find the pairs.
function pairsGame(done) {
  const kinds = Object.keys(BAKES);
  const cards = shuffle([...kinds, ...kinds]);
  let first = null, lock = false, tries = 0, found = 0;
  const m = modal(`<h2>${t('Pastry pairs')}</h2>
    <p class="small">${t('The baker packed two of everything, but the bags got mixed up. Open two bags at a time and find the pairs, in as few tries as you can.')}</p>
    <div class="pr-grid">${cards.map((k, i) => `<button class="pr-card" data-i="${i}" aria-label="${t('Paper bag')}"><span class="pr-in"><span class="pr-back">${PAPER_BAG}</span><span class="pr-front">${BAKES[k]}</span></span></button>`).join('')}</div>
    <p class="roll-msg" id="pr-msg">${t('Tries: {count}', { count: 0 })}</p>
    <div class="job-end"></div>`, { cls: 'job-modal', locked: true });
  m.querySelector('.pr-grid').addEventListener('click', (e) => {
    const b = e.target.closest('.pr-card');
    if (!b || lock || b.classList.contains('open') || found === kinds.length) return;
    b.classList.add('open');
    b.setAttribute('aria-label', t(ITEMS[cards[b.dataset.i]]));
    if (!first) { first = b; return; }
    const a = first;
    first = null;
    tries++;
    $('#pr-msg').textContent = t('Tries: {count}', { count: tries });
    if (cards[a.dataset.i] === cards[b.dataset.i]) {
      found++;
      later(350, () => { a.classList.add('done'); b.classList.add('done'); burst(b, b.clientWidth / 2, 10, EMOJI('✨'), 'sparkle'); });
      if (found === kinds.length) later(1000, finish);
      return;
    }
    lock = true;
    later(1000, () => { for (const x of [a, b]) { x.classList.remove('open'); x.setAttribute('aria-label', t('Paper bag')); } lock = false; });
  });
  function finish() {
    const pay = Math.max(PAIRS.worst, Math.min(PAIRS.best, PAIRS.par - tries));
    endShift(m, pay, t('All the pairs in {count} tries.', { count: tries }), done, tries <= 12);
  }
}

// The washing-up: scrub every stain off each dish before the time runs out.
const STAIN_COLOURS = ['#6b3e1f', '#c0392b', '#d9b26a', '#f28bb6', '#4a3a30'];
function washGame(done) {
  const dishes = shuffle(DISH_KINDS.slice()).slice(0, WASH.dishes);
  let n = -1, clean = 0, stains = [], left = WASH.time, busy = true, rub = null, over = false, bubbles = 0;
  const m = modal(`<h2>${t('The washing-up')}</h2>
    <p class="small">${t('Scrub every spot off the dish: keep your finger (or the mouse button) pressed and rub. Wash as many dishes as you can before the time is up.')}</p>
    <div class="ws-sink" id="ws-sink"><div class="ws-dish" id="ws-dish"></div></div>
    <div class="sv-patience" aria-hidden="true"><i id="ws-bar"></i></div>
    <p class="roll-msg" id="ws-msg"></p>
    <div class="job-end"></div>`, { cls: 'job-modal', locked: true });
  const sink = $('#ws-sink');
  const next = () => {
    n++;
    if (n >= dishes.length) return finish();
    const kind = dishes[n];
    const count = 4 + Math.min(n, 3);
    stains = [];
    for (let tries = 0; stains.length < count && tries < 200; tries++) {
      const x = kind === 'tray' ? rand(20, 80) : 50 + rand(-27, 27), y = kind === 'tray' ? rand(28, 70) : 50 + rand(-27, 27);
      if (kind !== 'tray' && Math.hypot(x - 50, y - 50) > 28) continue;
      if (stains.some((st) => Math.hypot(st.x - x, st.y - y) < 15)) continue;
      stains.push({ x: Math.round(x), y: Math.round(y), r: randInt(5, 8), c: pick(STAIN_COLOURS), dirt: 1 });
    }
    const d = $('#ws-dish');
    d.className = 'ws-dish from-right';
    d.innerHTML = DISH(kind, stains);
    requestAnimationFrame(() => requestAnimationFrame(() => d.classList.remove('from-right')));
    $('#ws-msg').textContent = t('Dish {n} of {count}', { n: n + 1, count: dishes.length });
    busy = false;
  };
  const point = (e) => { const r = $('#ws-dish').getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100, px: e.clientX - sink.getBoundingClientRect().left, py: e.clientY - sink.getBoundingClientRect().top }; };
  const scrub = (p, q) => {
    const dist = Math.min(20, Math.hypot(p.x - q.x, p.y - q.y));
    if (!dist) return;
    for (const st of stains) {
      if (st.dirt <= 0 || Math.hypot(p.x - st.x, p.y - st.y) > st.r + 7) continue;
      st.dirt -= dist / 50;
      const g = sink.querySelector(`.ws-st[data-i="${stains.indexOf(st)}"]`);
      if (g) g.style.opacity = Math.max(0, st.dirt);
    }
    if (++bubbles % 3 === 0) {
      const b = document.createElement('i');
      b.className = 'ws-bub';
      b.style.left = `${p.px}px`; b.style.top = `${p.py}px`;
      sink.append(b);
      setTimeout(() => b.remove(), 900);
    }
    if (stains.every((st) => st.dirt <= 0)) {
      busy = true;
      clean++;
      const d = $('#ws-dish');
      burst(sink, sink.clientWidth / 2, sink.clientHeight / 3, EMOJI('✨'), 'sparkle', 3);
      $('#ws-msg').textContent = t('Sparkling clean!');
      later(700, () => d.classList.add('gone'));
      later(1200, next);
    }
  };
  sink.addEventListener('pointerdown', (e) => { if (busy || over) return; e.preventDefault(); sink.setPointerCapture?.(e.pointerId); rub = point(e); });
  sink.addEventListener('pointermove', (e) => { if (!rub || busy || over) return; const p = point(e); scrub(p, rub); rub = p; });
  const stop = () => { rub = null; };
  sink.addEventListener('pointerup', stop); sink.addEventListener('pointercancel', stop); sink.addEventListener('lostpointercapture', stop);
  const timer = setInterval(() => {
    if (busy || over) return;
    left -= 100;
    const bar = $('#ws-bar');
    if (bar) { bar.style.width = `${Math.max(0, left / WASH.time) * 100}%`; bar.classList.toggle('low', left / WASH.time < 0.25); }
    if (left <= 0) finish(true);
  }, 100);
  onCleanup(() => clearInterval(timer));
  later(400, next);
  function finish(late = false) {
    if (over) return;
    over = true;
    clearInterval(timer);
    $('#ws-msg').textContent = late ? t('Time is up!') : '';
    endShift(m, clean * WASH.pay, t('Clean dishes: {count} of {total}.', { count: clean, total: dishes.length }), done, clean >= dishes.length - 1);
  }
}

// Mind the fire: hold the bellows to heat the oven, let go to cool it. Keep the needle in the green
// zone until each loaf is baked; too hot and it burns.
const FIRE_ZONES = [[48, 70], [54, 72], [58, 74]];
function fireGame(done) {
  let i = 0, heat = 25, vel = 0, hold = false, left = FIRE.time, baked = 0, burnt = 0, pay = 0, p = 0, char = 0, over = false, mood = '';
  let last = performance.now();
  const m = modal(`<h2>${t('Mind the fire')}</h2>
    <p class="small">${t('Hold the button to blow on the fire, let go to let it cool. Keep the needle in the green part until the loaf is baked. In the red part it burns!')}</p>
    <div class="fg-stage"><div class="fg-oven">${FIRE_OVEN}</div><div class="fg-side"><div class="fg-gauge" id="fg-gauge"></div><div class="fg-bake" aria-hidden="true"><i id="fg-prog"></i></div><div class="fg-loaves" id="fg-loaves"></div></div></div>
    <button class="btn primary fg-fan" id="fg-fan">${t('Hold to blow on the fire')}</button>
    <div class="sv-patience" aria-hidden="true"><i id="fg-time"></i></div>
    <p class="roll-msg" id="fg-msg"></p>
    <div class="job-end"></div>`, { cls: 'job-modal', locked: true });
  const fan = $('#fg-fan'), flames = m.querySelector('.fg-flames'), loaf = m.querySelector('.fg-loaf'), inside = m.querySelector('.fg-in');
  const mix = (a, b, k) => `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * Math.max(0, Math.min(1, k)))).join(',')})`;
  const results = [];
  const drawLoaves = () => { $('#fg-loaves').innerHTML = Array.from({ length: FIRE.loaves }, (_, j) => `<span class="fg-l ${results[j] || (j === i ? 'now' : '')}">${ROLL}</span>`).join(''); };
  const setZone = () => { $('#fg-gauge').innerHTML = HEAT_GAUGE(FIRE_ZONES[i]); p = 0; char = 0; drawLoaves(); };
  const on = (v) => (e) => { if (over) return; e.preventDefault(); hold = v; fan.classList.toggle('on', v); };
  fan.addEventListener('pointerdown', (e) => { fan.setPointerCapture?.(e.pointerId); on(true)(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) fan.addEventListener(ev, on(false));
  fan.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(true)(e); });
  fan.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') on(false)(e); });
  fan.addEventListener('contextmenu', (e) => e.preventDefault());
  const tick = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (over) return;
    vel += ((hold ? 34 : -22) - vel) * Math.min(1, dt / 0.45);
    heat = Math.max(0, Math.min(100, heat + vel * dt));
    if (heat === 0 || heat === 100) vel = 0;
    const [lo, hi] = FIRE_ZONES[i];
    const state = heat < lo ? 'cold' : heat <= hi ? 'good' : heat <= hi + 10 ? 'warm' : 'hot';
    if (state === 'good' || state === 'warm') p += dt * 1000;
    if (state === 'hot') char += dt * 1000;
    m.querySelector('.fg-needle')?.setAttribute('transform', `rotate(${(heat * 1.8 - 90).toFixed(1)} 60 62)`);
    const s = 0.25 + heat / 80;
    flames.setAttribute('transform', `translate(80 110) scale(${s.toFixed(2)}) translate(-80 -110)`);
    inside.setAttribute('fill', mix([42, 26, 20], [120, 52, 24], heat / 100));
    loaf.setAttribute('fill', char > 1500 ? mix([150, 92, 40], [60, 36, 20], (char - 1500) / 1500) : mix([246, 231, 200], [214, 146, 62], p / FIRE.need));
    $('#fg-prog').style.width = `${Math.min(1, p / FIRE.need) * 100}%`;
    left -= dt * 1000;
    const bar = $('#fg-time');
    bar.style.width = `${Math.max(0, left / FIRE.time) * 100}%`;
    bar.classList.toggle('low', left / FIRE.time < 0.25);
    if (state !== mood) {
      mood = state;
      $('#fg-msg').textContent = { cold: t('Too cold. Blow on the fire!'), good: t('Just right! Keep it there.'), warm: t('Getting hot… careful!'), hot: t('Too hot! The loaf is burning. Let go!') }[state];
    }
    if (p >= FIRE.need) {
      const bad = char > 1500;
      baked++;
      if (bad) burnt++;
      results.push(bad ? 'burnt' : 'done');
      pay += bad ? FIRE.cheap : FIRE.pay;
      const o = m.querySelector('.fg-oven');
      burst(o, o.clientWidth / 2, o.clientHeight / 2, bad ? EMOJI('💨') : EMOJI('🍞'), 'sparkle', 2);
      toast(bad ? t('A bit burnt, but the baker can still sell it cheaply.') : t('A perfect loaf!'), bad ? 'warn' : 'good');
      i++;
      if (i >= FIRE.loaves) return finish();
      setZone();
      mood = '';
    }
    if (left <= 0) finish();
  };
  const timer = setInterval(tick, 50);
  onCleanup(() => clearInterval(timer));
  setZone();
  function finish() {
    if (over) return;
    over = true;
    hold = false;
    clearInterval(timer);
    fan.disabled = true;
    $('#fg-msg').textContent = baked < FIRE.loaves ? t('Time is up!') : '';
    endShift(m, pay, t('Loaves baked: {count} of {total}.', { count: baked, total: FIRE.loaves }), done, baked === FIRE.loaves && !burnt);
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
  if (tw.strayPet) return chat('stray');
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
  { q: 'What do you call kittens born together?', a: ['A litter', 'A flock', 'A herd'], fact: 'Kittens born together are a litter. A mother cat usually has 3 to 5 kittens.' },
  { q: 'How long is a mother cat pregnant?', a: ['About 9 weeks', 'About 9 months', 'About 2 weeks'], fact: 'A cat is pregnant for about 9 weeks: roughly 63 to 65 days.' },
  { q: 'When do kittens open their eyes?', a: ['At 1 to 2 weeks old', 'The moment they are born', 'At 6 months old'], fact: 'Kittens are born with their eyes shut. They open them when they are 1 to 2 weeks old.' },
  { q: 'What colour are all kittens\' eyes at first?', a: ['Blue', 'Green', 'Brown'], fact: 'All kittens have blue eyes at first. Their real colour shows at about 6 to 8 weeks.' },
  { q: 'How fast can a house cat run?', a: ['About 45 km an hour', 'About 5 km an hour', 'About 150 km an hour'], fact: 'A house cat can sprint at about 45 km an hour, but only for a short dash.' },
  { q: 'When do cats purr?', a: ['When they are happy, and also to calm themselves', 'Only when they are hungry', 'Only to scare dogs'], fact: 'Cats purr when they are happy, but also when they are hurt or scared: purring calms them down.' },
  { q: 'What does a cat\'s rough tongue help with?', a: ['Combing its fur', 'Tasting sweets', 'Whistling'], fact: 'A cat\'s tongue is covered in tiny hooks that work like a comb when it washes.' },
  { q: 'Can cats taste sweet things?', a: ['No, they cannot taste sweetness', 'Yes, they love sugar', 'Only honey'], fact: 'Cats cannot taste sweet things at all. They are meat eaters through and through.' },
  { q: 'Which of these foods is poisonous for cats?', a: ['Chocolate', 'Cooked chicken', 'Cat food'], fact: 'Chocolate, onions, garlic and grapes are all poisonous for cats.' },
  { q: 'How much of their time do cats spend washing?', a: ['Up to half of the time they are awake', 'Almost none', 'One minute a week'], fact: 'Cats spend up to half of their awake time grooming. That is why they are so clean!' },
  { q: 'Why does a cat bring you a mouse or a toy?', a: ['It is sharing its catch with you', 'It wants you to fix it', 'It is bored of it'], fact: 'A cat that brings you its catch treats you like family, or is trying to teach you to hunt!' },
  { q: 'What does a twitching tail tip mean?', a: ['The cat is excited, or getting annoyed', 'The cat is fast asleep', 'The cat is cold'], fact: 'A twitching tail tip means the cat is focused, excited or getting annoyed. Time to give it some space.' },
  { q: 'A cat flattens its ears against its head. What does it mean?', a: ['It is scared or angry', 'It is listening to music', 'It is very happy'], fact: 'Flat ears mean fear or anger. Leave the cat alone until it calms down.' },
  { q: 'About how many whiskers does a cat have on its muzzle?', a: ['24', '4', '200'], fact: 'Most cats have about 24 whiskers on their muzzle, 12 on each side, in four rows.' },
  { q: 'Can cats see in total darkness?', a: ['No, but they see well in very dim light', 'Yes, perfectly', 'No, they are blind at night'], fact: 'Cats need a little light to see, but only about a sixth of the light people need.' },
  { q: 'Who hears higher sounds, a cat or a dog?', a: ['A cat', 'A dog', 'They hear exactly the same'], fact: 'Cats hear very high sounds, higher than dogs and much higher than people: perfect for hearing mice squeak.' },
  { q: 'How many muscles move each of a cat\'s ears?', a: ['32', '2', '100'], fact: 'Each cat ear has 32 muscles, so it can turn like a little satellite dish.' },
  { q: 'Why do cats love boxes?', a: ['They feel safe and cosy inside', 'They want to be posted', 'They are looking for toys'], fact: 'A box is a safe, cosy hiding place. Cats feel calmer when nothing can sneak up on them.' },
  { q: 'What do you call a cat with orange, black and white patches?', a: ['A calico cat', 'A tabby cat', 'A Siamese cat'], fact: 'A cat with orange, black and white patches is a calico. Almost all calico cats are female!' },
  { q: 'What is a tabby cat?', a: ['A cat with stripes, swirls or spots', 'A cat with no tail', 'A very small cat'], fact: 'Tabby is not a breed but a coat pattern with stripes, swirls or spots, and often an M on the forehead.' },
  { q: 'Which cat breed has almost no fur?', a: ['Sphynx', 'Maine Coon', 'Persian'], fact: 'The Sphynx has almost no fur. It feels warm and soft, like a peach, and needs regular baths.' },
  { q: 'Which is one of the biggest pet cat breeds?', a: ['Maine Coon', 'Singapura', 'Devon Rex'], fact: 'The Maine Coon is one of the biggest pet cats. Some weigh more than 8 kilos.' },
  { q: 'Which cat breed is known for liking water?', a: ['Turkish Van', 'Persian', 'Sphynx'], fact: 'Turkish Vans are called the swimming cats. Most other cats would rather stay dry.' },
  { q: 'How do cats manage to land on their feet?', a: ['They twist their body in the air', 'They have springs in their paws', 'They are just lucky'], fact: 'Cats twist in the air to land on their feet. Even so, a fall can hurt them, so keep windows safe!' },
  { q: 'How long can a well-cared-for cat live?', a: ['15 years or more', 'About 3 years', '100 years'], fact: 'Indoor cats with good care often live 15 years or more. The oldest known cat lived to 38!' },
  { q: 'Where did cats first start living with people?', a: ['In the Middle East, about 10,000 years ago', 'In Antarctica, last year', 'On the Moon'], fact: 'Cats moved in with people about 10,000 years ago in the Middle East, to catch mice in the grain stores.' },
  { q: 'Which ancient people had a goddess with the head of a cat?', a: ['The ancient Egyptians', 'The Vikings', 'The Aztecs'], fact: 'The ancient Egyptians loved cats and worshipped Bastet, a goddess with the head of a cat.' },
  { q: 'What is a male cat called?', a: ['A tom', 'A bull', 'A ram'], fact: 'A male cat is a tom. A female cat is a queen, and a baby is a kitten.' },
  { q: 'Your cat has not eaten anything for a whole day. What should you do?', a: ['Take it to the vet', 'Nothing, it will pass', 'Give it chocolate'], fact: 'A cat that stops eating can get ill fast. If your cat skips its food for a day, see the vet.' },
  { q: 'Why does a cat hiss?', a: ['To say: I am scared, stay away!', 'Because it is happy', 'To call its kittens'], fact: 'A hiss is a warning: I am scared, stay back! Never punish a hissing cat, just give it space.' },
  { q: 'Why do cats chatter at birds through the window?', a: ['They are excited but cannot get to them', 'They are singing along', 'They are cold'], fact: 'That funny chattering is excitement: the cat sees a bird it cannot catch.' },
  { q: 'How should you pick up a cat?', a: ['Support its chest and its back legs', 'By the tail', 'By one front leg'], fact: 'Hold a cat with one hand under its chest and the other under its back legs, so it feels safe.' },
  { q: 'Does a cat that eats wet food still need water?', a: ['Yes, fresh water every day', 'No, never', 'Only milk'], fact: 'Cats need fresh water every day. Many like moving water, which is why some drink from the tap!' },
  { q: 'What is special about a cat\'s nose?', a: ['Every nose print is different, like a fingerprint', 'It glows in the dark', 'It is always dry'], fact: 'Every cat has its own nose print, with little bumps and ridges, just like our fingerprints.' },
  { q: 'Why do kittens play-fight?', a: ['To practise hunting and learn to be gentle', 'Because they hate each other', 'To keep warm'], fact: 'Play-fighting teaches kittens to hunt and to be gentle: a kitten bitten too hard learns to soften its bite.' },
  { q: 'At what age can kittens leave their mother?', a: ['At about 12 weeks', 'At 1 week', 'At 2 years'], fact: 'Kittens should stay with their mother until they are about 12 weeks old.' },
  { q: 'Why do cats love sunny spots?', a: ['They like to be warm', 'To get a suntan', 'To hide from mice'], fact: 'Cats come from warm deserts. They like it warmer than we do, so they follow the sunny spots around the house.' },
  { q: 'What does a cat use its tail for on a narrow fence?', a: ['Balance', 'Steering, like a boat', 'Nothing at all'], fact: 'A cat\'s tail works like a tightrope walker\'s pole and helps it balance in narrow places.' },
  { q: 'Which plant can cats nibble safely?', a: ['Cat grass', 'Lilies', 'Cactus'], fact: 'Many cats love to nibble cat grass. It is safe and helps them bring up hairballs.' },
  { q: 'What is a hairball?', a: ['Fur a cat swallows when it washes', 'A ball of wool', 'A kind of cat toy'], fact: 'When cats wash, they swallow loose fur. Brushing your cat means fewer hairballs.' },
  { q: 'Why should you brush a long-haired cat?', a: ['To stop tangles and hairballs', 'To make it grow taller', 'You should never brush a cat'], fact: 'Long fur tangles easily. A gentle brush every day keeps it smooth, and most cats come to love it.' },
  { q: 'Where do most cats like to be stroked?', a: ['On the cheeks and under the chin', 'On the tummy', 'On the tail'], fact: 'Most cats love being stroked on the cheeks, under the chin and behind the ears, where their scent glands are.' },
  { q: 'A cat suddenly bites you while you stroke it. Why?', a: ['It has had enough', 'It is hungry', 'It wants to play the piano'], fact: 'A cat that bites during stroking is saying: that is enough now! Watch for a twitching tail before it happens.' },
  { q: 'What is the best way to say hello to a cat you do not know?', a: ['Hold out a finger for it to sniff', 'Pick it up straight away', 'Stare into its eyes'], fact: 'Let a new cat come to you. Hold out a finger: the cat may sniff it, like a nose-to-nose hello.' },
  { q: 'Why is staring at a cat rude?', a: ['To a cat, staring is a challenge', 'It makes the cat sleepy', 'Cats cannot see people'], fact: 'Cats feel threatened when you stare. Look away and blink slowly instead.' },
  { q: 'How many litter boxes should a home with two cats have?', a: ['Three', 'One', 'No litter box at all'], fact: 'The rule is one litter box for each cat, plus one more. Two cats: three boxes.' },
  { q: 'How does a cat climb down a tall tree?', a: ['Backwards, bottom first', 'Head first, running', 'It flies'], fact: 'A cat\'s claws all curve the same way, so climbing down head first is hard. Clever cats come down backwards.' },
  { q: 'Can cats pull their claws in?', a: ['Yes, they keep them tucked away', 'No, never', 'Only on Tuesdays'], fact: 'Cats keep their claws tucked in when they walk, so the claws stay sharp and the cat walks silently.' },
  { q: 'Which wild animal is the house cat\'s closest relative?', a: ['The African wildcat', 'The fox', 'The raccoon'], fact: 'House cats come from the African wildcat, which still lives in Africa and Asia today.' },
  { q: 'How long can a lion sleep in a day?', a: ['Up to 20 hours', '2 hours', 'Lions never sleep'], fact: 'Big cats are sleepy too: lions can sleep up to 20 hours a day.' },
  { q: 'Which big cat cannot roar, but purrs like a house cat?', a: ['The cheetah', 'The lion', 'The tiger'], fact: 'Cheetahs cannot roar. They purr, chirp and meow, just like house cats.' },
  { q: 'Who do grown-up cats meow at most?', a: ['People', 'Other cats', 'Mice'], fact: 'Grown-up cats hardly ever meow at each other. They meow mostly to talk to us!' },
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
  later(600, () => chat('librarian', true));
  const draw = () => {
    $('#tw-acts').innerHTML = act('quiz', t('Cat quiz'), S.town.quiz ? t('Done for today') : `${minutes(30)} · ${t('{money} for each right answer', { money: euro(QUIZ_PAY) })}`, S.town.quiz)
      + act('read', t('Read a book about cats'), minutes(20));
  };
  draw();
  sceneEl.querySelector('.town').addEventListener('click', (e) => {
    const tap = e.target.closest('[data-tap]')?.dataset.tap;
    if (tap === 'librarian') chat('librarian');
    if (tap === 'libcat') { chat('libcat'); later(500, () => chat('hush')); }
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
  // No question comes back until most of the others have been asked.
  const qs = shuffle(pool.length >= QUIZ_LEN ? pool : QUIZ.map((_, i) => i)).slice(0, QUIZ_LEN);
  tw.asked = [...tw.asked, ...qs].slice(-(QUIZ.length - QUIZ_LEN * 2));
  let n = 0, right = 0;
  const m = modal('<div id="qz"></div>', { cls: 'quiz-modal', locked: true });
  const box = m.querySelector('#qz');
  const ask = () => {
    const q = QUIZ[qs[n]];
    const answers = shuffle(q.a.map((text, k) => ({ text, ok: k === 0 })));
    box.innerHTML = `<p class="small muted">${t('Question {n} of {count}', { n: n + 1, count: QUIZ_LEN })}</p><h2>${t(q.q)}</h2>
      <div class="qz-answers">${answers.map((x, k) => `<button class="btn qz-a" data-k="${k}">${t(x.text)}</button>`).join('')}</div>
      <p class="qz-fact" id="qz-fact"></p><div class="row-end"><button class="btn primary" id="qz-next" hidden>${n < QUIZ_LEN - 1 ? t('Next question') : t('See the result')}</button></div>`;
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
      next.onclick = () => { n++; if (n < QUIZ_LEN) ask(); else end(); };
    };
  };
  const end = () => {
    tw.quiz = true;
    const bonus = right === QUIZ_LEN ? QUIZ_BONUS : 0;
    const pay = right * QUIZ_PAY + bonus;
    S.money += pay;
    if (right) track(S, 'quiz', right);
    spend(30);
    box.innerHTML = `<h2>${t('Right answers: {count} of {total}', { count: right, total: QUIZ_LEN })}</h2>
      <p>${pay ? t('The librarian gives you {money} from the quiz jar.', { money: `<b>${euro(pay)}</b>` }) : t('Never mind! Read a book about cats and try again tomorrow.')}${bonus ? ` ${t('Full marks! That includes a bonus of {money}.', { money: euro(bonus) })}` : ''}</p>
      <div class="row-end"><button class="btn primary" data-close>${t('OK')}</button></div>`;
    done();
    say('librarian', right === QUIZ_LEN ? t('Brilliant! You know your cats.') : right >= 3 ? t('Well done! Come back tomorrow for new questions.') : t('Come back tomorrow for new questions.'));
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
  later(600, () => chat('gardener', true));
  sceneEl.querySelector('.town').addEventListener('click', (e) => {
    if (e.target.closest('[data-tap="gardener"]')) chat('gardener');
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
