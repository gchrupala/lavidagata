// Shared UI helpers: element lookup, modals, toasts, timers tied to the current scene.
export const $ = (sel, root = document) => root.querySelector(sel);
export const sceneEl = $('#scene');
export const modalRoot = $('#modal-root');

// Timers registered here are cleared when the scene changes.
let cleanup = [];
export function every(ms, fn) {
  const t = setInterval(fn, ms);
  cleanup.push(() => clearInterval(t));
}
export function later(ms, fn) {
  const t = setTimeout(fn, ms);
  cleanup.push(() => clearTimeout(t));
  return t;
}
export function onCleanup(fn) { cleanup.push(fn); }
export function runCleanup() {
  cleanup.forEach((f) => f());
  cleanup = [];
}

export function modal(html, { cls = '', locked = false, onClose = null } = {}) {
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
export function closeModal() {
  modalRoot.innerHTML = '';
}

export function toast(text, kind = '') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.innerHTML = text;
  const box = $('#toasts');
  while (box.children.length >= 3) box.firstElementChild.remove();
  box.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3700);
}

export function systemNotify(text) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  navigator.serviceWorker?.getRegistration().then((reg) => {
    if (reg) reg.showNotification('Kocie dni', { body: text, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' });
  }).catch(() => {});
}

// Little floating things (hearts, bubbles, fur) that rise from a point and vanish.
export function burst(parent, x, y, html, cls = 'heart', n = 1) {
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    el.className = `fx ${cls}`;
    el.innerHTML = html;
    el.style.left = `${x + (Math.random() - 0.5) * 30 * Math.min(n, 3)}px`;
    el.style.top = `${y + (Math.random() - 0.5) * 16}px`;
    el.style.setProperty('--dx', `${(Math.random() - 0.5) * 60}px`);
    el.style.animationDelay = `${i * 70}ms`;
    parent.appendChild(el);
    setTimeout(() => el.remove(), 1400 + i * 70);
  }
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Confetti falling over the whole screen, for birthdays and finished rooms.
export function confetti(n = 120) {
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  const cols = ['#e8577a', '#f2a541', '#f6d55c', '#5aae7a', '#4f8fd6', '#9a6ad0', '#2fb3a5', '#ffffff'];
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const count = calm ? Math.round(n / 3) : n;
  let html = '';
  for (let i = 0; i < count; i++) {
    const r = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
    html += `<i class="cf s${i % 4}" style="left:${r(0, 100)}%;background:${cols[i % cols.length]};--d:${r(2.4, 4.4)}s;--dl:${r(0, 1.4)}s;--sx:${r(-90, 90)}px;--r:${r(-540, 540)}deg;--w:${r(6, 11)}px"></i>`;
  }
  layer.innerHTML = html;
  (document.getElementById('app') || document.body).appendChild(layer);
  setTimeout(() => layer.remove(), 6200);
}
