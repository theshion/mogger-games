// The whole screen on a computer: asked for by a big game, given back on the way home, never forced on somebody.
import test from 'node:test';
import assert from 'node:assert/strict';
const calls = [], on = {}, bag = new Map(), app = { platform: 'tdesktop', isFullscreen: false, isVersionAtLeast: () => true, onEvent: (e, f) => { on[e] = f; }, requestFullscreen() { calls.push('in'); app.isFullscreen = true; on.fullscreenChanged(); }, exitFullscreen() { calls.push('out'); app.isFullscreen = false; on.fullscreenChanged(); } };
Object.assign(globalThis, { addEventListener() {}, matchMedia: () => ({ matches: false }), location: { hash: '#tgWebAppPlatform=tdesktop&tgWebAppVersion=9.1' }, window: { Telegram: { WebApp: app } }, document: { documentElement: {}, addEventListener() {}, querySelector: () => null, createElement: () => ({}) }, localStorage: { getItem: (k) => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v), removeItem: (k) => bag.delete(k) } });
const { desk } = await import('../public/js/keys.js'), wide = await import('../public/js/wide.js');

test('Telegram Desktop is a computer, whatever the screen can do', () => { assert.equal(desk, true); assert.equal(wide.canFill(), true); });
test('a game asks for the whole screen and gives it back', () => {
  wide.enter(); wide.enter(); assert.deepEqual(calls.splice(0), ['in']); wide.leave(); wide.leave(); assert.deepEqual(calls.splice(0), ['out']);
});
test('the button is remembered', () => {
  wide.enter(); wide.swap(); assert.deepEqual(calls.splice(0), ['in', 'out']); wide.enter(); assert.deepEqual(calls.splice(0), []);
  wide.swap(); assert.deepEqual(calls.splice(0), ['in']); wide.leave(); assert.equal(app.isFullscreen, true, 'what somebody chose stays on the way home'); wide.swap(); wide.swap(); calls.length = 0;
});
test('who leaves it in Telegram stays out of it', () => {
  app.exitFullscreen(); wide.enter(); assert.equal(app.isFullscreen, true); app.exitFullscreen(); calls.length = 0; wide.enter(); assert.deepEqual(calls, []);
});
