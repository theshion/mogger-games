// Keyboard on a computer: Caps Lock, other alphabets and half-empty key events.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia = () => ({ matches: true });
const { codeOf, MOVES } = await import('../public/js/keys.js');

test('a key counts by its place, not by its letter', () => {
  for (const key of ['a', 'A', 'ि', 'ф', 'q']) assert.equal(MOVES[codeOf({ code: 'KeyA', key })], 'l');
  assert.equal(codeOf({ code: '', key: 'W' }), 'KeyW'); assert.equal(codeOf({ code: 'Unidentified', key: 'ArrowUp' }), 'ArrowUp');
  assert.equal(codeOf({ code: '', key: ' ' }), 'Space'); assert.equal(codeOf({ key: '3' }), 'Digit3'); assert.equal(codeOf({}), '');
});
