// The season and the weather follow the real calendar: winter in the game when it is
// winter outside. The northern hemisphere, unless the device's time zone is south of
// the equator. For testing, ?season=winter|spring|summer|autumn and
// ?weather=clear|rain|snow in the address override both.

export const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
const FLIP = { winter: 'summer', spring: 'autumn', summer: 'winter', autumn: 'spring' };
const SOUTH = /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham)|^America\/(Argentina|Santiago|Sao_Paulo|Montevideo|Asuncion|Punta_Arenas)|^Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Maseru|Mbabane)|^Indian\/(Mauritius|Reunion)|^Atlantic\/Stanley/;

const param = (k) => { try { return new URLSearchParams(location.search).get(k); } catch { return null; } };
const southern = () => { try { return SOUTH.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch { return false; } };

export function season(d = new Date()) {
  const forced = param('season');
  if (SEASONS.includes(forced)) return forced;
  const m = d.getMonth();
  const north = m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
  return southern() ? FLIP[north] : north;
}

// The weather stays the same all day and changes from day to day.
export function weather(d = new Date()) {
  const forced = param('weather');
  if (['clear', 'rain', 'snow'].includes(forced)) return forced;
  const s = season(d);
  const seed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
  const r = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
  const odds = { winter: 0.5, spring: 0.25, summer: 0.12, autumn: 0.35 }[s];
  return r < odds ? (s === 'winter' ? 'snow' : 'rain') : 'clear';
}

// Body classes for the CSS: data-season and data-weather.
export function applySeason() {
  document.body.dataset.season = season();
  document.body.dataset.weather = weather();
}

// Falling snow or rain, and leaves in autumn or petals in spring, over an outdoor scene.
export function weatherHTML(n = 1) {
  const s = season(), w = weather();
  const r = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
  const drops = (cls, count, dur) => Array.from({ length: Math.round(count * n) }, () => `<i class="${cls}" style="left:${r(-5, 102)}%;animation-duration:${r(dur * 0.7, dur * 1.3)}s;animation-delay:${r(-dur * 1.3, 0)}s;--sway:${r(-40, 40)}px;--size:${r(0.6, 1.3)}"></i>`).join('');
  let html = '';
  if (w === 'snow') html += drops('wx-flake', 46, 9);
  if (w === 'rain') html += drops('wx-drop', 60, 0.9);
  if (s === 'autumn') html += drops(`wx-leaf`, 10, 9);
  if (s === 'spring' && w !== 'rain') html += drops('wx-petal', 8, 10);
  return html ? `<div class="wx" aria-hidden="true">${html}</div>` : '';
}
