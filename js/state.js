// Game state: creation, persistence and the daily simulation.
import { RULES, MISSIONS, FIRST_WEEK_MISSIONS, ILLNESSES, PERSONALITIES } from './data.js';
import { generateShelter } from './cats.js';
import { todayStr, clamp, chance, pick, shuffle } from './util.js';

const KEY = 'gameOfCat.save.v1';

export function newState() {
  return {
    version: 1,
    day: 1,
    money: RULES.startMoney,
    lastRealDate: todayStr(),
    // Onboarding phases follow the design's day-one order:
    // asylum -> toVet -> toHome -> toShop -> unpack -> free
    phase: 'asylum',
    scene: 'intro',
    shelter: generateShelter(),
    cat: null,
    bag: [], // bought items not yet put down at home
    pantry: { foods: {}, treats: 0 },
    owned: { brush: false, harness: false },
    home: { bed: null, toys: [], foodBowl: 0, waterBowl: 0, vaseBroken: false },
    daily: { played: 0, fed: false, watered: false },
    week: { number: 1, missions: [], progress: {} },
    notifications: [],
    unread: 0,
    vetPaper: null, // { allergies: [] } once the vet hands it over
  };
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version === 1) return s;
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
  const cat = s.cat;
  const caring = cat && (s.phase === 'free' || s.phase === 'unpack');

  if (caring) {
    const missed = [];
    if (!s.daily.fed) { missed.push('food'); cat.health -= 12; cat.happiness -= 10; }
    if (!s.daily.watered) { missed.push('water'); cat.health -= 12; }
    if (s.daily.played === 0) { missed.push('play time'); cat.happiness -= 15; cat.trust -= 4; }
    if (missed.length) msgs.push(`${cat.name} missed ${missed.join(', ')} yesterday.`);
  }

  s.day++;
  s.money += RULES.dailyIncome;
  msgs.push(`Your job paid €${RULES.dailyIncome}.`);

  if (cat) {
    // Ageing: one year every 30 days.
    cat.ageDays++;
    if (cat.ageDays >= RULES.daysPerYear) {
      cat.ageDays = 0;
      cat.ageYears++;
      const t = `Happy birthday! ${cat.name} is now ${cat.ageYears} year${cat.ageYears === 1 ? '' : 's'} old.`;
      msgs.push(t);
      notify(s, t, 'birthday');
    }

    if (caring) {
      // Sickness
      if (cat.sick) {
        cat.health -= 8;
        cat.happiness -= 5;
        msgs.push(`${cat.name} is still sick with ${cat.sick}. Go to the vet.`);
      } else {
        const risk = { low: 0.03, medium: 0.07, high: 0.12 }[cat.hidden.sickRisk];
        const neglect = cat.health < 50 ? 0.1 : 0;
        if (chance(risk + neglect)) {
          cat.sick = pick(ILLNESSES);
          const t = `${cat.name} seems unwell. Take them to the vet.`;
          msgs.push(t);
          notify(s, t, 'sick');
        }
      }

      // Vet schedule: every 15 days.
      if (cat.nextVetDay) {
        const left = cat.nextVetDay - s.day;
        if (left === 1) { const t = `Reminder: ${cat.name}'s vet check-up is tomorrow (day ${cat.nextVetDay}).`; msgs.push(t); notify(s, t, 'vet'); }
        else if (left === 0) { const t = `${cat.name}'s vet check-up is due today.`; msgs.push(t); notify(s, t, 'vet'); }
        else if (left < 0) { cat.health -= 3; const t = `${cat.name}'s vet check-up is ${-left} day${left === -1 ? '' : 's'} overdue.`; msgs.push(t); notify(s, t, 'vet'); }
      }

      // Overnight the bowls are emptied.
      s.home.foodBowl = 0;
      s.home.waterBowl = 0;
      cat.health = clamp(cat.health, 5, 100);
      cat.happiness = clamp(cat.happiness, 0, 100);
      cat.trust = clamp(cat.trust, 0, 100);
      if (cat.health < 30) msgs.push(`${cat.name} is very weak. Care for them and visit the vet.`);
    }
  }

  // A new list of missions every week.
  const weekNo = Math.floor((s.day - 1) / 7) + 1;
  if (s.phase === 'free' && weekNo !== s.week.number) {
    startWeek(s, weekNo);
    msgs.push('A new week: your mission list has been updated.');
    notify(s, `Week ${weekNo}: new missions are available.`, 'mission');
  }

  s.daily = { played: 0, fed: false, watered: false };
  return msgs;
}

export function adoptCat(s, cat, name) {
  s.money -= cat.price;
  s.cat = {
    ...cat,
    name,
    health: 90,
    happiness: 60,
    trust: cat.personality === 'shy' ? 5 : cat.personality === 'aggressive' ? 10 : 30,
    sick: null,
    tricks: [],
    vetDone: false,
    nextVetDay: null,
    adoptedDay: s.day,
  };
  s.shelter = s.shelter.filter((c) => c.id !== cat.id);
  s.phase = 'toVet';
}
