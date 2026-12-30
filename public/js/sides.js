// The line-up in the lobby: everybody picks a team, the free places go to computer players, and the host says how good those are.
import { h, icon, ava, sheet, closeSheet, buzz } from './ui.js';
import { tag } from './hall.js';

const word = (v) => (v.opts.squad ? 'Squad' : 'Team'), same = (l) => l.length > 0 && l.every((x) => x === l[0]);
// now(): the table as it is at this moment. People come and go while a sheet is open.
export function lineup(v, g, send, now) {
  const host = v.host && !v.pub, me = v.you < 0 ? -1 : v.seats[v.you].side, alone = v.sides.length < 2, whole = !!v.opts.squad, room = v.size < v.cap && !whole;
  const own = g.called, act = (m) => { buzz('tick'); send(m); }, name = (t) => own?.[t][0] || `${word(v)} ${t + 1}`, small = (t) => (own ? `the ${name(t).toLowerCase()}` : name(t)); // own: sides that are not alike have names
  const person = (s) => { // the host taps somebody
    const at = () => now().seats.findIndex((x) => x.key === s.key), go = (m) => { closeSheet(); const i = at(); if (i >= 0) act({ ...m, i }); }, to = v.sides.map((_, t) => t).filter((t) => !alone && t !== s.side && !(whole && v.seats.filter((x) => x.side === t).length >= v.opts.squad));
    sheet([h('h2', null, s.name), h('div.lu-acts', null, to.map((t) => h('button.btn.red', { onclick: () => go({ t: 'side', to: t }) }, `Move to ${small(t)}`)), h('button.btn', { onclick: () => go({ t: 'kick' }) }, 'Remove from the table'))], { w: v.game });
  };
  const computer = (t, i, l) => { // and a computer player
    let all = false; const draw = () => box.replaceChildren(h('h2', null, 'How good should it be?'),
      !alone && v.sides[t].length > 1 ? h('button.opt.sole', { cls: all ? 'on' : '', onclick: () => { all = !all; buzz('tick'); draw(); } }, h('div.grow', null, h('b', null, `All computer players of ${small(t)}`), h('div.small.dim', null, all ? 'The level you pick is for all of them' : 'The level you pick is only for this one')), h('i.sw')) : '', h('div.list', null, g.levels.map(([a, b], n) => h('button.opt.pick', { cls: n === l ? 'on' : '', onclick: () => { closeSheet(); act({ t: 'opts', level: n, side: t, ...(all ? {} : { i }) }); } }, h('div.grow', null, h('b', null, a), h('div.small.dim', null, b)), n === l && icon('check')))));
    const box = sheet([], { w: v.game }); draw();
  };
  const can = (t) => host && !whole && (v.random ? v.size > 2 : alone ? v.sizes[0] < v.size : v.sides[t].length + v.seats.filter((s) => s.side === t).length > 1);
  const row = (s, i) => h(host && i !== v.you ? 'button.lu-who' : 'div.lu-who', { cls: `${i === v.you ? 'me' : ''} ${s.on ? '' : 'off'}`, onclick: host && i !== v.you ? () => person(s) : null }, ava(s, 30), h('div', null, h('b.cut', null, s.name), h('span', null, s.host ? 'Host' : i === v.you ? 'You' : s.on ? 'Ready' : 'Away', tag(s))));
  const bot = (l, t, i) => h('div.lu-who.cpu', { cls: `l${l}` }, h(host ? 'button' : 'div', { onclick: host ? () => computer(t, i, l) : null, 'aria-label': host ? `Computer player, ${g.levels[l][0]}. Change it` : null }, h('i.lu-pic', null, icon('chip')), h('div', null, h('b.cut', null, 'Computer'), h('span', null, g.levels[l][0]))), can(t) && h('button.lu-no', { 'aria-label': 'Remove this computer player', onclick: () => act({ t: 'kick', side: t, i }) }, icon('close')));
  const card = (l, t) => { const mine = t === me, n = v.seats.filter((s) => s.side === t).length, full = whole && n >= v.opts.squad; return h('div.lu-side', { cls: alone ? 'one' : own || me < 0 ? (t ? 'b' : 'a') : mine ? 'a' : 'b' },
    h('div.lu-top', null, h('b', null, alone ? 'Players' : name(t)), h('span', null, n + l.length)),
    !alone && !v.pub && v.you >= 0 && (mine ? h('p.lu-here', null, 'You are here') : h('button.lu-go', { disabled: full, onclick: () => act({ t: 'side', to: t }) }, full ? 'Full' : whole ? 'Join this squad' : own?.[t][1] || 'Join this team')),
    h('div.lu-rows', null, v.seats.map((s, i) => s.side === t && row(s, i)), l.map((x, i) => bot(x, t, i)), host && room && h('button.lu-who.more', { onclick: () => act({ t: 'bot', side: t }) }, h('i.lu-pic', null, icon('plus')), h('b', null, 'Add computer')))); };
  return h('div.lu', { cls: alone ? 'one' : '' }, v.sides.map(card), host && !alone && v.seats.length > 1 && h('div.lu-mix', null, h('button.chip', { onclick: () => act({ t: 'mix', one: true }) }, icon('duo'), own?.[0][2] || 'All of us together'), h('button.chip', { onclick: () => act({ t: 'mix' }) }, icon('mix'), own ? 'Shuffle' : 'Shuffle teams')));
}
// Games that can draw the sides by themselves: the host says whether they do, the others read how it is.
export function how(v, g, send) {
  const set = (x) => { if (x === v.random) return; buzz('tick'); send({ t: 'opts', random: x }); };
  return h('div.lu-how', null, v.host && !v.pub && h('div.seg', { role: 'group', 'aria-label': 'Who plays on which side' }, [[true, 'mix', 'Random'], [false, 'duo', 'We choose']].map(([x, pic, name]) => h('button', { cls: x === v.random ? 'on' : '', 'aria-pressed': String(x === v.random), onclick: () => set(x) }, icon(pic), name))), h('p', null, g.random[v.random ? 0 : 1]));
}
// For the host: how good all computer players are.
export function levels(v, g, send) {
  const l = v.sides.flat(), at = l.length ? (same(l) ? l[0] : -1) : v.level;
  return h('div.lu-lvl', null, h('h2.sec', null, 'Computer players'), h('div.chips', null, g.levels.map(([a], n) => h('button.chip', { cls: n === at ? 'on' : '', onclick: () => { buzz('tick'); send({ t: 'opts', level: n }); } }, a))),
    h('p.small.dim', null, at < 0 ? 'A mixed crowd. Tap one of them to change only that one' : `${g.levels[at][1]}${l.length > 1 ? '. Tap one of them to change only that one' : ''}`));
}
