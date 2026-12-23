// The 108 cards of an Uno deck. A card is a number: its index in CARDS.
// c = colour (r y g b, or w for wild), v = 0-9, s skip, r reverse, d draw two,
// w wild, f wild draw four.
export const COLORS = ['r', 'y', 'g', 'b'];
export const COLOR_NAMES = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' };
export const CARDS = [];
for (const c of COLORS) {
  CARDS.push({ c, v: '0' });
  for (const v of '123456789srd') CARDS.push({ c, v }, { c, v });
}
for (let i = 0; i < 4; i++) CARDS.push({ c: 'w', v: 'w' });
for (let i = 0; i < 4; i++) CARDS.push({ c: 'w', v: 'f' });

export const points = (id) => {
  const { v } = CARDS[id];
  return v >= '0' && v <= '9' ? +v : v === 'w' || v === 'f' ? 50 : 20;
};

// Can this card go on the pile? top = card on the pile, color = colour in play,
// pending = cards the next player owes (stacking).
export function fits(id, top, color, pending = 0) {
  const a = CARDS[id], b = CARDS[top];
  if (pending) return a.v === 'f' || (a.v === 'd' && b.v === 'd');
  return a.c === 'w' || a.c === color || (b.c !== 'w' && a.v === b.v);
}
