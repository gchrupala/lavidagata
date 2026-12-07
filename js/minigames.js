// Hands-on mini-games: teaching tricks, playing, petting and brushing, giving medicine,
// and the vet's exam tools and treatments. Each returns a Promise with its result and
// leaves the game state alone: main.js applies the result.
import { modal, closeModal, burst, wait } from './ui.js';
import { catSVG, catWalkSVG } from './cats.js';
import { ICONS, SIGNALS, HAND, HOOP, TOOLS, itemSVG } from './art.js';
import { itemById, COATS, PERSONALITIES } from './data.js';
import { clamp, chance, pick, rand, escapeHtml as h } from './util.js';

const HEART = `<span class="fx-heart">${ICONS.heart}</span>`;
const head = (title) => `<div class="mg-head"><h2>${title}</h2><button class="btn ghost small" data-quit>Stop</button></div>`;
const relPos = (el, e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };

// ---------------------------------------------------------------------------
// Training: repeat the trick's hand signals, then praise the cat at the right moment.
// ---------------------------------------------------------------------------
const WRONG = [
  { cls: 'do-lick', mood: 'calm', text: '*licks paw*', what: 'licking a paw' },
  { cls: 'do-flop', mood: 'sleep', text: '*flops down*', what: 'flopping down' },
  { cls: 'do-wander', mood: 'calm', text: '*wanders off*', what: 'wandering off' },
  { cls: 'do-yawn', mood: 'happy', text: '*yaaawn*', what: 'yawning' },
  { cls: 'do-sit', mood: 'calm', text: '*just sits*', what: 'just sitting there' },
];

export function trainTrick({ cat, trick, progress = 0, willing, treats = 0 }) {
  return new Promise((resolve) => {
    const n = h(cat.name);
    let reps = progress;
    let focus = 4 + Math.floor(cat.trust / 34);
    let treatsLeft = treats;
    let treatsUsed = 0;
    let phase = 'demo';
    let entered = [];
    let praised = null; // null: not yet, true: praised, 'early': too soon
    let windowOpen = false;
    let actRight = false;
    let wrong = null;
    let finished = false;

    const m = modal(`
      ${head(`Teach ${n}: ${h(trick.name)}`)}
      <div class="train-stage">
        <div class="train-prop">${trick.anim === 'jump' ? `<div class="prop-hoop">${HOOP}</div>` : ''}${trick.anim === 'fetch' ? '<div class="prop-ball"></div>' : ''}</div>
        <div class="train-cat" style="--s:${cat.size}"><div class="tc-inner">${catSVG(cat, 'calm', 't')}</div></div>
        <div class="train-say"></div>
        <div class="train-sign"></div>
      </div>
      <div class="train-hud">
        <div><small>Learned</small><span class="reps"></span></div>
        <div><small>Focus</small><span class="focus"></span></div>
      </div>
      <div class="train-seq"></div>
      <p class="mg-msg"></p>
      <div class="train-pad">${Object.entries(SIGNALS).map(([k, s]) => `<button class="sig" data-sig="${k}" style="--c:${s.color}" disabled>${s.svg}<span>${s.label}</span></button>`).join('')}</div>
      <div class="train-foot">
        ${treats ? `<label class="check"><input type="checkbox" id="t-treat" checked> Reward with treats <span class="muted">(${treats} left)</span></label>` : '<span class="small muted">Tip: treats from the supermarket make cats keener.</span>'}
        <button class="btn primary praise" data-praise disabled>${ICONS.heart}<span>Praise!</span></button>
      </div>`, { cls: 'mg-modal', locked: true });

    const q = (s) => m.querySelector(s);
    const stage = q('.train-stage'), catEl = q('.train-cat'), inner = q('.tc-inner'), sayEl = q('.train-say'), signEl = q('.train-sign');
    const seqEl = q('.train-seq'), msgEl = q('.mg-msg'), praiseBtn = q('[data-praise]');
    const alive = () => m.isConnected && !finished;
    const setMsg = (t) => { msgEl.innerHTML = t; };
    const say = (t) => { sayEl.textContent = t; sayEl.classList.remove('show'); void sayEl.offsetWidth; sayEl.classList.add('show'); };
    const drawCat = (mood) => { inner.innerHTML = catSVG(cat, mood, 't'); };
    const setPad = (on) => m.querySelectorAll('.sig').forEach((b) => { b.disabled = !on; });
    const useTreats = () => !!q('#t-treat')?.checked && treatsLeft > 0;
    const anim = async (cls, ms) => {
      catEl.classList.remove(...[...catEl.classList].filter((c) => c.startsWith('do-')));
      void catEl.offsetWidth;
      catEl.classList.add(cls);
      await wait(ms);
      catEl.classList.remove(cls);
    };
    const hud = () => {
      q('.reps').innerHTML = Array.from({ length: trick.reps }, (_, i) => `<i class="${i < reps ? 'on' : ''}">${ICONS.star}</i>`).join('');
      q('.focus').innerHTML = Array.from({ length: Math.max(focus, 0) }, () => `<i>${ICONS.paw}</i>`).join('') || '<em>none</em>';
    };
    const slots = (shown = [], wrongAt = -1) => {
      seqEl.innerHTML = trick.signals.map((k, i) => {
        const s = shown[i];
        return `<span class="slot ${s ? 'filled' : ''} ${i === wrongAt ? 'bad' : ''}" style="--c:${SIGNALS[s || k].color}">${s ? SIGNALS[s].svg : '?'}</span>`;
      }).join('');
    };
    const showSign = (k) => {
      signEl.innerHTML = SIGNALS[k].svg;
      signEl.style.setProperty('--c', SIGNALS[k].color);
      signEl.classList.remove('show'); void signEl.offsetWidth; signEl.classList.add('show');
    };

    async function demo() {
      if (!alive()) return;
      phase = 'demo';
      entered = [];
      setPad(false);
      praiseBtn.disabled = true;
      setMsg(`Watch the hand signals for <b>${h(trick.name)}</b>…`);
      slots();
      await wait(500);
      for (let i = 0; i < trick.signals.length; i++) {
        if (!alive()) return;
        slots(trick.signals.slice(0, i + 1));
        showSign(trick.signals[i]);
        await wait(750);
      }
      await wait(500);
      if (!alive()) return;
      slots();
      phase = 'input';
      setPad(true);
      setMsg('Your turn: give the same signals, in the same order.');
    }

    async function attempt() {
      phase = 'act';
      setPad(false);
      focus--;
      hud();
      const p = clamp(willing + (useTreats() ? 0.2 : 0) + reps * 0.06, 0.15, 0.92);
      actRight = chance(p);
      wrong = actRight ? null : pick(WRONG.filter((w) => w.cls !== `do-${trick.anim}`));
      praised = null;
      praiseBtn.disabled = false;
      praiseBtn.classList.add('ready');
      setMsg(`Watch ${n} closely and press <b>Praise!</b> the moment ${n} does the trick.`);
      say('…');
      await wait(rand(700, 1400));
      if (!alive()) return;
      windowOpen = true;
      if (actRight) { drawCat('happy'); say(`${trick.name}!`); await anim(`do-${trick.anim}`, 1700); }
      else { drawCat(wrong.mood); say(wrong.text); await anim(wrong.cls, 1700); }
      windowOpen = false;
      if (!alive()) return;
      praiseBtn.disabled = true;
      praiseBtn.classList.remove('ready');
      drawCat('calm');
      if (praised !== true) {
        if (actRight) setMsg(`${praised === 'early' ? 'Too early!' : 'Too slow!'} Praise ${n} right <i>while</i> ${n} does the trick.`);
        else setMsg(`Good: you didn't praise ${n} for ${wrong.what}.`);
      }
      await wait(1400);
      next();
    }

    function next() {
      if (!alive()) return;
      if (reps >= trick.reps) return learned();
      if (focus <= 0) return tired();
      demo();
    }

    async function learned() {
      phase = 'done';
      setPad(false);
      setMsg(`<b>${n} learned ${h(trick.name)}!</b>`);
      drawCat('happy');
      burst(stage, stage.clientWidth / 2, stage.clientHeight * 0.3, HEART, 'heart', 8);
      anim(`do-${trick.anim}`, 1700);
      finishButton();
    }
    function tired() {
      phase = 'done';
      setPad(false);
      drawCat('sleep');
      say('*yawn*');
      setMsg(`${n} has had enough for now. Progress so far: <b>${reps}/${trick.reps}</b>. Try again later!`);
      finishButton();
    }
    function finishButton() {
      q('.train-foot').innerHTML = '<span></span><button class="btn primary" data-finish>Done</button>';
      q('[data-finish]').onclick = () => finish();
    }
    function finish() {
      if (finished) return;
      finished = true;
      closeModal();
      resolve({ reps, learned: reps >= trick.reps, treatsUsed });
    }

    m.addEventListener('click', (e) => {
      if (e.target.closest('[data-quit]')) return finish();
      const b = e.target.closest('[data-sig]');
      if (b && phase === 'input') {
        const k = b.dataset.sig;
        showSign(k);
        if (k === trick.signals[entered.length]) {
          entered.push(k);
          slots(entered);
          if (entered.length === trick.signals.length) attempt();
        } else {
          slots(entered, entered.length);
          setPad(false);
          phase = 'wrong';
          focus--;
          hud();
          say('?');
          setMsg(`That's not the right signal. ${n} looks confused.`);
          wait(1300).then(() => (focus <= 0 ? alive() && tired() : demo()));
        }
        return;
      }
      if (e.target.closest('[data-praise]') && phase === 'act' && praised === null) {
        if (!windowOpen) { praised = 'early'; setMsg('Too early! Wait until the cat does something.'); return; }
        praised = true;
        const r = catEl.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        if (actRight) {
          reps++;
          if (useTreats()) { treatsLeft--; treatsUsed++; }
          burst(stage, r.left - sr.left + r.width / 2, r.top - sr.top + 10, HEART, 'heart', 3);
          setMsg(`Yes! Good ${n}!${treatsUsed ? ' Here is a treat.' : ''}`);
        } else {
          reps = Math.max(0, reps - 1);
          setMsg(`Oops! You praised ${n} for ${wrong.what}. Now ${n} is mixed up.`);
        }
        hud();
      }
    });
    hud();
    demo();
  });
}

// ---------------------------------------------------------------------------
// Play: move the toy and let the cat chase and pounce on it.
// ---------------------------------------------------------------------------
export function playSession({ cat, toys, willing, goal = 5 }) {
  return new Promise((resolve) => {
    const n = h(cat.name);
    const m = modal(`
      ${head(`Playtime with ${n}`)}
      <div class="toy-pick">${toys.map((id, i) => `<button class="toy-chip ${i === toys.length - 1 ? 'on' : ''}" data-toy="${id}">${itemSVG(itemById(id))}<span>${h(itemById(id).name)}</span></button>`).join('')}</div>
      <div class="play-area">
        <svg class="play-string" aria-hidden="true"><line x1="0" y1="0" x2="0" y2="0"/></svg>
        <div class="play-toy"></div>
        <div class="play-cat"><div class="pc-flip"><div class="pc-sit">${catSVG(cat, 'calm', 'p')}</div><div class="pc-walk">${catWalkSVG(cat, 'p')}</div></div><div class="play-say"></div></div>
      </div>
      <div class="play-hud"><span>Catches <b class="catches">0</b>/${goal}</span><span class="interest-wrap">Interest <span class="bar"><i class="interest"></i></span></span></div>
      <p class="mg-msg">Move the toy around (drag it on a phone). Wiggle it near the floor so ${n} can pounce!</p>`, { cls: 'mg-modal', locked: true });

    const q = (s) => m.querySelector(s);
    const area = q('.play-area'), toyEl = q('.play-toy'), line = q('.play-string line'), catEl = q('.play-cat'), flip = q('.pc-flip');
    const sayEl = q('.play-say'), msgEl = q('.mg-msg');
    let toy = toys[toys.length - 1];
    let W = area.clientWidth, H = area.clientHeight;
    let tx = W * 0.75, ty = H * 0.6, ptx = tx, pty = ty;
    let x = W * 0.25, facing = 1, mode = 'sit', modeUntil = 0;
    let interest = 0.15, spd = 0, catches = 0, last = performance.now(), started = last, finished = false, ending = false;
    const p = PERSONALITIES[cat.personality];
    const speed = 150 + p.play * 140;
    const catW = clamp(H * 0.5, 90, 150) * cat.size;
    catEl.style.width = `${catW}px`;

    const drawToy = () => {
      toyEl.className = `play-toy ${toy === 'toy-laser' ? 'laser' : ''}`;
      toyEl.innerHTML = toy === 'toy-laser' ? '' : itemSVG(itemById(toy));
    };
    const say = (t) => { sayEl.textContent = t; sayEl.classList.remove('show'); void sayEl.offsetWidth; sayEl.classList.add('show'); };
    drawToy();

    const move = (e) => {
      const [px, py] = relPos(area, e);
      tx = clamp(px, 10, W - 10);
      ty = clamp(py, 10, H - 14);
    };
    area.addEventListener('pointermove', move);
    area.addEventListener('pointerdown', (e) => { move(e); area.setPointerCapture?.(e.pointerId); });
    q('.toy-pick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-toy]');
      if (!b) return;
      m.querySelectorAll('.toy-chip').forEach((c) => c.classList.toggle('on', c === b));
      toy = b.dataset.toy;
      drawToy();
    });
    m.addEventListener('click', (e) => { if (e.target.closest('[data-quit]')) finish(); });

    function finish() {
      if (finished) return;
      finished = true;
      closeModal();
      resolve({ catches });
    }

    function frame(now) {
      if (finished) return;
      if (!m.isConnected) { finished = true; resolve({ catches }); return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      W = area.clientWidth; H = area.clientHeight;
      // Smoothed toy speed, so uneven pointer events still count as moving.
      const inst = Math.hypot(tx - ptx, ty - pty) / Math.max(dt, 0.001);
      ptx = tx; pty = ty;
      spd += (inst - spd) * (1 - Math.exp(-dt / 0.25));
      const toySpeed = spd;
      const laser = toy === 'toy-laser';
      const low = ty > H * 0.45;
      const gain = (0.15 + willing * 0.8) * (laser ? 1.5 : 1);
      const decay = 0.25 + (1 - willing) * 0.3;
      interest = clamp(interest + (toySpeed > 60 ? gain * (low ? 1 : 0.6) : -decay) * dt, 0, 1);

      const dx = tx - x;
      if (now > modeUntil && (mode === 'pounce' || mode === 'cool')) {
        if (mode === 'pounce') {
          catEl.classList.remove('pounce');
          if (!ending && Math.abs(tx - x) < catW * 0.45 && ty > H * 0.38) {
            catches++;
            q('.catches').textContent = catches;
            burst(area, tx, ty - 20, HEART, 'heart', 2);
            say(pick(['Got it!', 'mrrow!', '!!']));
            mode = 'cool'; modeUntil = now + 800;
            if (catches >= goal) {
              msgEl.innerHTML = `<b>What a game!</b> ${n} is tired and happy.`;
              ending = true;
              setTimeout(finish, 1300);
            }
          } else { say('missed!'); mode = 'cool'; modeUntil = now + 400; }
        } else mode = 'sit';
      }
      if (mode !== 'pounce' && mode !== 'cool') {
        if (interest < 0.3) {
          mode = 'sit';
          if (now - started > 2500) msgEl.textContent = `${cat.name} is watching… keep the toy moving to get ${cat.name} interested.`;
        } else if (Math.abs(dx) > catW * 0.3) {
          mode = 'run';
          facing = Math.sign(dx);
          x += facing * Math.min(Math.abs(dx), speed * (laser ? 1.3 : 1) * dt);
        } else if (low && interest > 0.45) {
          mode = 'pounce'; modeUntil = now + 520;
          catEl.classList.add('pounce');
        } else mode = 'sit';
      }
      x = clamp(x, catW / 2, W - catW / 2);
      catEl.style.transform = `translateX(${x - catW / 2}px)`;
      flip.style.transform = `scaleX(${facing})`;
      catEl.classList.toggle('running', mode === 'run');
      q('.interest').style.width = `${interest * 100}%`;
      toyEl.style.transform = `translate(${tx}px, ${ty}px)`;
      line.setAttribute('x1', tx + 30); line.setAttribute('y1', 0); line.setAttribute('x2', tx); line.setAttribute('y2', ty - 12);
      line.style.display = laser ? 'none' : '';
      if (now - started > 60000 && !ending) { msgEl.textContent = 'Time for a rest.'; ending = true; setTimeout(finish, 900); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}

// ---------------------------------------------------------------------------
// Petting and brushing: stroke the cat slowly. Most cats don't like belly rubs.
// ---------------------------------------------------------------------------
export function strokeSession({ cat, tool, willing }) {
  return new Promise((resolve) => {
    const n = h(cat.name);
    const brush = tool === 'brush';
    const fluffy = ['Persian', 'Maine Coon', 'Ragdoll', 'Norwegian Forest', 'Turkish Angora'].includes(cat.breed);
    const m = modal(`
      ${head(`${brush ? 'Brush' : 'Pet'} ${n}`)}
      <div class="stroke-stage">
        <div class="stroke-cat" style="--s:${cat.size}">${catSVG(cat, 'calm', 's')}</div>
        <div class="stroke-tool ${brush ? 'is-brush' : ''}">${brush ? itemSVG(itemById('brush')) : HAND}</div>
      </div>
      <div class="play-hud"><span>${brush ? 'Shiny coat' : 'Happy cat'}</span><span class="bar wide"><i class="fill"></i></span></div>
      <p class="mg-msg">Press and drag slowly over ${n}'s fur. Most cats love head and chin scratches.</p>`, { cls: 'mg-modal', locked: true });
    const q = (s) => m.querySelector(s);
    const stage = q('.stroke-stage'), catEl = q('.stroke-cat'), toolEl = q('.stroke-tool'), msgEl = q('.mg-msg'), fillEl = q('.fill');
    let fill = 0, swats = 0, down = false, lx = 0, ly = 0, lt = 0, sinceFx = 0, belly = 0, coolUntil = 0, mood = 'calm', finished = false;
    const need = brush ? 1900 : 2300;
    const furColor = COATS[cat.coat].base;
    const setMood = (md) => { if (md !== mood) { mood = md; catEl.innerHTML = catSVG(cat, md, 's'); } };

    function finish(done) {
      if (finished) return;
      finished = true;
      closeModal();
      resolve({ done, fill, swats });
    }
    m.addEventListener('click', (e) => { if (e.target.closest('[data-quit]')) finish(fill >= 1); });

    stage.addEventListener('pointerdown', (e) => {
      down = true;
      [lx, ly] = relPos(stage, e);
      lt = e.timeStamp;
      stage.setPointerCapture?.(e.pointerId);
    });
    const up = () => { down = false; };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerleave', () => { toolEl.classList.remove('show'); up(); });
    stage.addEventListener('pointermove', (e) => {
      const [px, py] = relPos(stage, e);
      toolEl.classList.add('show');
      toolEl.style.transform = `translate(${px}px, ${py}px)`;
      if (!down || finished || e.timeStamp < coolUntil || fill >= 1) { lx = px; ly = py; lt = e.timeStamp; return; }
      const d = Math.hypot(px - lx, py - ly);
      const v = d / Math.max(1, e.timeStamp - lt) * 1000;
      lx = px; ly = py; lt = e.timeStamp;
      const cr = catEl.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const rx = (px - (cr.left - sr.left)) / cr.width, ry = (py - (cr.top - sr.top)) / cr.height;
      if (rx < 0.12 || rx > 0.88 || ry < 0.1 || ry > 0.95) return;
      if (v > 1900) {
        msgEl.textContent = 'Gently! Slow strokes feel nicer.';
        if (['aggressive', 'shy'].includes(cat.personality) && chance(0.02)) swat(px, py, 'Too rough!');
        return;
      }
      const zone = ry < 0.45 ? 1.35 : (ry > 0.62 && rx > 0.32 && rx < 0.68) ? 'belly' : 1;
      if (zone === 'belly') {
        belly += d;
        if (belly > 220) {
          belly = 0;
          if (cat.personality !== 'sweet' && chance((1 - willing) * 0.7 + 0.08)) return swat(px, py, 'Not the belly!');
        }
      }
      fill = clamp(fill + d * (zone === 'belly' ? 0.8 : zone) * (0.5 + willing * 0.6) * (brush && fluffy ? 1.2 : 1) / need, 0, 1);
      fillEl.style.width = `${fill * 100}%`;
      sinceFx += d;
      if (sinceFx > 240) {
        sinceFx = 0;
        if (brush) burst(stage, px, py, `<b style="background:${furColor}"></b>`, 'tuft', fluffy ? 3 : 1);
        else burst(stage, px, py - 10, HEART, 'heart');
      }
      if (fill > 0.25 && mood !== 'purr' && mood !== 'happy') { setMood('purr'); msgEl.textContent = `${cat.name} is purring. Keep going!`; }
      if (fill >= 1) {
        setMood('happy');
        msgEl.innerHTML = brush ? `<b>${n}'s coat is soft and shiny!</b>` : `<b>${n} loved that!</b>`;
        burst(stage, stage.clientWidth / 2, stage.clientHeight * 0.3, HEART, 'heart', 6);
        setTimeout(() => finish(true), 1300);
      }
    });

    function swat(px, py, text) {
      swats++;
      fill = clamp(fill - 0.15, 0, 1);
      fillEl.style.width = `${fill * 100}%`;
      coolUntil = performance.now() + 1100;
      mood = '';
      setMood('hiss');
      catEl.classList.remove('swat'); void catEl.offsetWidth; catEl.classList.add('swat');
      const s = document.createElement('i');
      s.className = 'scratch';
      s.style.left = `${px}px`; s.style.top = `${py}px`;
      stage.appendChild(s);
      setTimeout(() => s.remove(), 900);
      msgEl.innerHTML = `<b>Ouch! ${text}</b> ${n} swatted your hand.`;
      setTimeout(() => { if (!finished) setMood(fill > 0.25 ? 'purr' : 'calm'); }, 1000);
    }
  });
}

// ---------------------------------------------------------------------------
// Medicine: the cat wriggles; give it when its mouth is in the ring.
// ---------------------------------------------------------------------------
const MED_TOOL = { 'cough syrup': 'spoon', 'tummy pills': 'pill', 'ear drops': 'drops', 'eye drops': 'drops' };
export function medicineGame({ cat, meds }) {
  return new Promise((resolve) => {
    const n = h(cat.name);
    const tool = MED_TOOL[meds.name] || 'spoon';
    const m = modal(`
      ${head(`Give ${n} the ${h(meds.name)}`)}
      <div class="med-stage"><div class="med-ring"></div><div class="med-cat" style="--s:${cat.size}">${catSVG(cat, 'calm', 'm')}</div><div class="med-tool">${TOOLS[tool]}</div></div>
      <p class="mg-msg">${n} keeps wriggling. Press <b>Give</b> when ${n}'s face is inside the ring. ${meds.left} dose${meds.left === 1 ? '' : 's'} left in the course.</p>
      <div class="row-end"><button class="btn primary" data-give>Give ${h(meds.name)}</button></div>`, { cls: 'mg-modal', locked: true });
    const q = (s) => m.querySelector(s);
    const catEl = q('.med-cat'), msgEl = q('.mg-msg'), toolEl = q('.med-tool');
    const speed = 2.8 - (cat.trust / 100) * 1.4;
    let off = 0, misses = 0, busy = false, finished = false, success = false;
    const t0 = performance.now();
    function finish(given) {
      if (finished) return;
      finished = true;
      closeModal();
      resolve({ given });
    }
    function frame(now) {
      if (finished || !m.isConnected) return;
      if (!busy) {
        const t = (now - t0) / 1000;
        off = Math.sin(t * speed) * 0.8 + Math.sin(t * speed * 2.3) * 0.25;
        catEl.style.transform = `translateX(${off * 110}px) rotate(${off * 8}deg)`;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    m.addEventListener('click', async (e) => {
      if (e.target.closest('[data-quit]')) return finish(success);
      if (!e.target.closest('[data-give]') || busy) return;
      busy = true;
      toolEl.classList.remove('give'); void toolEl.offsetWidth; toolEl.classList.add('give');
      await wait(450);
      if (finished) return;
      if (Math.abs(off) < 0.22) {
        success = true;
        q('[data-give]').disabled = true;
        catEl.innerHTML = catSVG(cat, 'happy', 'm');
        msgEl.innerHTML = `<b>Gulp!</b> ${n} took the ${h(meds.name)}.`;
        setTimeout(() => finish(true), 1100);
        return;
      }
      misses++;
      catEl.innerHTML = catSVG(cat, 'hiss', 'm');
      if (misses >= 4) {
        msgEl.innerHTML = `${n} ran off. Try again in a little while.`;
        setTimeout(() => finish(false), 1200);
        return;
      }
      msgEl.innerHTML = `Missed! ${n} wriggled away. Wait for the right moment.`;
      setTimeout(() => { if (!finished) { catEl.innerHTML = catSVG(cat, 'calm', 'm'); busy = false; } }, 700);
    });
  });
}

// ---------------------------------------------------------------------------
// Vet: move a tool onto the cat, then do the treatment with taps or scrubbing.
// Positions are fractions of the cat drawing (a sitting cat seen from the front).
// ---------------------------------------------------------------------------
const SPOTS = {
  stetho: [0.5, 0.66], thermo: [0.78, 0.86], otoscope: [0.34, 0.2], light: [0.42, 0.38], comb: [0.62, 0.62], hands: [0.56, 0.9],
  mouth: [0.5, 0.5], ear: [0.34, 0.2], eyes: [0.42, 0.38], paw: [0.56, 0.9], back: [0.68, 0.66],
};

function overlay(catEl) {
  const host = catEl.parentElement;
  let fx = host.querySelector('.exam-fx');
  if (!fx) { fx = document.createElement('div'); fx.className = 'exam-fx'; host.appendChild(fx); }
  fx.style.left = `${catEl.offsetLeft}px`; fx.style.top = `${catEl.offsetTop}px`;
  fx.style.width = `${catEl.offsetWidth}px`; fx.style.height = `${catEl.offsetHeight}px`;
  return fx;
}
function placeAt(el, fx, [fx0, fy0]) {
  el.style.left = `${fx0 * fx.clientWidth}px`;
  el.style.top = `${fy0 * fx.clientHeight}px`;
}

export async function vetTool(catEl, key) {
  const fx = overlay(catEl);
  const el = document.createElement('div');
  el.className = `tool-fly t-${key}`;
  el.innerHTML = TOOLS[key];
  el.style.left = '110%'; el.style.top = '10%';
  fx.appendChild(el);
  await wait(30);
  placeAt(el, fx, SPOTS[key]);
  await wait(500);
  el.classList.add('working');
  await wait(1100);
  el.classList.remove('working');
  el.style.opacity = '0';
  await wait(300);
  el.remove();
}

export function vetTreat(catEl, cat, treat, msgEl) {
  return new Promise((resolve) => {
    const fx = overlay(catEl);
    if (treat.kind === 'rub') return rubTreat(fx, cat, treat, msgEl, resolve);
    let left = treat.taps;
    const target = document.createElement('button');
    target.className = 'tap-target';
    target.setAttribute('aria-label', treat.verb);
    placeAt(target, fx, SPOTS[treat.target]);
    fx.appendChild(target);
    const count = () => { msgEl.innerHTML = `<b>${treat.verb}:</b> tap the glowing spot ${left > 1 ? `${left} more times` : 'once more'}.`; };
    if (left > 1) count(); else msgEl.innerHTML = `<b>${treat.verb}:</b> tap the glowing spot.`;
    let busy = false;
    target.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      const t = document.createElement('div');
      t.className = `tool-fly t-${treat.tool} apply`;
      t.innerHTML = TOOLS[treat.tool];
      placeAt(t, fx, SPOTS[treat.target]);
      fx.appendChild(t);
      if (treat.tool === 'drops') {
        const d = document.createElement('i');
        d.className = 'drop';
        placeAt(d, fx, SPOTS[treat.target]);
        fx.appendChild(d);
        setTimeout(() => d.remove(), 800);
      }
      await wait(650);
      t.remove();
      left--;
      busy = false;
      if (left > 0) count();
      else { target.remove(); resolve(); }
    });
  });
}

function rubTreat(fx, cat, treat, msgEl, resolve) {
  let fill = 0, down = false, lx = 0, ly = 0, since = 0, fleas = 12;
  fx.classList.add('rubbing');
  const meter = document.createElement('div');
  meter.className = 'rub-meter';
  meter.innerHTML = '<i></i>';
  fx.appendChild(meter);
  const sponge = document.createElement('div');
  sponge.className = 'tool-fly t-sponge follow';
  sponge.innerHTML = TOOLS[treat.tool];
  fx.appendChild(sponge);
  msgEl.innerHTML = `<b>${treat.verb}:</b> press and scrub all over the cat.`;
  const pos = (e) => { const r = fx.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const onDown = (e) => { down = true; [lx, ly] = pos(e); fx.setPointerCapture?.(e.pointerId); };
  const onUp = () => { down = false; };
  const onMove = (e) => {
    const [x, y] = pos(e);
    sponge.style.left = `${x}px`; sponge.style.top = `${y}px`;
    if (!down) return;
    const d = Math.hypot(x - lx, y - ly);
    lx = x; ly = y;
    fill = Math.min(1, fill + d / Math.max(600, fx.clientWidth * 9));
    since += d;
    meter.firstElementChild.style.width = `${fill * 100}%`;
    if (since > 70) {
      since = 0;
      burst(fx, x, y, '<b></b>', 'soap', 2);
      if (fleas > 0 && chance(0.35)) { fleas--; burst(fx, x, y, '<b></b>', 'flea'); }
    }
    if (fill >= 1) {
      fx.removeEventListener('pointerdown', onDown);
      fx.removeEventListener('pointermove', onMove);
      fx.classList.remove('rubbing');
      meter.remove(); sponge.remove();
      resolve();
    }
  };
  fx.addEventListener('pointerdown', onDown);
  fx.addEventListener('pointerup', onUp);
  fx.addEventListener('pointercancel', onUp);
  fx.addEventListener('pointermove', onMove);
}
