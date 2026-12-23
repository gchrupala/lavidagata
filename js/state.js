// Game state: creation, persistence and the daily simulation.
import { RULES, MISSIONS, FIRST_WEEK_MISSIONS, ILLNESSES, RANDOM_ILLNESSES, PERSONALITIES, CLOCK, MEALS, ESCAPE, LAKE_ACTIVITIES, OWNER_DEFAULT, HOUSE_ROOMS, BED_NIGHTS } from './data.js';
import { generateShelter, generateCat } from './cats.js';
import { todayStr, clamp, chance, pick, pickWeighted, shuffle, randInt, euro } from './util.js';
import { t, catP } from './i18n.js';
import { season } from './season.js';

const KEY = 'gameOfCat.save.v1';
const VERSION = 3;

// `meals` and `drinks` hold the meal times (indexes into MEALS) a cat was fed and given water.
// `from` is the clock time the cat's day started (later for a cat adopted during the day).
// The places around town: today's jobs, the stray in the park, the library cat and the garden beds.
export const freshTown = () => ({ day: 0, shift: false, search: null, quiz: false, asked: [], read: [], stray: null, strayHere: false, strayPet: 0, strayDays: 0, strayNext: 0, libCat: null, beds: [null, null, null], heard: {}, gifts: [], chats: 0, job: null });
export const freshDaily = (from = CLOCK.start) => ({ played: 0, meals: [], drinks: [], walked: false, lessons: 0, explored: [], medsGiven: false, catnip: false, escapeAt: null, escaped: false, from });

// ---- the clock and meal times ---------------------------------------------
export const clockStr = (t) => `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
// The meal time open at clock time t, or -1 between meal times.
export const mealAt = (t) => MEALS.findIndex((m) => t >= m.from && t < m.to);
// The next meal time that opens after t, or -1 if there is none today.
export const nextMeal = (t) => MEALS.findIndex((m) => m.from > t);
// Meal times that count for this cat today (ones that ended before it arrived don't).
export const mealsFor = (cat) => MEALS.map((m, i) => i).filter((i) => MEALS[i].to > (cat.daily.from ?? CLOCK.start));
// Is food or water due for this cat right now?
export function due(s, cat, kind) {
  if (cat.away) return false;
  const i = mealAt(s.clock);
  const list = kind === 'food' ? cat.daily.meals : cat.daily.drinks;
  return i >= 0 && mealsFor(cat).includes(i) && !list.includes(i);
}

// Chance that a cat runs off to the lake today.
export function escapeChance(cat) {
  const base = ESCAPE[cat.personality] ?? 0.05;
  return clamp(base * (1.2 - (cat.trust / 100) * 0.8), 0.01, 0.4);
}

export function newState() {
  return {
    version: VERSION,
    day: 1,
    money: RULES.startMoney,
    lastRealDate: todayStr(),
    // Onboarding phases follow the design's day-one order:
    // asylum -> toVet -> toHome -> toShop -> unpack -> free
    phase: 'asylum',
    scene: 'intro',
    shelter: generateShelter(),
    lastRestock: 1,
    cats: [],
    sel: null, // id of the selected cat
    bag: [], // bought items not yet put down at home
    clock: CLOCK.start,
    owner: { ...OWNER_DEFAULT },
    pantry: { foods: {}, treats: 0, catnip: 0 },
    owned: { brush: false, harness: false },
    home: { bed: null, toys: [], furniture: [], foodBowl: 0, waterBowl: 0, vaseBroken: false, messes: [], litter: 0, paperRoll: false, rooms: [], building: null },
    week: { number: 1, missions: [], progress: {} },
    notifications: [],
    birthdays: [], // cats whose birthday has not been celebrated on screen yet
    lake: { best: 0, found: [], fishDay: 0, fish: 0, gift: 0, sos: null, rescued: [] }, // best stone skip, shore finds, fish caught today, island rescue
    town: freshTown(),
    unread: 0,
  };
}

// Old saves had one cat in `s.cat`, one shared `s.daily` and illness names as text.
function migrate(s) {
  if (s.version === 1) {
    const byName = Object.fromEntries(Object.entries(ILLNESSES).map(([id, d]) => [d.name, id]));
    s.cats = s.cat ? [s.cat] : [];
    for (const c of s.cats) {
      c.daily = { ...freshDaily(), ...(s.daily || {}) };
      c.sick = c.sick ? byName[c.sick] || 'cold' : null;
      c.sickDays = 0;
    }
    s.sel = s.cat ? s.cat.id : null;
    s.lastRestock = s.day;
    s.pantry.catnip = s.pantry.catnip || 0;
    s.home.furniture = s.home.furniture || [];
    s.home.messes = [];
    delete s.cat; delete s.daily; delete s.vetPaper;
    s.version = 2;
  }
  if (s.version === 2) {
    // Food and water became three meal times a day; the day got a clock.
    for (const c of s.cats) {
      const d = c.daily;
      d.meals = d.fed ? [0] : [];
      d.drinks = d.watered ? [0] : [];
      delete d.fed; delete d.watered;
      d.from = CLOCK.start;
      c.away = null;
      c.badFoods = [];
    }
    s.clock = CLOCK.start;
    s.owner = { ...OWNER_DEFAULT };
    s.home.litter = 0;
    s.home.paperRoll = false;
    s.version = 3;
  }
  if (!s.home.rooms) {
    // The house got a cat limit that grows with new rooms. Players who already
    // have more cats than the basic house fits get those rooms for free.
    const extra = Math.max(0, s.cats.length - RULES.baseCats);
    s.home.rooms = HOUSE_ROOMS.slice(0, extra).map((r) => r.id);
    s.home.building = null;
    if (extra) notify(s, t('Your house grew to fit all your cats: you now have a {rooms}.', { rooms: HOUSE_ROOMS.slice(0, extra).map((r) => t(r.name).toLowerCase()).join(t(' and a ')) }), 'info');
  }
  s.birthdays = s.birthdays || [];
  // Cats got a sex (Polish grammar needs it). Old cats get one from their name.
  for (const c of [...s.cats, ...(s.shelter || [])]) {
    if (!c.sex) c.sex = /a$/i.test(c.name || '') || c.id % 2 ? 'f' : 'm';
  }
  s.lake = { best: 0, found: [], fishDay: 0, fish: 0, gift: 0, sos: null, rescued: [], ...(s.lake || {}) };
  s.town = { ...freshTown(), ...(s.town || {}) };
  return s;
}

// How many cats the house fits: the basic house plus one cat per extra room.
// A room still being built does not count yet.
export const capacity = (s) => Math.min(RULES.maxCats, RULES.baseCats + s.home.rooms.filter((r) => r !== s.home.building).length);

// With the playroom's self-playing toys, the cats get their play time every day by themselves.
export const selfPlay = (s) => !!s.home.playToys && s.home.rooms.includes('playroom') && s.home.building !== 'playroom';

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version >= 1 && s.version <= VERSION) {
      migrate(s);
      s.owner = { ...OWNER_DEFAULT, ...(s.owner || {}) }; // looks saved before new options existed
      // Missions that were renamed or removed.
      for (const m of s.week.missions) if (m.id === 'pet10') m.id = 'pet5';
      s.week.missions = s.week.missions.filter((m) => missionDef(m.id));
      return s;
    }
  } catch (e) { /* ignore corrupt saves */ }
  return null;
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked */ }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
}

export function notify(s, text, kind = 'info') {
  s.notifications.unshift({ day: s.day, text, kind });
  s.notifications = s.notifications.slice(0, 60);
  s.unread++;
}

// Trust makes every personality more willing over time.
export function willing(cat, trait) {
  const base = PERSONALITIES[cat.personality][trait];
  return clamp(base + (1 - base) * (cat.trust / 100) * 0.8, 0, 0.98);
}

// Makes a cat sick (no-op if it already is).
export function makeSick(s, cat, id) {
  if (cat.sick) return false;
  cat.sick = id;
  cat.sickDays = 0;
  cat.meds = null;
  return true;
}

// ---- missions -----------------------------------------------------------
export function startWeek(s, number) {
  // The very first list uses the missions from the design document.
  const ids = s.week.missions.length === 0 ? FIRST_WEEK_MISSIONS : pickWeekMissions(s);
  s.week = {
    number,
    missions: ids.map((id) => ({ id, done: false })),
    progress: {},
  };
}

function pickWeekMissions(s) {
  const prev = new Set(s.week.missions.map((m) => m.id));
  const pool = shuffle(MISSIONS.map((m) => m.id)).sort((a, b) => prev.has(a) - prev.has(b));
  const chosen = [];
  const metrics = new Set();
  for (const id of pool) {
    const m = MISSIONS.find((x) => x.id === id);
    if (metrics.has(m.metric)) continue;
    chosen.push(id);
    metrics.add(m.metric);
    if (chosen.length === RULES.missionsPerWeek) break;
  }
  return chosen;
}

export const missionDef = (id) => MISSIONS.find((m) => m.id === id);

// Increment a weekly counter; returns missions completed by this step.
export function track(s, metric, amount = 1) {
  s.week.progress[metric] = (s.week.progress[metric] || 0) + amount;
  const completed = [];
  for (const m of s.week.missions) {
    const def = missionDef(m.id);
    if (!m.done && def.metric === metric && s.week.progress[metric] >= def.target) {
      m.done = true;
      s.money += RULES.missionReward;
      completed.push(def);
      notify(s, t('Mission complete: {mission} (+{money})', { mission: t(def.text), money: euro(RULES.missionReward) }), 'mission');
    }
  }
  return completed;
}

// ---- the daily simulation -------------------------------------------------
// Moves the game forward one day and returns a list of morning messages.
export function advanceDay(s) {
  const msgs = [];
  const caring = s.phase === 'free' || s.phase === 'unpack';

  if (caring) {
    for (const cat of s.cats) {
      const d = cat.daily;
      const missed = [];
      const slots = mealsFor(cat);
      const food = slots.filter((i) => !d.meals.includes(i)).length;
      const water = slots.filter((i) => !d.drinks.includes(i)).length;
      if (food) { missed.push(t('{count} meals', { count: food })); cat.health -= 4 * food; cat.happiness -= 3 * food; cat.trust -= 1; }
      if (water) { missed.push(t('water {count} times', { count: water })); cat.health -= 4 * water; }
      if (d.played === 0 && !selfPlay(s)) { missed.push(t('play time')); cat.happiness -= 15; cat.trust -= 4; }
      if (missed.length) msgs.push(t('{n} missed {list} yesterday.', catP(cat, { n: cat.name, list: missed.join(', ') })));
      if (cat.away) {
        // A runaway cat that wasn't found comes home by itself in the night.
        cat.away = null;
        cat.health -= 8; cat.happiness -= 5; cat.trust -= 3;
        const msg = t('{n} came home in the night, wet, muddy and hungry.', catP(cat, { n: cat.name }));
        msgs.push(msg); notify(s, msg, 'info');
      }
    }
  }

  // Watered garden beds grow a little in the night.
  for (const b of s.town.beds) if (b) { if (b.wet && b.stage < BED_NIGHTS) b.stage++; b.wet = false; }

  s.day++;
  s.money += RULES.dailyIncome;
  msgs.push(t('Your job paid {money}.', { money: euro(RULES.dailyIncome) }));

  for (const cat of s.cats) {
    // Ageing: one year every 30 days.
    cat.ageDays++;
    if (cat.ageDays >= RULES.daysPerYear) {
      cat.ageDays = 0;
      cat.ageYears++;
      const msg = t('Happy birthday! {n} is now {count} years old.', catP(cat, { n: cat.name, count: cat.ageYears }));
      msgs.push(msg);
      notify(s, msg, 'birthday');
      s.birthdays.push({ id: cat.id, age: cat.ageYears });
    }
    if (cat.bandage) cat.bandage--;
    if (caring) msgs.push(...catNight(s, cat));
  }

  if (caring) {
    // Overnight the bowls are emptied.
    s.home.foodBowl = 0;
    s.home.waterBowl = 0;
    if (s.home.litter >= RULES.litterUses) {
      for (const cat of s.cats) cat.happiness = clamp(cat.happiness - 4, 0, 100);
      msgs.push(t('The litter box is dirty. The cats are not happy about it.'));
    }
  }
  s.clock = CLOCK.start;

  // New cats arrive at the asylum now and then.
  if (s.day - (s.lastRestock || 1) >= RULES.restockEvery && s.shelter.length < RULES.shelterSize) {
    const used = new Set([...s.shelter, ...s.cats].map((c) => c.name).filter(Boolean));
    s.shelter.push(generateCat(used));
    s.lastRestock = s.day;
    if (s.phase === 'free') msgs.push(t('A new cat has arrived at the cat asylum.'));
  }

  // A new list of missions every week.
  const weekNo = Math.floor((s.day - 1) / 7) + 1;
  if (s.phase === 'free' && weekNo !== s.week.number) {
    startWeek(s, weekNo);
    msgs.push(t('A new week: your mission list has been updated.'));
    notify(s, t('Week {week}: new missions are available.', { week: weekNo }), 'mission');
  }

  for (const cat of s.cats) {
    cat.daily = freshDaily();
    // Some cats will try to slip out to the lake at some point today.
    if (s.phase === 'free' && s.day > (cat.adoptedDay || 1) + 1 && !cat.sick && chance(escapeChance(cat))) cat.daily.escapeAt = randInt(9 * 60, 19 * 60);
  }
  return msgs;
}

// One night for one cat: sickness, medicine and the vet schedule.
function catNight(s, cat) {
  const msgs = [];
  // Messages are escaped when shown, so they use the raw name.
  const p = (extra) => catP(cat, { n: cat.name, ...extra });

  if (cat.meds) {
    // Medicine has to be given every day until the course is finished.
    if (!cat.daily.medsGiven) {
      if (chance(0.45)) {
        const id = cat.meds.illness;
        cat.meds = null;
        makeSick(s, cat, id);
        const msg = t('{n} missed their {meds} and is sick again.', p({ meds: t(ILLNESSES[id].meds?.name || 'medicine') }));
        msgs.push(msg); notify(s, msg, 'sick');
      } else msgs.push(t("Don't forget {n}'s {meds} today.", p({ meds: t(cat.meds.name) })));
    }
  }

  if (cat.sick) {
    // An illness gets worse every day it is not treated.
    cat.sickDays = (cat.sickDays || 0) + 1;
    cat.health -= 6 + cat.sickDays * 3;
    cat.happiness -= 6;
    const id = cat.sick;
    const ill = ILLNESSES[id];
    if (cat.health <= 12) {
      // Emergency: a neighbour rushes the cat to the vet.
      const bill = Math.min(RULES.emergencyBill, Math.max(0, s.money));
      s.money -= bill;
      cat.sick = null; cat.sickDays = 0; cat.health = 45; cat.trust -= 5;
      if (ill.meds) cat.meds = { illness: id, name: ill.meds.name, left: ill.meds.doses };
      if (ill.bandage) cat.bandage = ill.bandage;
      const msg = t('Emergency! {n} collapsed in the night from {ill}. The vet treated {n} and sent a bill of {money}.', p({ ill: t(ill.name, p()), money: euro(bill) }));
      msgs.push(msg); notify(s, msg, 'sick');
    } else if (cat.sickDays >= 2) {
      const msg = t("{n} is very sick with {ill} and can't get up. Go to the vet now!", p({ ill: t(ill.name, p()) }));
      msgs.push(msg); notify(s, msg, 'sick');
    } else {
      msgs.push(t('{n} still {hint}. Take {n} to the vet.', p({ hint: t(ill.hint, p()) })));
    }
  } else if (!cat.meds) {
    const risk = { low: 0.03, medium: 0.07, high: 0.12 }[cat.hidden.sickRisk];
    const neglect = cat.health < 50 ? 0.1 : 0;
    if (chance(risk + neglect)) {
      // The vaccine from the vet keeps colds away for two months.
      const id = pick(RANDOM_ILLNESSES.filter((x) => x !== 'cold' || !cat.vaccineDay || s.day - cat.vaccineDay > 60));
      makeSick(s, cat, id);
      const msg = t('{n} seems unwell: {n} {hint}. Take {n} to the vet.', p({ hint: t(ILLNESSES[id].hint, p()) }));
      msgs.push(msg); notify(s, msg, 'sick');
    }
  }

  // Vet schedule: every 15 days.
  if (cat.nextVetDay) {
    const left = cat.nextVetDay - s.day;
    if (left === 1) { const msg = t("Reminder: {n}'s vet check-up is tomorrow (day {day}).", p({ day: cat.nextVetDay })); msgs.push(msg); notify(s, msg, 'vet'); }
    else if (left === 0) { const msg = t("{n}'s vet check-up is due today.", p()); msgs.push(msg); notify(s, msg, 'vet'); }
    else if (left < 0) { cat.health -= 3; const msg = t("{n}'s vet check-up is {count} days overdue.", p({ count: -left })); msgs.push(msg); notify(s, msg, 'vet'); }
  } else if (!cat.vetDone) {
    const msg = t('{n} still needs a first check-up at the vet.', p()); msgs.push(msg);
  }

  cat.health = clamp(cat.health, 5, 100);
  cat.happiness = clamp(cat.happiness, 0, 100);
  cat.trust = clamp(cat.trust, 0, 100);
  if (cat.health < 30 && !cat.sick) msgs.push(t('{n} is very weak. Care for them and visit the vet.', p()));
  return msgs;
}

// A runaway cat goes to the lake and gets busy there.
export function runAway(s, cat) {
  cat.daily.escaped = true;
  // No frogs or butterflies to chase in winter.
  const acts = Object.entries(LAKE_ACTIVITIES).filter(([k]) => season() !== 'winter' || (k !== 'frog' && k !== 'butterfly'));
  cat.away = { place: 'lake', activity: pickWeighted(acts), since: s.clock };
}

export function adoptCat(s, cat, name) {
  s.money -= cat.price;
  const c = {
    ...cat,
    name,
    health: 90,
    happiness: 60,
    trust: cat.personality === 'shy' ? 5 : cat.personality === 'aggressive' ? 10 : 30,
    sick: null,
    sickDays: 0,
    meds: null,
    bandage: 0,
    collar: null,
    tricks: [],
    trickProgress: {},
    vetDone: false,
    nextVetDay: null,
    adoptedDay: s.day,
    away: null,
    badFoods: [],
    daily: freshDaily(s.phase === 'free' ? s.clock : CLOCK.start),
  };
  delete c.mood;
  s.cats.push(c);
  s.sel = c.id;
  s.shelter = s.shelter.filter((x) => x.id !== cat.id);
  if (s.phase === 'asylum') s.phase = 'toVet';
  return c;
}
