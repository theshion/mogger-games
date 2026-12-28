// The whole screen for people on a computer. Telegram opens every app there in a window with the shape of a phone,
// so a big game asks for more when it begins and gives it back at the end. Who leaves the whole screen by hand stays out of it.
import { tg } from './ui.js';
import { desk } from './keys.js';

const inside = () => { const t = tg(); return t?.requestFullscreen && t.isVersionAtLeast?.('8.0') && t.platform !== 'unknown' ? t : null; };
const plain = () => !new URLSearchParams(location.hash.slice(1)).get('tgWebAppPlatform') && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false; // an ordinary browser
const note = (v) => { try { if (v === undefined) return localStorage.getItem('mg-small') === '1'; v ? localStorage.setItem('mg-small', '1') : localStorage.removeItem('mg-small'); } catch { /* storage is blocked */ } return false; };
let ours = false, stay = false, tied = false; const heard = new Set();
const say = () => { if (ours && !filled()) { ours = false; stay = true; } heard.forEach((f) => f()); }, failed = () => { ours = false; say(); };
function tie() { if (tied) return; const t = inside(); if (!t && !plain()) return; tied = true; if (t) { t.onEvent?.('fullscreenChanged', say); t.onEvent?.('fullscreenFailed', failed); } else document.addEventListener('fullscreenchange', say); }
function set(on) {
  tie(); const t = inside(); if (on === filled()) return;
  try { if (t) on ? t.requestFullscreen() : t.exitFullscreen(); else (on ? document.documentElement.requestFullscreen() : document.exitFullscreen())?.catch?.(() => 0); } catch { /* old Telegram */ }
}
export const filled = () => !!(inside() ? inside().isFullscreen : document.fullscreenElement);
export const canFill = () => desk && !!(inside() || plain());
export const onFill = (f, signal) => { tie(); heard.add(f); signal?.addEventListener('abort', () => heard.delete(f)); };
export const swap = () => { const on = !filled(); note(!on); ours = stay = false; set(on); }; // the button: it is remembered
export const enter = () => { if (desk && inside() && !filled() && !stay && !note()) { ours = true; set(true); } };
export const leave = () => { if (ours) { ours = false; set(false); } };
