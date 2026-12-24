// Kocie dni: drawings for the lake (animals, boats, fishing gear, shore finds).
const sv = (vb, body, cls = '') => `<svg viewBox="${vb}" class="${cls}" aria-hidden="true">${body}</svg>`;
const OL = 'stroke="rgba(50,40,30,.45)" stroke-width="1.2"';

export const HERON = sv('0 0 100 120', `
  <path d="M44 116 L47 78 M56 116 L54 78" stroke="#c99a4a" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M40 116 h10 M51 116 h10" stroke="#c99a4a" stroke-width="2" stroke-linecap="round"/>
  <path d="M22 62 C24 44 52 40 68 50 C76 56 74 72 60 77 C46 82 28 78 22 62 Z" fill="#b9c3cd" ${OL}/>
  <path d="M30 60 C40 52 56 52 64 58" stroke="#8b97a3" stroke-width="2" fill="none"/>
  <path d="M26 64 C16 72 8 76 2 78 C12 70 18 63 22 56 Z" fill="#7f8b97"/>
  <g class="hr-neck"><path d="M64 54 C72 40 62 30 66 18 C68 12 74 10 78 14" stroke="#dfe5ea" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M64 54 C72 40 62 30 66 18" stroke="#c4ccd4" stroke-width="1.2" fill="none" stroke-dasharray="2 4"/>
    <circle cx="77" cy="14" r="6.5" fill="#eef2f5" ${OL}/>
    <path d="M82 12 L99 16 L82 17.5 Z" fill="#e2a33a" stroke="#b07a20" stroke-width=".8"/>
    <circle cx="78.5" cy="12.5" r="1.5" fill="#111"/>
    <path d="M74 9 C67 5 60 7 55 11" stroke="#2f3640" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`);

export const DUCKLING = sv('0 0 40 30', `
  <path d="M5 18 c0 -7 14 -9 20 -3 c3 -5 12 -3 12 3 c0 7 -10 10 -19 10 c-7 0 -13 -3 -13 -10 Z" fill="#ffd95a" stroke="#d9a62e" stroke-width="1"/>
  <circle cx="29" cy="10" r="6.5" fill="#ffe27a" stroke="#d9a62e" stroke-width="1"/>
  <path d="M35 10 l5 1.2 l-5 2 Z" fill="#f2924a"/><circle cx="30.5" cy="8.5" r="1.2" fill="#111"/>`);

export const DRAGONFLY = sv('0 0 60 30', `
  <g class="df-wings" fill="rgba(200,235,255,.75)" stroke="#6fa8c8" stroke-width=".7">
    <ellipse cx="22" cy="9" rx="12" ry="4" transform="rotate(-18 22 9)"/><ellipse cx="22" cy="21" rx="12" ry="4" transform="rotate(18 22 21)"/>
    <ellipse cx="34" cy="9" rx="11" ry="3.6" transform="rotate(16 34 9)"/><ellipse cx="34" cy="21" rx="11" ry="3.6" transform="rotate(-16 34 21)"/></g>
  <path d="M28 15 H58" stroke="#2a7fb8" stroke-width="3" stroke-linecap="round"/>
  <circle cx="26" cy="15" r="4" fill="#1f6a9c"/><circle cx="24.5" cy="13.5" r="1.3" fill="#9fe0ff"/>`);

export const BUTTERFLY = (c1 = '#f6a5c0', c2 = '#f8d36a') => sv('0 0 34 28', `
  <g class="bf-wing l"><path d="M16 14 C8 0 0 4 3 12 C0 18 6 26 16 16 Z" fill="${c1}" stroke="rgba(80,40,60,.4)" stroke-width=".8"/><circle cx="8" cy="10" r="2" fill="${c2}"/></g>
  <g class="bf-wing r"><path d="M18 14 C26 0 34 4 31 12 C34 18 28 26 18 16 Z" fill="${c1}" stroke="rgba(80,40,60,.4)" stroke-width=".8"/><circle cx="26" cy="10" r="2" fill="${c2}"/></g>
  <path d="M17 8 V22" stroke="#4a3a3a" stroke-width="2" stroke-linecap="round"/><path d="M17 8 l-3 -5 M17 8 l3 -5" stroke="#4a3a3a" stroke-width=".8"/>`);

export const SWAN = sv('0 0 100 76', `
  <path d="M10 52 C12 36 40 34 58 42 C70 46 78 40 82 48 C84 62 66 72 42 72 C24 72 10 66 10 52 Z" fill="#fbfbf8" ${OL}/>
  <path d="M20 50 C30 42 46 42 56 48" stroke="#dcdcd4" stroke-width="2" fill="none"/>
  <path d="M10 52 C4 46 4 40 8 36 C10 44 14 48 18 50 Z" fill="#ececE4"/>
  <path d="M70 46 C64 30 76 18 70 8 C66 2 58 4 58 10" stroke="#fbfbf8" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M70 46 C64 30 76 18 70 8" stroke="rgba(50,40,30,.25)" stroke-width="1" fill="none"/>
  <path d="M58 10 L48 14 L57 15 Z" fill="#f08a3a" stroke="#b85a20" stroke-width=".7"/><path d="M57 9 l-3 3" stroke="#222" stroke-width="2.4"/>
  <circle cx="61" cy="8.5" r="1.4" fill="#111"/>`);

export const KINGFISHER = sv('0 0 50 30', `
  <path d="M8 16 C10 8 26 6 34 12 C40 16 38 24 30 25 C20 27 10 24 8 16 Z" fill="#f08a3a" ${OL}/>
  <path d="M8 16 C10 8 26 6 34 12 C28 12 18 14 8 16 Z" fill="#2a9fd8"/>
  <path d="M14 13 C20 4 30 6 32 10" fill="#1f86c0"/><path d="M8 16 L0 20 L8 19 Z" fill="#1f86c0"/>
  <circle cx="34" cy="11" r="6" fill="#2a9fd8" ${OL}/><path d="M39 10 L50 12 L39 13.5 Z" fill="#2a2a2a"/>
  <circle cx="35.5" cy="10" r="1.3" fill="#111"/><path d="M31 13 h5" stroke="#fff" stroke-width="1.6"/>`);

export const TURTLE = sv('0 0 80 44', `
  <path d="M6 40 C6 34 74 34 76 40 C76 44 6 44 6 40 Z" fill="#8a6a44" stroke="#5e4428" stroke-width="1"/>
  <path d="M10 39 h60" stroke="#6e5232" stroke-width="1" opacity=".6"/>
  <g class="tt-body"><ellipse cx="60" cy="30" rx="7" ry="5" fill="#8cbf6a" ${OL}/><circle cx="62" cy="28.5" r="1.2" fill="#111"/>
    <path d="M24 34 l-4 4 M48 34 l4 4" stroke="#7aae5a" stroke-width="4" stroke-linecap="round"/>
    <path d="M18 34 C18 18 54 16 54 34 Z" fill="#5f8f45" ${OL}/>
    <path d="M26 33 l4 -10 h12 l4 10 M30 23 l-3 -3 M42 23 l3 -3" stroke="#3f6a2e" stroke-width="1.4" fill="none"/></g>`);

export const BOAT = sv('0 0 170 64', `
  <path d="M4 22 H166 C160 46 140 58 110 60 H56 C28 58 10 46 4 22 Z" fill="#b5703c" stroke="#7a4522" stroke-width="1.6"/>
  <path d="M8 30 H162 M14 40 H156 M26 50 H144" stroke="#8f5428" stroke-width="1.4" opacity=".7"/>
  <path d="M4 22 H166 V27 H5 Z" fill="#e8d2a8" stroke="#7a4522" stroke-width="1.2"/>
  <path d="M120 16 L156 6" stroke="#8f6436" stroke-width="3.5" stroke-linecap="round"/><path d="M150 8 l14 -4 l2 6 l-14 4 Z" fill="#a87a48"/>`);

export const LOG = sv('0 0 200 44', `
  <path d="M14 8 H180 C192 8 196 36 180 36 H14 C2 36 2 8 14 8 Z" fill="#8a5f38" stroke="#5e3c20" stroke-width="1.6"/>
  <ellipse cx="180" cy="22" rx="9" ry="14" fill="#c99a64" stroke="#5e3c20" stroke-width="1.4"/>
  <ellipse cx="180" cy="22" rx="4.5" ry="7" fill="none" stroke="#8a5f38" stroke-width="1"/>
  <path d="M30 14 C60 18 90 12 130 16 M40 28 C80 30 120 26 160 30" stroke="#6b4426" stroke-width="1.4" fill="none"/>
  <path d="M60 8 C58 2 64 0 66 4" stroke="#5f8f45" stroke-width="3" fill="none" stroke-linecap="round"/>`);

export const WILLOW = sv('0 0 220 260', `
  <path d="M100 260 C104 210 96 170 104 130 C108 108 124 92 140 84" stroke="#6b4a2a" stroke-width="18" fill="none" stroke-linecap="round"/>
  <path d="M104 150 C80 130 60 126 40 128" stroke="#6b4a2a" stroke-width="10" fill="none" stroke-linecap="round"/>
  <ellipse cx="110" cy="80" rx="96" ry="62" fill="#7fb860"/>
  <ellipse cx="80" cy="66" rx="50" ry="36" fill="#8fc86e"/><ellipse cx="146" cy="70" rx="46" ry="34" fill="#89c268"/>
  ${Array.from({ length: 16 }, (_, i) => { const x = 22 + i * 12; const len = 70 + ((i * 37) % 60); return `<path class="wl-strand" d="M${x} 90 C${x - 4} ${90 + len / 2} ${x + 4} ${90 + len * 0.8} ${x} ${90 + len}" stroke="#6aa64f" stroke-width="5" fill="none" stroke-linecap="round"/>`; }).join('')}`);

// A friendly dog running and barking: legs mid-gallop, floppy ear, wagging tail.
export const DOG = sv('0 0 100 64', `
  <g class="dg-legs" stroke-linecap="round" fill="none">
    <path d="M65 40 Q66 50 70 57.4 M37 40 Q35.4 50 33.6 57.6" stroke="rgba(60,35,15,.45)" stroke-width="7.4"/><path d="M65 40 Q66 50 70 57.4 M37 40 Q35.4 50 33.6 57.6" stroke="#9e6430" stroke-width="6"/>
    <path d="M71 39 Q77 49 84.4 55.4 M31 38 Q23.4 46 15.4 51.6" stroke="rgba(60,35,15,.45)" stroke-width="7.6"/><path d="M71 39 Q77 49 84.4 55.4 M31 38 Q23.4 46 15.4 51.6" stroke="#c4843f" stroke-width="6.2"/>
  </g>
  <g fill="#7a4a22"><ellipse cx="71.6" cy="58.4" rx="3.6" ry="2.1"/><ellipse cx="32.4" cy="58.6" rx="3.4" ry="2.1"/></g>
  <g fill="#b06f34" stroke="rgba(60,35,15,.45)" stroke-width=".9"><ellipse cx="86.2" cy="56.4" rx="3.8" ry="2.2" transform="rotate(30 86.2 56.4)"/><ellipse cx="13.8" cy="52.4" rx="3.8" ry="2.2" transform="rotate(-30 13.8 52.4)"/></g>
  <path d="M25.6 27.4 C17.6 23.6 12.6 15.6 13.4 7.2 C14 5.8 15.8 5.8 16.4 7.4 C17 14.4 21 20.6 28 23.6 Z" fill="#c98a4a" ${OL}/>
  <path d="M21.4 31 C20.6 22.6 30.4 18.4 45.4 19.2 C56.4 19.8 64.4 17.6 73.4 19.6 C81.6 21.6 84.4 29.6 82.4 36.4 C80.4 42.6 74 46.4 65.6 46.4 C57.6 46.8 50.4 44.8 42.4 46 C31.4 47.4 22.2 41.4 21.4 31 Z" fill="#c98a4a" ${OL}/>
  <path d="M41 44.4 C50 43 58 45.4 66 44.6 C72 44 77.4 40.6 80 35.6 C79.4 42 72.6 46.6 65.6 46.6 C57.6 47 50 44.8 41 44.4 Z" fill="#ecc89e"/>
  <path d="M73.6 25.6 C80.2 27.6 82.2 34.2 79.2 40 C76.2 43.6 70.6 43.2 68.8 39.4 C70.8 35.4 72.2 30.2 73.6 25.6 Z" fill="#ecc89e"/>
  <path d="M29 26 C34 23.4 40 22.6 46 23" stroke="rgba(120,70,30,.35)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <path d="M74.4 27.4 C77.4 31.2 81.4 32.4 84.8 31.4" stroke="#e0453a" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="80.4" cy="34" r="2" fill="#f2c14e" stroke="#b8862a" stroke-width=".7"/>
  <path d="M74.4 15.4 C76 6.4 88.4 3.6 93.4 10 C95.6 12.8 96 16.4 95.4 18.8 L98.8 20.4 C101.4 21.6 101.2 26 98 27 L90.4 28 C86.4 30.6 80.2 30.6 77 27.4 C73.6 24.2 73.2 19.2 74.4 15.4 Z" fill="#c98a4a" ${OL}/>
  <path d="M89.6 21.4 C92.6 20.6 96 20.6 98.6 21.2 C100.6 22.2 100.6 25.6 98 26.6 L90.4 27.6 C88.4 26.4 88 23 89.6 21.4 Z" fill="#ecc89e"/>
  <ellipse cx="98.4" cy="21.4" rx="2.4" ry="1.8" fill="#2a1d17"/><circle cx="97.8" cy="20.8" r=".6" fill="#fff" opacity=".6"/>
  <path d="M90.6 27.4 C92.6 31.6 96.8 32 98.6 27.4 Z" fill="#7a2a2a"/><path d="M92.4 29 C92.6 32.6 96 33.2 96.6 29.6 Z" fill="#f28b9a"/>
  <circle cx="86.6" cy="13.6" r="1.9" fill="#1d140f"/><circle cx="87.2" cy="13" r=".6" fill="#fff"/>
  <path d="M84 10 C85.6 9 88 9 89.4 10" stroke="#7a4a22" stroke-width="1" fill="none" stroke-linecap="round"/>
  <path d="M80.4 7.6 C74.2 6.8 70.8 12 71.8 19.6 C72.4 23.6 75.2 24.8 77.2 22.4 C79.4 18.4 80.6 13 80.4 7.6 Z" fill="#8a5428" ${OL}/>`);

export const BOBBER = sv('0 0 20 32', `
  <path d="M10 1 V8" stroke="#333" stroke-width="1.4"/>
  <path d="M10 8 C2 8 2 22 10 22 C18 22 18 8 10 8 Z" fill="#e0453a" stroke="#8a2420" stroke-width="1"/>
  <path d="M3.4 16 H16.6 C16 20 14 22 10 22 C6 22 4 20 3.4 16 Z" fill="#fff"/>`);

export const STONE = sv('0 0 20 14', '<ellipse cx="10" cy="7" rx="9" ry="6" fill="#9a9a96" stroke="#6a6a66" stroke-width="1"/><ellipse cx="8" cy="5" rx="4" ry="2" fill="#bdbdb8"/>');

export const RAINBOW = sv('0 0 400 200', ['#e0453a', '#f2a541', '#f6d35a', '#6fbf5a', '#4f9fdf', '#7a6ad0']
  .map((c, i) => `<path d="M${20 + i * 12} 200 A${180 - i * 12} ${180 - i * 12} 0 0 1 ${380 - i * 12} 200" stroke="${c}" stroke-width="12" fill="none" opacity=".55"/>`).join(''));

export const ROD = sv('0 0 80 150', `
  <path d="M64 66 L128 4" stroke="#6b4a2a" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="70" cy="60" r="3.4" fill="#444" stroke="#222" stroke-width=".8"/>
  <circle class="rod-tip" cx="128" cy="4" r="1" fill="none"/>`, 'lk-rod-svg');

// Fish you can catch: body colour, stripes, size of the drawing.
export const fishSVG = (body, belly, stripes = false, long = false) => sv(long ? '0 0 90 30' : '0 0 64 34', long ? `
  <path d="M4 15 C14 5 56 4 70 15 C56 26 14 25 4 15 Z" fill="${body}" ${OL}/>
  <path d="M10 18 C30 22 50 22 66 17" stroke="${belly}" stroke-width="4" fill="none" opacity=".8"/>
  <path d="M70 15 L88 4 V26 Z" fill="${body}" ${OL}/><path d="M40 6 l6 -5 l4 6" fill="${body}"/>
  <circle cx="13" cy="13" r="2" fill="#111"/>` : `
  <path d="M4 17 C14 3 38 3 48 17 C38 31 14 31 4 17 Z" fill="${body}" ${OL}/>
  <path d="M8 21 C18 27 34 27 44 20" stroke="${belly}" stroke-width="5" fill="none" opacity=".8"/>
  ${stripes ? '<path d="M18 7 v20 M26 5 v24 M34 7 v20" stroke="rgba(40,50,30,.45)" stroke-width="3"/>' : ''}
  <path d="M48 17 L62 6 V28 Z" fill="${body}" ${OL}/><path d="M22 6 l6 -5 l6 6" fill="${body}" ${OL}/>
  <circle cx="13" cy="14" r="2.2" fill="#111"/>`);

export const BOOT = sv('0 0 50 50', `
  <path d="M14 4 H32 V30 L46 34 C50 36 50 46 44 46 H10 C8 46 8 40 10 36 Z" fill="#6b4a32" stroke="#3e2a1a" stroke-width="1.4"/>
  <path d="M10 42 H46" stroke="#3e2a1a" stroke-width="3"/><path d="M16 12 h14 M16 18 h14" stroke="#8a6448" stroke-width="1.5"/>
  <path d="M30 2 C36 -2 40 6 34 8" stroke="#5f8f45" stroke-width="2.4" fill="none"/>`);

export const WEED = sv('0 0 50 50', `
  ${[8, 16, 24, 32, 40].map((x, i) => `<path d="M${x} 48 C${x - 6} 34 ${x + 6} 22 ${x - 2 + i} ${6 + i * 3}" stroke="${i % 2 ? '#4d8a4a' : '#6aa64f'}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}
  <ellipse cx="25" cy="46" rx="20" ry="4" fill="#3d6a3a" opacity=".5"/>`);

// Things you can find on the shore.
const T = (body) => sv('0 0 40 40', body);
export const TREASURE_ART = {
  shell: T('<path d="M20 34 C6 34 4 18 14 12 C22 7 32 12 30 20 C29 26 22 27 20 22 C18 18 23 16 24 19" stroke="#c9905a" stroke-width="3" fill="#f6d8b8" stroke-linecap="round"/>'),
  pebble: T('<ellipse cx="20" cy="22" rx="15" ry="10" fill="#a8b0b8" stroke="#6e767e" stroke-width="1.4"/><ellipse cx="15" cy="18" rx="6" ry="3" fill="#cfd5da"/>'),
  heart: T('<path d="M20 34 C6 24 4 16 8 11 C12 6 18 8 20 13 C22 8 28 6 32 11 C36 16 34 24 20 34 Z" fill="#9aa2aa" stroke="#646c74" stroke-width="1.4"/><path d="M12 14 C14 11 17 12 18 14" stroke="#c8ced4" stroke-width="2" fill="none"/>'),
  feather: T('<path d="M8 34 C14 20 22 8 34 4 C32 16 24 28 8 34 Z" fill="#7d8f6a" stroke="#4e5e3e" stroke-width="1.2"/><path d="M8 34 L30 8" stroke="#e8e4d8" stroke-width="1.4"/><path d="M22 14 l-4 6 M26 12 l-2 6" stroke="#3a7a8a" stroke-width="2"/>'),
  cone: T(`<ellipse cx="20" cy="22" rx="10" ry="14" fill="#8a5a30" stroke="#5a381a" stroke-width="1.2"/>${[12, 18, 24, 30].map((y) => `<path d="M11 ${y} q9 5 18 0" stroke="#c99a64" stroke-width="2" fill="none"/>`).join('')}<path d="M20 8 V3" stroke="#5a381a" stroke-width="2"/>`),
  glass: T('<path d="M10 22 L16 10 L30 12 L33 26 L20 32 Z" fill="rgba(110,200,150,.75)" stroke="#3f8f6a" stroke-width="1.2"/><path d="M15 15 L20 13" stroke="#e8fff2" stroke-width="2" stroke-linecap="round"/>'),
  coin: T('<circle cx="20" cy="20" r="14" fill="#e8c04a" stroke="#a8801a" stroke-width="1.6"/><circle cx="20" cy="20" r="10" fill="none" stroke="#c9a030" stroke-width="1.2"/><path d="M16 16 h8 l-6 9 h6" stroke="#a8801a" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  toyboat: T('<path d="M4 24 H36 L30 32 H10 Z" fill="#e0453a" stroke="#8a2420" stroke-width="1.2"/><path d="M20 24 V4" stroke="#6b4a2a" stroke-width="2"/><path d="M21 6 L33 20 H21 Z" fill="#fff" stroke="#aaa" stroke-width="1"/>'),
  mouse: T('<path d="M6 26 C6 16 26 14 32 22 C34 26 30 30 20 30 C12 30 6 30 6 26 Z" fill="#b8b0c8" stroke="#7a7290" stroke-width="1.2"/><circle cx="26" cy="17" r="4" fill="#d8d0e8" stroke="#7a7290" stroke-width="1"/><circle cx="31" cy="24" r="1.4" fill="#111"/><path d="M6 26 C0 26 0 34 6 34" stroke="#e08aa8" stroke-width="2" fill="none"/>'),
  bottle: T('<path d="M16 4 H24 V10 C30 12 32 16 32 22 V34 C32 36 30 37 28 37 H12 C10 37 8 36 8 34 V22 C8 16 10 12 16 10 Z" fill="rgba(140,200,220,.6)" stroke="#4f8fa8" stroke-width="1.4"/><rect x="15" y="2" width="10" height="5" rx="1.5" fill="#a87a48"/><path d="M13 20 h14 v10 h-14 Z" fill="#f4ead2" stroke="#c9b48a" stroke-width="1"/><path d="M15 23 h10 M15 26 h8" stroke="#a89670" stroke-width="1"/>'),
  key: T('<circle cx="12" cy="20" r="7" fill="none" stroke="#a8643a" stroke-width="3.4"/><path d="M19 20 H36 M30 20 v6 M35 20 v5" stroke="#a8643a" stroke-width="3.4" stroke-linecap="round"/>'),
  snail: T('<path d="M4 32 H34 C36 32 36 28 32 28 H26" stroke="#c9a88a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="18" cy="21" r="10" fill="#e8c89a" stroke="#a8784a" stroke-width="1.4"/><path d="M18 21 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 -3 -4" stroke="#a8784a" stroke-width="1.4" fill="none"/>'),
};

export const SPARKLE = sv('0 0 40 40', '<path d="M20 2 L23 16 L38 20 L23 24 L20 38 L17 24 L2 20 L17 16 Z" fill="#fff6c4" stroke="#f2c94c" stroke-width="1.2"/><circle cx="20" cy="20" r="3" fill="#fff"/>');

export const BREAD = sv('0 0 12 10', '<ellipse cx="6" cy="5" rx="5" ry="4" fill="#e8c088" stroke="#b88a4a" stroke-width="1"/>');

// The little island in the middle of the lake, with a help flag.
export const ISLAND = sv('0 0 260 120', `
  <ellipse cx="130" cy="100" rx="128" ry="16" fill="rgba(255,255,255,.35)"/>
  <path d="M14 100 C30 70 90 58 130 58 C176 58 232 70 246 100 Z" fill="#e3cf9a" stroke="#b89c62" stroke-width="1.5"/>
  <path d="M40 84 C60 66 100 60 130 60 C164 60 204 66 222 84 C190 78 70 78 40 84 Z" fill="#7cb868"/>
  <ellipse cx="62" cy="92" rx="16" ry="9" fill="#9a9a96" stroke="#6a6a66" stroke-width="1"/><ellipse cx="200" cy="95" rx="12" ry="7" fill="#a8a8a4" stroke="#6a6a66" stroke-width="1"/>
  <path d="M168 70 C170 50 166 34 172 18" stroke="#6b4a2a" stroke-width="7" fill="none" stroke-linecap="round"/>
  <ellipse cx="172" cy="22" rx="30" ry="18" fill="#6fb05a"/><ellipse cx="158" cy="30" rx="18" ry="12" fill="#7fc068"/><ellipse cx="188" cy="30" rx="18" ry="12" fill="#62a24e"/>
  <path d="M84 72 V20" stroke="#8a6a44" stroke-width="3" stroke-linecap="round"/>
  <path class="isl-flag" d="M85 22 C98 18 106 28 120 24 V44 C106 48 98 38 85 42 Z" fill="#fff" stroke="#c9c2b6" stroke-width="1"/>
  <path d="M96 78 c4 -8 8 -8 12 0 M224 86 c3 -6 6 -6 9 0 M30 92 c3 -6 6 -6 9 0" stroke="#4d8a4a" stroke-width="2" fill="none"/>`);

// A hand-drawn map that comes with an SOS letter.
export const SOS_MAP = sv('0 0 220 120', `
  <path d="M20 60 C20 24 70 10 120 14 C176 18 206 40 204 66 C202 96 160 110 110 108 C56 106 20 92 20 60 Z" fill="#cfe6f2" stroke="#6f8fa8" stroke-width="1.6" stroke-dasharray="1 0"/>
  <ellipse cx="128" cy="56" rx="18" ry="9" fill="#e3cf9a" stroke="#8a6a44" stroke-width="1.2"/>
  <path d="M121 49 l14 14 M135 49 l-14 14" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>
  <path d="M40 96 C60 88 90 80 112 64" stroke="#8a6a44" stroke-width="1.6" fill="none" stroke-dasharray="4 4"/>
  <path d="M30 100 l6 -6 l6 6 Z" fill="#8a6a44"/>
  <g transform="translate(190 22)"><circle r="10" fill="none" stroke="#8a6a44" stroke-width="1"/><path d="M0 -9 L3 0 L0 9 L-3 0 Z" fill="#8a6a44"/><text y="-12" font-size="8" text-anchor="middle" fill="#8a6a44" font-family="serif">N</text></g>`);

export const OAR = sv('0 0 120 40', '<path d="M6 6 L96 30" stroke="#8f6436" stroke-width="4" stroke-linecap="round"/><path d="M90 26 l26 8 l-3 6 l-26 -6 Z" fill="#a87a48" stroke="#6b4a2a" stroke-width="1"/>');
