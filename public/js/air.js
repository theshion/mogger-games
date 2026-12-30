// Dead Air: the control desk of a pirate radio station. Everybody sees another part of it.
import { h, fill, icon, ava, sfx, buzz, svg } from './ui.js';
import { steps, easyResult, needVotes } from './airsteps.js';

const time = (g, h) => { const x = ((g.opts.free ? 0 : 30 - g.hours) + h) % 24; return `${x % 12 || 12} ${x < 12 ? 'AM' : 'PM'}`; };
// A simple picture for every round.
const pic = (k) => { const el = svg({
  same: '<circle cx="50" cy="24" r="11"/><path d="M32 56c0-24 36-24 36 0"/><path d="M12 88l19-19M31 69H19M31 69v12M88 88L69 69M69 69h12M69 69v12M50 94V68"/>',
  panel: '<path d="M20 14v72M50 14v72M80 14v72"/><path class="f" d="M10 30h20v11H10zM40 60h20v11H40zM70 22h20v11H70z"/>',
  twins: '<circle cx="27" cy="50" r="21"/><circle cx="73" cy="50" r="21"/><path class="f" d="M27 41l9 15H18zM73 41l9 15H64z"/>',
  scale: '<path d="M14 88h72"/><path class="f" d="M16 66h14v16H16zM35 52h14v30H35zM54 34h14v48H54zM73 14h14v68H73z"/>',
  caller: '<path d="M14 16h72v52H46L28 86V68H14z"/><path d="M41 35c0-12 19-12 19 0 0 8-9 7-9 14"/><circle class="f" cx="51" cy="57" r="2.500"/>',
  sync: '<circle class="f" cx="50" cy="50" r="13"/><circle cx="50" cy="50" r="25"/><circle cx="50" cy="50" r="38"/>',
  word: '<path d="M14 16h72v52H46L28 86V68H14z"/><path class="f" d="M27 38h9v9h-9zM41 38h9v9h-9zM55 38h9v9h-9zM69 38h5v9h-5z"/>',
}[k], '0 0 100 100'); el.setAttribute('class', 'pic'); return el; };
const DIR = [-90, 0, 90, 180];
export function mark(p) { // rings, legs, dots, the shape in the middle and where the rings are open
  const [rings, legs, dots, shape, open] = p, r = (a, d) => `${50 + Math.cos(a * Math.PI / 180) * d} ${50 + Math.sin(a * Math.PI / 180) * d}`;
  let s = '';
  for (let i = 0; i < rings; i++) { const d = 33 - i * 6.5, g = 24 + i * 5; s += `<path d="M${r(DIR[open] + g, d)}A${d} ${d} 0 1 1 ${r(DIR[open] - g, d)}"/>`; }
  for (let i = 0; i < legs; i++) { const a = -90 + (360 / legs) * i + 180 / legs; s += `<path d="M${r(a, 37)}L${r(a, 47)}"/>`; }
  s += ['<circle cx="50" cy="47" r="6"/>', '<path d="M50 39.500L57 52H43z"/>', '<path d="M44 41h12v12H44z"/>', '<path d="M50 38l2.600 6.200 6.700.500-5.100 4.400 1.600 6.500L50 52.100l-5.800 3.500 1.600-6.500-5.100-4.400 6.700-.500z"/>'][shape];
  for (let i = 0; i < dots; i++) s += `<circle class="d" cx="${50 + (i - (dots - 1) / 2) * 5.2}" cy="60.500" r="1.700"/>`;
  const el = svg(s, '0 0 100 100'); el.setAttribute('class', 'mark'); return el;
}
const split = (t) => { const m = /^(Press) (.+)$/.exec(t) || /^Turn (on|off) (.+)$/.exec(t) || /^Set (.+) to (\d)$/.exec(t) || /^Put (.+) on (.+)$/.exec(t); return m[1] === 'Press' ? ['Press', m[2], ''] : /^Turn/.test(t) ? ['Turn', m[2], m[1]] : /^Set/.test(t) ? ['Set', m[1], m[2]] : ['Put', m[1], m[2]]; };
const eye = () => h('div.eye', { 'aria-hidden': 'true' }, h('i'));

export function mount(ctx, v) {
  const easy = !!v.g.opts.easy;
  let step = -1, screen = null, aimed = false, seen = 0, sig = null, from = 0;
  const clock = h('div.a-clock'), hours = h('div.a-hours'), look = eye(), num = h('b'), bar = h('i');
  const top = h('div.a-top', null, h('div.grow', null, clock, hours), h('div.a-sig', null, h('span', null, 'Signal'), num), look, h('div.a-bar', null, bar));
  const main = h('div.a-main'), strip = h('div.a-crew'), lines = h('div.a-wire'), foot = h('div.a-foot');
  const input = h('input', { autocomplete: 'off', enterkeyhint: 'send', onkeydown: (e) => { if (e.key === 'Enter') say(); } });
  const talk = h('div.a-talk', null, input, h('button.icon', { 'aria-label': 'Send', onclick: () => say() }, icon('send')));
  const root = h('div.air', null, top, main, strip, lines, foot, talk);
  root.classList.toggle('easy', easy);
  ctx.root.append(root);
  const nm = (s) => (s === v.you ? 'You' : v.seats[s].name), act = (m) => { ctx.send({ t: 'move', m }); }, on = () => v.phase === 'play' && v.you >= 0 && !v.g.gone.includes(v.you);
  const face = (s, size = 30) => h('div.fc', null, ava(v.seats[s], size), h('span.cut', null, nm(s)));
  function say() { const text = input.value.trim(); if (!text) return input.focus(); ctx.send({ t: 'chat', text }); input.value = ''; if (v.g.job?.kind === 'caller') input.blur(); }
  const people = () => v.seats.map((p, s) => s).filter((s) => !v.g.gone.includes(s));
  const waits = () => v.seats.filter((p, x) => !p.bot && !p.auto && !p.left && p.on && !v.g.gone.includes(x)).length;
  const readyBtn = (text) => { const b = h('button.btn.red', { onclick: () => { buzz(); act({ a: 'ready' }); } }); return [b, () => { const mine = v.g.ready.includes(v.you), n = waits(); b.disabled = mine || !on(); b.textContent = mine || !on() ? (easy ? 'Baaki logon ka intezaar…' : 'Waiting for the others') + ' ' + Math.min(n, v.g.ready.length) + '/' + n : text; }]; };
  const hint = (title, text) => h('p.a-now', null, h('strong', null, title), text);
  const list = (rows) => h('ol.steps', null, rows.map((t) => h('li', null, h('span', null, t))));
  const say1 = (a, b) => h('div.a-do', null, h('h2', null, a), b && h('p', null, b));

  // ------------------------------------------------------------ one screen for each phase: [elements, update]
  const screens = {
    intro() {
      const r = v.g.roles[v.you], bad = r === 'echo', free = v.g.opts.free, mates = bad ? v.g.roles.map((x, s) => s).filter((s) => s !== v.you && v.g.roles[s] === 'echo') : [], [b, up] = readyBtn(easy ? 'Samajh gaya · Ready' : 'I understand');
      if (easy) {
        const lines = bad ? [
          'Crew jaise khelo. Kisi ko tum par shak na ho.',
          'Pehle alag naam chuno. Agle round mein adhoore sawaal ka jawab do.',
          'Signal 0 hua toh tum jeet jaoge.',
        ] : [
          'Signal radio ki battery hai. 3 round tak ise 0 se upar rakho.',
          'Ek Ghost chhupa hai. Use pakad liya toh bhi Crew jeetegi.',
          'Pehle round mein bas ek naam chuno. Vote baad mein hai.',
        ];
        return [[h('div.a-role', { cls: bad ? 'bad' : '' },
          h('img', { src: '/img/air-' + (bad ? 'echo' : r ? 'crew' : 'mic') + '.webp', alt: '' }),
          h('h1', null, bad ? 'Tum Ghost ho' : r ? 'Tum Crew ho' : 'Tum dekh rahe ho'),
          list(lines)), r && hint('Yaad rakho', 'Apna role kisi ko mat batana.'), r && b], up];
      }
      return [[h('div.a-role', { cls: bad ? 'bad' : '' }, h('img', { src: `/img/air-${bad ? 'echo' : r ? 'crew' : 'mic'}.webp`, alt: '' }), h('h1', null, bad ? 'You are the ghost' : free || !r ? 'You are on air' : 'You are crew'),
        list(bad ? ['Nobody knows it. Act like the others.', 'Make small mistakes, so that the signal falls to zero.', 'If they vote you out, you lose.', mates.length && `The other ghost: ${mates.map(nm).join(', ')}`].filter(Boolean)
          : free ? ['Go to the voice chat. You win by talking.', 'Every phone shows something different.', 'Keep the signal above zero as long as you can.']
            : ['Go to the voice chat. You win by talking.', `Keep the signal above zero for ${v.g.hours} rounds.`, `${v.g.ghosts > 1 ? `${v.g.ghosts} of you are ghosts` : 'One of you is a ghost'}. Find out who, and vote.`])), v.you >= 0 && b], up];
    },
    brief() {
      const k = v.g.next, j = steps(v.g, k, v.you), [b, up] = readyBtn(easy ? 'Chalo · Ready' : 'Ready');
      return [[h('div.a-brief', null, pic(k), h('h1', null, j[0]), list(j[1])), v.you >= 0 && b], up];
    },
    cut() {
      const { s, echo } = v.g.seen, me = s === v.you, more = v.g.ghosts - v.g.gone.length, [b, up] = readyBtn(easy ? 'Agla round' : 'Go on');
      if (easy) return [[say1(nm(s) + ' · Crew', 'Galat vote se 15 signal gaya. Ab last round mein sab khelenge.'), b], up];
      return [[h('div.a-role', { cls: echo ? 'bad' : '' }, h('img', { src: `/img/air-${echo ? 'echo' : 'crew'}.webp`, alt: '' }), h('h1', null, echo ? `${nm(s)} ${me ? 'were' : 'was'} a ghost` : `${nm(s)} ${me ? 'are' : 'is'} not a ghost`), h('p', null, echo ? `Well done. ${more} more to find.` : `That was wrong and costs 15 signal. ${me ? 'You play on, but you' : 'They play on, but they'} cannot vote any more.`)), v.you >= 0 && b], up];
    },
    news() {
      const [b, up] = readyBtn(easy ? v.g.vote ? 'Ab vote karo' : 'Agla round' : v.g.vote ? 'Go to the vote' : 'Next round');
      return [[h('div.a-news', null, news(v.g.last)), easy && hint('Ab kya?', v.g.vote ? 'Ghost ko poora sawaal nahi dikha tha. Kiska jawab alag laga?' : 'Ab ek sawaal milega. Sirf apna jawab bhejna.'), v.you >= 0 && b], up];
    },
    same() {
      const j = v.g.job, grid = h('div.a-pick'), tip = h('p.a-now', { role: 'status' });
      const up = () => { const g = v.g.job; if (g?.kind !== 'same') return;
        fill(tip, h('strong', null, easy ? 'Ye vote nahi hai' : 'No one gets voted out here'),
          g.pick == null ? (easy && v.g.roles[v.you] === 'echo' ? 'Tum Ghost ho. Aisa naam chuno jo baaki log shayad na chunein.' : easy ? 'Sab kisko chunenge? Uska naam dabao. ' + needVotes(v.g.n) + ' log ek naam chunein toh signal badhega.' : 'Tap the person most others will pick.')
            : (easy ? 'Tumne chuna · ' : 'You picked · ') + v.seats[g.pick].name + '  ✓');
        fill(grid, people().map((s) => pickOf(g, s, s))); };
      return [[h('div.a-q', null, h('h1', null, j.q)), tip, grid], up];
    },
    word() {
      const j = v.g.job, grid = h('div.a-four'), tip = h('p.a-hint', { role: 'status' });
      const up = () => { const g = v.g.job; if (g?.kind !== 'word') return;
        tip.textContent = g.pick != null ? (easy ? 'Tumne chuna · ' : 'You picked · ') + g.of[g.pick] + '  ✓'
          : easy ? g.blind ? 'Neeche apna guess dabao.' : 'Sabke hint ke baad apna word dabao.'
          : g.blind ? 'Which one is it?' : 'After everybody has spoken, tap the word';
        fill(grid, g.of.map((t, i) => h('button', { cls: g.pick === i ? 'on' : '', disabled: !on(), onclick: () => { buzz('tick'); sfx('relay'); act({ a: 'pick', to: i }); } }, t))); };
      return [[h('div.a-secret', { cls: j.blind ? 'bad' : '' }, h('small', null, `Secret word · ${j.t}`), h('b', null, j.w || (j.blind ? easy ? 'Word guess karo' : 'You do not know it' : 'Hidden')), h('p', null, easy ? j.blind ? 'Hint padho. Sahi word dhoondo taaki signal ghate.' : 'Bas ek hint do. Word khud mat likhna.' : j.blind ? (v.g.opts.free ? 'Listen to the others, they help you.' : 'Listen, and act as if you know.') : 'Say one word about it. Do not say the word itself.')), tip, grid], up];
    },
    panel() {
      const j = v.g.job, verb = h('span'), what = h('b'), val = h('em'), left = h('i'), send = !v.g.opts.mute && h('button.icon', { 'aria-label': 'Send as text', onclick: () => { buzz('tick'); act({ a: 'shout' }); } }, icon('send'));
      const card = h('div.ord', null, h('small', null, 'Read this out loud'), h('div.row', null, h('div.grow', null, h('div', null, verb, what), val), send), h('div.tl', null, left)), desk = h('div.desk'), hush = h('div.a-static', null, h('b', null, 'Blocked'), h('span', null, 'The ghost blocked your buttons for a few seconds'));
      const set = (i, x) => { if (!on() || v.g.job?.jam > 0) return; buzz(); sfx('relay'); const c = v.g.job.desk[i]; if (c.k !== 'btn') { c.v = x; paint(); } act({ a: 'set', i, v: x }); };
      const mods = j.desk.map((c, i) => {
        const keys = c.k === 'dial' ? [1, 2, 3, 4, 5].map((n) => h('button', { onclick: () => set(i, n) }, n)) : c.k === 'sw' ? ['Off', 'On'].map((t, n) => h('button', { onclick: () => set(i, n) }, t)) : c.k === 'pick' ? c.of.map((t, n) => h('button', { onclick: () => set(i, n) }, t)) : [h('button', { onclick: () => set(i, 1) }, 'Press')];
        const el = h('div.mod', { cls: `m-${c.k}` }, h('label', null, c.name), h('div.ks', null, keys)); desk.append(el); return { keys, el, k: c.k };
      });
      const paint = () => v.g.job?.desk?.forEach((c, i) => mods[i]?.keys.forEach((b, n) => { const x = c.k === 'dial' ? n + 1 : n; b.className = c.k === 'btn' ? '' : c.v === x ? 'on' : c.k === 'dial' && x < c.v ? 'lo' : ''; }));
      let id = 0;
      const up = () => {
        const g = v.g.job; if (g?.kind !== 'panel') return; paint();
        const o = g.order, jam = g.jam > 0;
        root.classList.toggle('jammed', jam); hush.hidden = !jam;
        if (o && o.id !== id) { id = o.id; const [a, b, c] = split(o.text); verb.textContent = a; what.textContent = b; val.textContent = c; val.hidden = !c; card.classList.remove('new'); void card.offsetWidth; card.classList.add('new'); left.getAnimations?.().forEach((x) => x.cancel()); left.animate([{ width: `${(o.left / o.of) * 100}%` }, { width: '0%' }], { duration: Math.max(50, o.left), fill: 'both' }); }
        card.hidden = !o; if (send) send.disabled = g.cool > 0;
      };
      return [on() ? [card, h('small.a-yours', null, 'Your buttons. Press what the others ask for'), desk, hush] : [h('div.a-brief', null, h('h1', null, 'Shout the orders'), h('p', null, 'They are reading orders to each other. You are watching.'))], up];
    },
    twins() {
      const j = v.g.job, grid = h('div.a-pick.tight'), [b, up2] = readyBtn('I am sure');
      const up = () => { const g = v.g.job; if (g?.kind !== 'twins') return; fill(grid, people().filter((s) => s !== v.you).map((s) => pickOf(g, s, s))); up2(); if (g.pick == null && on()) { b.disabled = true; b.textContent = 'Tap your twin first'; } };
      return [[j.place ? h('div.a-secret', null, h('small', null, 'You are in'), h('b', null, j.place), h('p', null, 'Say something about this place, but not its name.')) : h('div.a-mark', null, j.mark ? mark(j.mark) : icon('eye')), h('p.a-hint', null, j.place ? 'Who is in the same place?' : 'Describe your picture. Who has the same one?'), grid, v.you >= 0 && b], up];
    },
    scale() {
      const j = v.g.job, row = h('div.a-row'), b = h('button.btn.red', { onclick: () => { buzz('medium'); act({ a: 'next' }); } }, 'My number is next');
      const up = () => { const g = v.g.job; if (g?.kind !== 'scale') return; fill(row, g.row.length ? g.row.map((r) => laid(r)) : h('p.dim', null, 'The smallest number goes first')); const mine = g.row.some((r) => r.s === v.you); b.disabled = !on() || mine; b.textContent = mine ? 'Done, wait for the others' : 'My number is next'; };
      return [[h('div.a-num', null, h('small', null, 'Your secret number'), h('b', null, j.num ?? '--'), h('h2', null, j.t), h('div.ends', null, h('span', null, '1', h('b', null, j.lo)), h('i'), h('span', null, '99', h('b', null, j.hi)))), h('p.a-hint', null, j.num ? `Say one of these that fits ${j.num}, but not the number` : ''), row, v.you >= 0 && b], up];
    },
    caller() {
      const j = v.g.job, tip = h('div.a-tip'), did = h('div.a-did');
      const up = () => { const g = v.g.job; if (g?.kind !== 'caller') return; fill(tip, g.says ? [h('small', null, easy ? 'Jawab bhej diya ✓' : 'Your answer'), h('b', null, g.says)] : g.tip ? [h('small', null, `${nm(g.tip.s)} wrote`), h('b', null, g.tip.text)] : ''); tip.hidden = !tip.firstChild; fill(did, people().map((s) => h('div', { cls: g.did.includes(s) ? 'on' : '' }, ava(v.seats[s], 34)))); };
      return [[h('div.a-q', null, h('h1', null, j.q || 'They are writing answers')), easy ? hint('Neeche likho aur bhejo', j.q?.includes('…') ? 'Tum Ghost ho. Jo shabd missing hai use guess karo. Sirf jawab bhejo.' : 'Sawaal kisi ko mat dikhana. Bas 1 ya 2 shabdon mein jawab do.') : h('p.a-hint', null, j.q?.includes('…') ? 'You are the ghost, a word is missing. Write something that could fit' : 'Write a short answer below'), tip, did], up];
    },
    sync() {
      const b = h('button.live', { onclick: () => { if (!on()) return; buzz('heavy'); sfx('live'); act({ a: 'live' }); } }, h('b', null, 'Press'), h('span')), out = h('div.a-tries');
      const up = () => { const g = v.g.job; if (g?.kind !== 'sync') return; const mine = g.live.includes(v.you); b.classList.toggle('on', mine); b.disabled = !on() || g.rest > 0; b.lastChild.textContent = g.rest > 0 ? 'Get ready' : mine ? `${g.live.length} pressed` : `Try ${Math.min(g.of, g.tries.length + 1)} of ${g.of}`; fill(out, g.tries.map(tryLine)); };
      return [[say1('Press all together', 'Somebody counts: three, two, one'), b, out], up];
    },
    over() { return [[say1(easyResult(v.g))], () => {}]; },
    talk() {
      if (easy) {
        const last = v.g.last, ghost = v.g.roles[v.you] === 'echo';
        const grid = h('div.a-answers'), skip = h('button.btn', { onclick: () => { buzz('tick'); act({ a: 'vote', to: -1 }); } });
        const selected = h('p.a-now', { role: 'status' });
        const up = () => {
          const mine = v.g.votes[v.you], votes = Object.values(v.g.votes);
          const count = s => votes.filter(x => x === s).length;
          fill(grid, people().map(s => h('button', {
            'data-seat': s, 'aria-pressed': String(mine === s), disabled: !on() || s === v.you,
            onclick: () => { buzz(); sfx('relay'); act({ a: 'vote', to: s }); },
          }, ava(v.seats[s], 30), h('span.cut', null, nm(s)), h('b', null, last.says[s] || 'Jawab nahi aaya'),
          count(s) > 0 && h('i', null, count(s)))));
          skip.disabled = !on();
          skip.setAttribute('aria-pressed', String(mine === -1));
          skip.textContent = (ghost ? 'Skip' : 'Shak nahi? Skip') + (count(-1) ? ' · ' + count(-1) : '');
          selected.textContent = mine == null ? '' : mine === -1 ? 'Tumne vote skip kiya ✓' : 'Tumhara vote · ' + nm(mine) + ' ✓';
        };
        return [[hint('Ab asli vote hai', ghost ? 'Tum Ghost ho. Kisi aur ko vote do ya Skip dabao. Pakde gaye toh Crew jeetegi.' : 'Ghost ko poora sawaal nahi dikha. Jiska jawab ajeeb lage, us par tap karo.'),
          h('b', null, last.q), grid,
          h('p.a-hint', null, needVotes(v.g.n) + ' vote chahiye. Galat insaan chuna toh 15 signal jayega.'),
          skip, selected], up];
      }
      const grid = h('div.a-vote'), none = h('button.btn', { onclick: () => { buzz('tick'); act({ a: 'vote', to: -1 }); } }), chat = v.g.opts.chat && v.g.last;
      const clues = v.g.traces.map((t) => t.set), on1 = (s) => clues.filter((c) => c.includes(s)).length;
      const up = () => {
        if (v.g.phase !== 'talk') return;
        const c = {}; for (const x of Object.values(v.g.votes)) c[x] = (c[x] || 0) + 1; const mine = v.g.votes[v.you], can = on() && !v.g.cut.includes(v.you);
        fill(grid, people().filter((s) => !v.g.cut.includes(s)).map((s) => h('button', { 'data-seat': s, cls: mine === s ? 'on' : '', disabled: !can || s === v.you, onclick: () => { buzz(); sfx('relay'); act({ a: 'vote', to: s }); } }, ava(v.seats[s], 46), h('span.cut', null, nm(s)), clues.length > 0 && h('small', { cls: on1(s) === clues.length ? 'hot' : '' }, `${on1(s)} of ${clues.length} ${clues.length === 1 ? 'clue' : 'clues'}`), c[s] > 0 && h('i', null, c[s]), s in v.g.votes && h('u', null, icon('check')))));
        none.disabled = !can; none.classList.toggle('on', mine === -1); none.textContent = `Nobody, we are not sure${c[-1] ? ` · ${c[-1]}` : ''}`;
      };
      return [[chat && h('div.a-news', null, news(v.g.last)), say1('Who is the ghost?', v.g.cut.includes(v.you) ? 'You cannot vote any more, but you can talk.' : clues.length ? 'Talk, then tap a name. The ghost is part of every clue.' : 'Talk, then tap a name. More than half of you must agree.'), grid, h('p.a-hint', null, 'A wrong vote costs 15 signal'), none], up];
    },
  };
  const pickOf = (g, s, to) => h('button', { cls: g.pick === s ? 'on' : '', disabled: !on(), onclick: () => { buzz('tick'); sfx('relay'); act({ a: 'pick', to }); } }, ava(v.seats[s], 48), h('span.cut', null, nm(s)), g.picked.includes(s) && h('u', null, icon('check')));
  const laid = (r) => h('div', { cls: r.miss ? 'miss' : r.by ? 'early' : '' }, h('b', null, r.v), h('span.cut', null, nm(r.s)));
  const tryLine = (t) => { const hits = Object.entries(t.at); return h('div.try', null, h('b', null, hits.length ? `${t.ok}/${t.n}` : '0'), h('div.ax', null, h('i', { style: { left: `${Math.max(0, (t.mid ?? 0) - 900) / 26}%`, width: `${(Math.min(2600, (t.mid ?? 0) + 900) - Math.max(0, (t.mid ?? 0) - 900)) / 26}%` } }), hits.map(([s, ms]) => h('div', { style: { left: `${Math.min(100, ms / 26)}%` } }, ava(v.seats[s], 22))))); };
  // What the last hour tells: how it went, and who could have been behind it.
  function news(l) {
    if (!l) return '';
    const late = Object.entries(l.late || {}).sort((a, b) => b[1] - a[1]).slice(0, 4), d = l.delta;
    const line = easy ? l.kind === 'same' ? l.top == null ? 'Kisi ne naam nahi chuna' : l.most + '/' + l.n + ' ne chuna · ' + v.seats[l.top].name : 'Sabke jawab dekho' : { same: () => (l.top == null ? 'Nobody tapped a name' : `${l.most} of ${l.n} tapped ${nm(l.top)}`), word: () => (l.blind ? (l.won ? `${nm(l.blind[0])} got it` : `${nm(l.blind[0])} did not get it`) : l.won ? 'The ghost did not get the word' : 'The ghost got the word') + (l.lost ? `. ${l.lost} of you tapped a wrong one` : ''), panel: () => `${l.done} orders done, ${l.miss} missed`, twins: () => `${l.right} of ${l.n} found their twin`, scale: () => (l.slip ? `${l.slip} ${l.slip === 1 ? 'person was' : 'people were'} skipped` : 'Perfect order'), caller: () => 'Everybody has answered', sync: () => `Together ${l.tries.filter((t) => t.ok === t.n).length} of ${l.tries.length} times` }[l.kind]();
    return [h('div.a-delta', { cls: d < 0 ? 'down' : '' }, h('b', null, d > 0 ? `+${d}` : d), h('div', null, h('small', null, 'Signal'), h('span', null, line))),
      l.q && h('p.a-asked', null, l.q), l.kind === 'word' && h('div.a-secret', null, h('small', null, 'The word was'), h('b', null, l.w)),
      l.kind === 'same' && h('div.says', null, Object.entries(l.picks).map(([s, x]) => h('div', null, face(+s, 28), h('b', null, easy ? '→ ' + nm(x) : `tapped ${nm(x)}`)))),
      l.kind === 'caller' && h('div.says', null, people().map((s) => h('div', null, face(s, 28), h('b', null, l.says[s] || (easy ? 'Jawab nahi aaya' : 'No answer'))))),
      late.length > 0 && h('div.clue', null, h('small', null, 'These people missed orders'), h('div.fcs', null, late.map(([s, n]) => h('div.fc', null, ava(v.seats[s], 30), h('span.cut', null, `${nm(+s)} · ${n}`))))),
      l.kind === 'twins' && h('div.pairs', null, Object.entries(l.marks).map(([s, p]) => h('div', null, Array.isArray(p) ? mark(p) : h('b', null, p), h('span.cut', null, nm(+s)), h('small.cut', null, l.picks[s] == null ? 'No answer' : `tapped ${nm(l.picks[s])}`)))),
      l.kind === 'scale' && h('div.a-row', null, l.row.map(laid)), l.slip > 0 && h('p.a-hint', null, 'Red was skipped, orange tapped too early'), l.kind === 'sync' && h('div.a-tries', null, l.tries.map(tryLine)),
      (l.trace || []).map((set) => h('div.clue.hot', null, h('small', null, 'Clue: somebody was blocked, and the ghost is one of these'), h('div.fcs', null, set.map((s) => h('div.fc', null, ava(v.seats[s], 30), h('span.cut', null, nm(s)))))))];
  }

  function render(x) {
    v = x; const g = v.g, live = v.phase === 'play';
    if (g.step !== step) {
      step = g.step; aimed = false; from = g.wire.at(-1)?.i || 0; root.classList.remove('jammed'); input.value = '';
      const name = live ? (g.phase === 'job' ? g.job.kind : g.phase) : easy ? 'over' : 'talk';
      const [els, up] = (screens[name] || screens.talk)(); screen = up; root.dataset.on = name; root.style.setProperty('--h', g.opts.free ? 0 : Math.min(1, Math.max(0, g.hour - 1) / (g.hours - 1))); fill(main, els); main.scrollTop = 0;
      fill(hours, !g.opts.free && h('div', null, Array.from({ length: g.hours }, (_, i) => h('i', { cls: i < g.hour ? 'on' : '' }))), h('span', null, !live ? 'The end' : !g.hour ? (easy ? 'Apna role dekho' : 'Before we start') : easy ? 'Round ' + g.hour + ' / ' + g.hours : g.opts.free ? `Round ${g.hour}` : `Round ${g.hour} of ${g.hours} · ${time(g, g.hour - 1)}`));
    }
    screen();
    if (g.signal !== sig) { look.style.setProperty('--sig', easy ? Math.min(100, g.signal * 100 / 30) : g.signal); num.textContent = g.signal; root.classList.toggle('low', g.signal < (easy ? 10 : 26)); if (g.signal < sig) { look.classList.remove('hit'); void look.offsetWidth; look.classList.add('hit'); } sig = g.signal; }
    const inJob = live && g.phase === 'job', panel = inJob && g.job.kind === 'panel', me = on() && g.roles[v.you] === 'echo';
    strip.hidden = !panel || !aimed; if (!strip.hidden) fill(strip, v.seats.map((p, s) => h(aimed && s !== v.you && !g.gone.includes(s) ? 'button' : 'div', { 'data-seat': s, cls: `${g.gone.includes(s) ? 'off' : ''} ${aimed && s !== v.you ? 'aim' : ''}`, onclick: aimed && s !== v.you && (() => { aimed = false; buzz('heavy'); sfx('static'); act({ a: 'jam', to: s }); }) }, ava(p, v.seats.length > 8 ? 27 : 32), h('span.cut', null, nm(s)))));
    fill(foot, panel && me && h('button.btn.jam', { disabled: !g.charge, onclick: () => { aimed = !aimed; buzz('tick'); render(v); } }, icon('bolt'), !g.charge ? 'You have used your block' : aimed ? 'Now tap a person' : 'Block somebody'));
    foot.hidden = !foot.firstChild;
    const ask = inJob && g.job.kind === 'caller'; talk.hidden = !live || v.you < 0 || panel || (!ask && (g.opts.mute || ['intro', 'brief', 'news', 'cut'].includes(g.phase))) || (ask && !on());
    input.placeholder = easy ? (ask ? g.job.says ? 'Jawab badlo' : 'Jawab yahan likho' : g.job?.kind === 'word' ? (g.opts.chat ? 'Group ko hint bhejo' : 'Hint yahan likho') : 'Sabko message bhejo') : ask ? (g.job.says ? 'Change your answer' : 'Your answer, short') : 'No microphone? Write here'; input.maxLength = ask ? 40 : 140;
    const keep = panel ? 2 : 4; fill(lines, g.wire.filter((w) => w.i > from).slice(-keep).map((w) => h('p', { cls: w.i > seen ? 'new' : '' }, h('b', null, `${nm(w.s)} `), w.text))); lines.hidden = !g.wire.length || g.wire.at(-1).i <= from || ['intro', 'brief', 'news', 'cut'].includes(g.phase); seen = g.wire.at(-1)?.i || 0;
  }
  const beat = setInterval(() => {
    if (!root.isConnected) return clearInterval(beat);
    const g = v.g, left = v.phase === 'play' ? Math.max(0, v.ends - (performance.now() - v.at)) : 0, p = v.total ? Math.min(1, left / v.total) : 0, over = v.phase !== 'play';
    const sec = Math.ceil(left / 1000); clock.textContent = over ? '0:00' : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; bar.style.width = `${p * 100}%`; bar.classList.toggle('hot', left < 10000);
  }, 200);

  // Nothing here waits: the desk is live, the next message may already be on its way.
  async function play(x) {
    for (const e of x.ev) {
      if (e.e === 'done') { if (e.to === x.you) sfx('item'); else if (e.s === x.you) sfx('step');}
      else if (e.e === 'miss' && e.s === x.you) { sfx('bad'); buzz('error'); }
      else if (e.e === 'jam' && e.s === x.you) { sfx('static'); buzz('heavy'); }
      else if (e.e === 'hour') sfx('relay'); else if (e.e === 'job') { sfx('turn'); buzz('medium'); }
      else if (e.e === 'next' || e.e === 'said' || e.e === 'picked') sfx('relay');
      else if (e.e === 'slip') { sfx('bad'); ctx.note(e.n === 1 ? 'Somebody had a smaller number' : `${e.n} had smaller numbers`); }
      else if (e.e === 'live' && e.s !== x.you) sfx('relay');
      else if (e.e === 'try') { ctx.note(e.ok === e.n ? 'Together' : `${e.ok} of ${e.n}`); sfx(e.ok === e.n ? 'item' : 'bad'); }
      else if (e.e === 'wire' && e.s !== x.you) sfx('say');
      else if (e.e === 'news') sfx(e.delta < 0 ? 'bad' : 'item'); else if (e.e === 'talk') { sfx('turn'); buzz('medium'); } else if (e.e === 'stay') ctx.note(easy ? 'Koi bahar nahi hua' : 'Nobody was voted out'); else if (e.e === 'cut') { sfx('hit'); buzz('heavy'); }
    }
  }
  return { render, play };
}
const AWARD = [['did', 'Best hands'], ['lost', 'Nobody listens to them'], ['stray', 'Presses everything']];
export const score = (g, s) => [g.opts.free ? '' : g.roles[s] === 'echo' ? 'Ghost' : 'Crew', ...AWARD.filter(([k]) => { const m = Math.max(...g.sum.map((x) => x[k])); return m > 1 && g.sum.findIndex((x) => x[k] === m) === s; }).map((a) => a[1])].filter(Boolean).join(' · ');
export const why = g => g.opts.easy ? easyResult(g) : '';
export const headline = (g) => g.opts.easy ? (g.win === 'echo' ? 'Ghost jeeta' : 'Crew jeeti') : (g.opts.free ? `${g.hour - 1} ${g.hour === 2 ? 'round' : 'rounds'} on air${g.best > g.hour - 1 ? `. Record ${g.best}` : g.best > 1 ? '. New record' : ''}` : { found: 'You found the ghost', crew: 'You made it to sunrise', echo: 'The ghost wins' }[g.win]);
