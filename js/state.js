// Game state: creation, persistence and the daily simulation.
import { RULES, MISSIONS, FIRST_WEEK_MISSIONS, ILLNESSES, RANDOM_ILLNESSES, PERSONALITIES } from './data.js';
import { generateShelter, generateCat } from './cats.js';
import { todayStr, clamp, chance, pick, shuffle } from './util.js';

const KEY = 'gameOfCat.save.v1';
const VERSION = 2;

export const freshDaily = () => ({ played: 0, fed: false, watered: false, walked: false, lessons: 0, explored: [], medsGiven: false });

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
    pantry: { foods: {}, treats: 0, catnip: 0 },
    owned: { brush: false, harness: false },
    home: { bed: null, toys: [], furniture: [], foodBowl: 0, waterBowl: 0, vaseBroken: false, messes: [] },
    week: { number: 1, missions: [], progress: {} },
    notifications: [],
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
  return s;
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && (s.version === 1 || s.version === VERSION)) {
      migrate(s);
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
      notify(s, `Mission complete: ${def.text} (+€${RULES.missionReward})`, 'mission');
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
      if (!d.fed) { missed.push('food'); cat.health -= 12; cat.happiness -= 10; }
      if (!d.watered) { missed.push('water'); cat.health -= 12; }
      if (d.played === 0) { missed.push('play time'); cat.happiness -= 15; cat.trust -= 4; }
      if (missed.length) msgs.push(`${cat.name} missed ${missed.join(', ')} yesterday.`);
    }
  }

  s.day++;
  s.money += RULES.dailyIncome;
  msgs.push(`Your job paid €${RULES.dailyIncome}.`);

  for (const cat of s.cats) {
    // Ageing: one year every 30 days.
    cat.ageDays++;
    if (cat.ageDays >= RULES.daysPerYear) {
      cat.ageDays = 0;
      cat.ageYears++;
      const t = `Happy birthday! ${cat.name} is now ${cat.ageYears} year${cat.ageYears === 1 ? '' : 's'} old.`;
      msgs.push(t);
      notify(s, t, 'birthday');
    }
    if (cat.bandage) cat.bandage--;
    if (caring) msgs.push(...catNight(s, cat));
  }

  if (caring) {
    // Overnight the bowls are emptied.
    s.home.foodBowl = 0;
    s.home.waterBowl = 0;
  }

  // New cats arrive at the asylum now and then.
  if (s.day - (s.lastRestock || 1) >= RULES.restockEvery && s.shelter.length < RULES.shelterSize) {
    const used = new Set([...s.shelter, ...s.cats].map((c) => c.name).filter(Boolean));
    s.shelter.push(generateCat(used));
    s.lastRestock = s.day;
    if (s.phase === 'free') msgs.push('A new cat has arrived at the cat asylum.');
  }

  // A new list of missions every week.
  const weekNo = Math.floor((s.day - 1) / 7) + 1;
  if (s.phase === 'free' && weekNo !== s.week.number) {
    startWeek(s, weekNo);
    msgs.push('A new week: your mission list has been updated.');
    notify(s, `Week ${weekNo}: new missions are available.`, 'mission');
  }

  for (const cat of s.cats) cat.daily = freshDaily();
  return msgs;
}

// One night for one cat: sickness, medicine and the vet schedule.
function catNight(s, cat) {
  const msgs = [];
  const n = cat.name;

  if (cat.meds) {
    // Medicine has to be given every day until the course is finished.
    if (!cat.daily.medsGiven) {
      if (chance(0.45)) {
        const id = cat.meds.illness;
        cat.meds = null;
        makeSick(s, cat, id);
        const t = `${n} missed their ${ILLNESSES[id].meds?.name || 'medicine'} and is sick again.`;
        msgs.push(t); notify(s, t, 'sick');
      } else msgs.push(`Don't forget ${n}'s ${cat.meds.name} today.`);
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
      const t = `Emergency! ${n} collapsed in the night from ${ill.name}. The vet treated ${n} and sent a bill of €${bill}.`;
      msgs.push(t); notify(s, t, 'sick');
    } else if (cat.sickDays >= 2) {
      const t = `${n} is very sick with ${ill.name} and can't get up. Go to the vet now!`;
      msgs.push(t); notify(s, t, 'sick');
    } else {
      msgs.push(`${n} still ${ill.hint}. Take ${n} to the vet.`);
    }
  } else if (!cat.meds) {
    const risk = { low: 0.03, medium: 0.07, high: 0.12 }[cat.hidden.sickRisk];
    const neglect = cat.health < 50 ? 0.1 : 0;
    if (chance(risk + neglect)) {
      const id = pick(RANDOM_ILLNESSES);
      makeSick(s, cat, id);
      const t = `${n} seems unwell: ${n} ${ILLNESSES[id].hint}. Take ${n} to the vet.`;
      msgs.push(t); notify(s, t, 'sick');
    }
  }

  // Vet schedule: every 15 days.
  if (cat.nextVetDay) {
    const left = cat.nextVetDay - s.day;
    if (left === 1) { const t = `Reminder: ${n}'s vet check-up is tomorrow (day ${cat.nextVetDay}).`; msgs.push(t); notify(s, t, 'vet'); }
    else if (left === 0) { const t = `${n}'s vet check-up is due today.`; msgs.push(t); notify(s, t, 'vet'); }
    else if (left < 0) { cat.health -= 3; const t = `${n}'s vet check-up is ${-left} day${left === -1 ? '' : 's'} overdue.`; msgs.push(t); notify(s, t, 'vet'); }
  } else if (!cat.vetDone) {
    const t = `${n} still needs a first check-up at the vet.`; msgs.push(t);
  }

  cat.health = clamp(cat.health, 5, 100);
  cat.happiness = clamp(cat.happiness, 0, 100);
  cat.trust = clamp(cat.trust, 0, 100);
  if (cat.health < 30 && !cat.sick) msgs.push(`${n} is very weak. Care for them and visit the vet.`);
  return msgs;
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
    daily: freshDaily(),
  };
  delete c.mood;
  s.cats.push(c);
  s.sel = c.id;
  s.shelter = s.shelter.filter((x) => x.id !== cat.id);
  if (s.phase === 'asylum') s.phase = 'toVet';
  return c;
}
