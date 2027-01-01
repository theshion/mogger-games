// Tables: who sits where, whose turn it is, timers, computer players and results.
import crypto from 'node:crypto';
import { GAMES, TIME, catalog } from './games/index.js';
import * as db from './db.js';
import * as rank from './rank.js';
import { cfg, log } from './config.js';
import { pay } from '../public/js/store.js';
import * as sides from './sides.js';

export const rooms = new Map();
const rnd = (n) => crypto.randomInt(n);
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = (n = 5) => { let c; do c = Array.from({ length: n }, () => ABC[rnd(ABC.length)]).join(''); while (rooms.has(c)); return c; };
const fail = (text) => { throw new Error(text); };
const BOTS = ['Bolt', 'Pixel', 'Nova', 'Turbo', 'Gizmo', 'Ziggy', 'Cosmo', 'Rusty', 'Echo', 'Dash', 'Orbit', 'Chip', 'Luna', 'Sparky', 'Vega'];
export const TIMES = [8, 15, 20, 30, 60];
export const PHRASES = ['Good game', 'Nice one', 'Well played', 'Hurry up', 'Oh no', 'Not fair', 'Lucky', 'Thank you', 'Watch this', 'Rematch', 'Sorry', 'Easy'];
const QUICK_WAIT = 20000, LOBBY_LIFE = 30 * 60e3, EMPTY_LIFE = 3 * 60e3, AWAY = +process.env.HOST_AWAY || 2 * 60e3;

export const hooks = { send: () => {}, changed: () => {} }; // set by the server and the bot

export class Room {
  constructor({ code, game, mode, host = null, pub = false, chat = null }) {
    if (!GAMES[game]) fail('Unknown game');
    this.code = code || newCode();
    Object.assign(this, { game, host, pub, chat, seats: [], phase: 'lobby', g: null, seq: 0, result: null, autoAt: 0, turnEnds: 0, turnTime: 0, born: Date.now(), active: Date.now(), round: 0 });
    this.watch = new Set(); // open connections
    this.opener = host; // whoever opened the table
    this.random = !!this.G.random; // the game draws who plays on which side, until the host lets people choose
    this.setMode(mode);
    rooms.set(this.code, this);
    if (pub) { this.autoAt = Date.now() + QUICK_WAIT; this.autoTimer = setTimeout(() => this.autoStart(), QUICK_WAIT); }
  }
  // The host is whoever opened the table, no matter who sits down first. While they are away somebody else at the table may take over, until they are back.
  get host() { return this.boss; }
  set host(uid) { if (uid !== this.boss) this.hostAt = Date.now(); this.boss = uid; }
  seen(uid) { if (uid === this.host) this.hostAt = Date.now(); }
  mine(uid) { if (uid === this.opener && this.phase === 'lobby' && this.seatOf(uid) >= 0) this.host = uid; }
  get away() { return this.phase === 'lobby' && !!this.host && !this.online(this.host) && Date.now() - this.hostAt > AWAY; }
  get stale() { return this.away && Date.now() - this.active > 5 * AWAY; } // nobody came for a long time either
  get G() { return GAMES[this.game]; }
  // Games with a crowd: how many can play, computer players included. The seats hold only people there.
  get sizes() { const { G } = this, n = this.seats.length; return this.cpu ? sides.sizes(this) : G.crowd ? [...new Set(Array.from({ length: G.max }, (_, i) => G.size(n, this.opts, i + 1)))].filter((x) => x <= G.max) : undefined; }
  get size() { return this.cpu ? sides.total(this) : this.G.crowd ? this.G.size(this.seats.length, this.opts, this.time) : undefined; }
  get cap() { return this.G.modes[this.mode].seats || this.G.max; }
  setMode(mode) {
    const m = Object.hasOwn(this.G.modes, mode) ? mode : 'classic', before = this.mode && sides.now(this);
    this.mode = m;
    this.opts = { ...this.G.modes[m].opts };
    this.time = this.opts.time || TIME[this.game];
    if (this.G.teams) sides.turn(this, before);
  }
  seatOf(uid) { return this.seats.findIndex((s) => s.uid === uid && !s.left); }
  humans() { return this.seats.filter((s) => s.uid && !s.left); }
  online(uid) { for (const c of this.watch) if (c.user.uid === uid) return true; return false; }

  join(user) {
    const old = this.seats.find((s) => s.uid === user.uid);
    if (old) { // back again
      if (old.left && this.phase !== 'lobby') Object.assign(old, { left: false, auto: false, miss: 0, quit: 0, kept: false });
      this.mine(user.uid);
      return this.changed();
    }
    if (this.phase !== 'lobby') return; // watching
    if (this.seats.length >= this.cap) {
      const i = this.seats.findIndex((s) => s.bot);
      if (i < 0) return;
      this.seats.splice(i, 1);
    }
    this.seats.push({ uid: user.uid, key: user.key, name: user.name });
    if (this.cpu) sides.fit(this);
    this.mine(user.uid);
    if (!this.host || (this.host !== this.opener && this.seatOf(this.host) < 0)) this.host = user.uid;
    if (this.pub && this.seats.length === this.cap && this.autoAt - Date.now() > 4000) this.countdown(4000);
    this.changed();
  }
  // Sit down from the group chat, without the app.
  joinChat(user) {
    for (const r of rooms.values()) {
      if (r === this || r.chat?.id !== this.chat.id || r.seatOf(user.uid) < 0 || r.phase === 'end') continue;
      if (r.phase === 'play') fail('Finish your other game in this group first');
      r.leave(user.uid);
    }
    if (this.phase !== 'lobby' && !this.seats.some((s) => s.uid === user.uid)) fail('The game has already started');
    this.join(user);
    const s = this.seats[this.seatOf(user.uid)];
    if (!s) fail('The table is full');
    s.chat = true; this.active = Date.now(); this.seen(user.uid);
  }
  countdown(ms) { clearTimeout(this.autoTimer); this.autoAt = Date.now() + ms; this.autoTimer = setTimeout(() => this.autoStart(), ms); }
  autoStart() {
    if (this.phase !== 'lobby' || !this.humans().length) return;
    const want = this.G.modes[this.mode].seats || (this.G.fill || (this.humans().length < 2 ? Math.min(this.game === 'uno' ? 3 : 2, this.cap) : 2));
    while (this.seats.length < want) this.addBot(true);
    try { this.start(); } catch (e) { log('auto start failed', this.code, e.message); }
  }
  leave(uid) {
    const i = this.seats.findIndex((s) => s.uid === uid);
    if (i < 0) return;
    if (this.phase !== 'lobby') Object.assign(this.seats[i], { left: true, auto: true }, this.through(i) ? { kept: true } : { quit: Date.now() }); // the seat numbers stay as they are
    else this.unseat(i);
    if (this.host === uid) this.host = this.humans()[0]?.uid || null;
    if (!this.humans().length && !this.chat) return this.close();
    this.changed();
    if (this.phase === 'play') this.plan();
  }
  // Whose game is over for good may go and still gets what the place is worth.
  through(s) { return this.phase !== 'lobby' && !!this.g && s >= 0 && !!this.G.through?.(this.g, s); }
  unseat(i) { const [s] = this.seats.splice(i, 1); if (this.cpu) sides.gone(this, s); }
  addBot(quiet, side) {
    if (this.cpu) { sides.add(this, side); if (!quiet) this.changed(); return; }
    if (this.G.crowd) { const more = this.sizes.find((x) => x > this.size); if (!more) fail('The table is full'); this.time = more; if (!quiet) this.changed(); return; }
    if (this.seats.length >= this.cap) fail('The table is full');
    const name = this.G.autoFill ? 'Runner ' + String(this.seats.length + 1).padStart(2, '0') : BOTS.find((n) => !this.seats.some((s) => s.bot && s.name === n));
    this.seats.push({ bot: true, name, key: this.G.autoFill ? 'cutline' : name.toLowerCase() });
    if (!quiet) this.changed();
  }

  start() {
    if (this.G.autoFill && this.phase === 'lobby' && this.seats.length) {
      while (this.seats.length < this.cap) this.addBot(true);
    }
    const n = this.seats.length, need = this.G.modes[this.mode].seats;
    if (this.phase === 'play') fail('Already playing');
    if (need && n !== need) fail(`This mode needs ${need} players`);
    if (n < this.G.min) fail(`${this.G.min > 2 ? `You need at least ${this.G.min}` : 'You need at least two'} players`);
    const least = this.G.modes[this.mode].least;
    if (least && n < least) fail(`${this.G.modes[this.mode].name} needs at least ${least} players`);
    if (n > this.G.max) fail('Too many players');
    clearTimeout(this.autoTimer); this.autoAt = 0;
    for (const s of this.seats) Object.assign(s, { auto: false, miss: 0, left: false, quit: 0, kept: false });
    this.startAt = Date.now(); this.upset = rank.upset(this.seats.map((s) => s.uid).filter(Boolean), this.chat?.id); this.paid = {}; this.standings = null;
    if (this.cpu) sides.fit(this);
    this.phase = 'play'; this.result = null; this.round++;
    this.g = this.G.create(n, this.G.phased ? { ...this.opts, talk: this.time, ...(this.cpu ? { cpu: this.cpu, ...(this.random || sides.now(this).alone ? {} : { sides: this.seats.map((s) => s.side) }) } : {}), ...(this.G.wire && this.seats.some((s) => s.chat) ? { chat: true } : {}) } : this.opts, rnd, this.G.phased && !this.opts.fair ? this.seats.map((s) => (s.uid ? db.gear(s.uid) : [])) : []);
    if (this.G.live) this.g.names = this.seats.map((s) => s.name);
    if (this.G.aces && cfg.boost.length) { this.g.ace = this.seats.flatMap((s, i) => (cfg.boost.includes(s.uid) ? [i] : [])); for (const i of this.g.ace) if (!db.user(this.seats[i].uid).boost) (this.g.plain ||= {})[i] = true; }
    this.step = null; this.settle();
    this.plan(1200);
    this.changed([{ e: 'start' }]);
  }
  // Items from the store that were just used up.
  settle() { for (const { s, k } of this.g.spent?.splice(0) || []) if (this.seats[s].uid) db.spend(this.seats[s].uid, k); }
  // say = call Uno by itself, for moves made in the chat
  move(uid, m, say = false) {
    const s = this.seatOf(uid);
    if (this.phase !== 'play' || s < 0) fail('You are not playing');
    const { a, c, k, to, i, v } = m; // nothing else from a client reaches the rules
    this.apply(s, { a, c, k, to, i, v, ...(say ? { u: true } : {}) });
    this.seats[s].miss = 0; this.seats[s].auto = false;
  }
  // The head start of an account goes on or off, also in the middle of a round.
  boost(uid, on) { const s = this.seatOf(uid); if (this.phase === 'play' && this.G.aces && s >= 0) this.apply(s, { a: 'plain', v: on ? 0 : 1 }); }
  // Words in a game that has them. In a group the town talks in the group itself.
  speak(uid, text, own = false) {
    const s = this.seatOf(uid);
    text = String(text || '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!this.G.speak || !this.g || s < 0) fail('You are not playing');
    if (!text) return;
    if (this.chat && !this.g.over && this.g.alive[s] && this.g.phase !== 'night' && !this.G.wire && !this.G.live) fail('Talk in the group, everybody is there');
    this.active = Date.now();
    const ev = this.G.speak(this.g, s, text, own);
    // The last typed answer should shorten the clock just like the last button tap.
    if (this.game === 'air' && this.g.opts.easy && this.g.job?.kind === 'caller' && !this.g.over) {
      this.seats[s].miss = 0;
      this.plan();
    }
    this.changed(ev);
  }
  apply(s, m) {
    const ev = this.G.act(this.g, s, m, rnd);
    this.active = Date.now();
    if (m.a !== 'uno' && m.a !== 'catch') this.pick = null; // a wild card waiting for its colour
    const busy = this.G.span(ev);
    if (this.g.over) this.finish(); else this.plan(busy, m.a === 'uno' || m.a === 'catch');
    this.changed(ev);
  }

  // Decide what happens next if nobody does anything. busy = time the last move is still on screen.
  plan(busy = 0, keep = false) {
    clearTimeout(this.timer); clearTimeout(this.reactTimer);
    if (this.phase !== 'play') return;
    if (this.G.live) return this.run();
    if (this.G.phased) return this.phases();
    const g = this.g, s = g.turn, seat = this.seats[s], now = Date.now();
    const forced = this.G.forced(g), human = seat.uid && !seat.auto;
    let wait;
    if (forced) wait = busy + 550;
    else if (!human) wait = busy + (this.humans().length ? 700 + rnd(700) : 50);
    else {
      if (!keep || !this.turnEnds) { this.turnTime = (seat.chat ? Math.max(this.time * 2, 60) : this.time) * 1000; this.turnEnds = now + busy + this.turnTime; }
      wait = Math.max(300, this.turnEnds - now);
    }
    if (!human || forced) { this.turnTime = 0; this.turnEnds = 0; }
    this.late = () => {
      clearTimeout(this.timer);
      try {
        if (human && !forced) {
          if (++seat.miss >= 2) seat.auto = true;
          const m = this.G.bot(g, s, rnd); delete m.u;
          this.apply(s, this.pick?.s === s ? { a: 'play', c: this.pick.c, k: m.k || 'r', to: m.to ?? this.others(s)[0] } : m);
        } else this.apply(s, forced || this.G.bot(g, s, rnd));
      } catch (e) { log('move failed', this.game, this.code, e.stack); this.close(); }
    };
    this.timer = setTimeout(this.late, wait);
    // Computer players notice a forgotten "Uno" now and then.
    if (g.risk != null && !this.seats[g.risk].bot) {
      const b = this.seats.findIndex((x, i) => x.bot && !g.out.includes(i));
      if (b >= 0 && rnd(100) < 60) this.reactTimer = setTimeout(() => { if (this.g === g && g.risk != null && !g.over) try { this.apply(b, { a: 'catch' }); } catch { /* too late */ } }, 2200 + rnd(1500));
    }
  }

  // Games in real time: fifteen steps a second or as many as the game wants, and after each one every phone gets what its player can see.
  run() {
    if (this.beat) return;
    let last = Date.now(), lost = 0;
    this.beat = setInterval(() => {
      const g = this.g, now = Date.now(), dt = Math.min(250, now - last);
      last = now;
      if (this.phase !== 'play' || !g) return this.still();
      if (!this.humans().some((p) => this.online(p.uid))) return; // nobody is looking: the night waits
      try {
        const ev = this.G.tick(g, dt, rnd, this.seats.map((p, s) => (!p.uid || p.auto || p.left || !this.online(p.uid) ? s : -1)).filter((s) => s >= 0));
        if (now - lost > 5000) { lost = now; this.active = now; }
        if (ev.length) { if (g.over) this.finish(); this.changed(ev); }
        if (this.phase === 'play') for (const c of this.watch) hooks.send(c, this.G.snap(g, this.seatOf(c.user.uid), c.user.uid));
      } catch (e) { log('step failed', this.game, this.code, e.stack); this.close(); }
    }, this.G.pace || 66);
  }
  walk(uid, m) {
    const s = this.seatOf(uid);
    if (this.phase !== 'play' || !this.G.live) return; if (s < 0) return this.G.peek?.(this.g, uid, m);
    this.seats[s].miss = 0;
    if (!this.G.walk(this.g, s, m.x, m.y, m.d, m.go, m)) this.g.warp[s]++; // the phone goes back to where the server has its player
  }
  // Games where everybody acts at once: one clock for the phase, computer players somewhere in it.
  phases() {
    const g = this.g, now = Date.now(), step = g.step;
    if (this.step !== step) {
      this.step = step; this.turnTime = g.len * 1000; this.turnEnds = now + this.turnTime;
      for (const t of this.minds?.values() || []) clearTimeout(t);
      this.minds = new Map();
    }
    if (g.opts.chat && this.nap !== g.hour) { this.nap = g.hour; for (const p of this.seats) if (p.uid && g.hour > 1 && ++p.miss > 2) p.auto = true; } // in the group chat: no tap for two rounds
    if (this.G.pulse) this.beat ||= setInterval(() => this.pulse(), 300);
    if (this.G.ready(g, g.roles.map((_, s) => s).filter((s) => g.alive[s] && this.seats[s].uid && !this.seats[s].auto && (!this.G.pulse || g.opts.chat || this.online(this.seats[s].uid))))) { this.turnEnds = Math.min(this.turnEnds, now + 3000); this.turnTime = Math.min(this.turnTime, 3000); }
    this.seats.forEach((p, s) => {
      if ((p.uid && !p.auto) || this.minds.has(s)) return;
      this.minds.set(s, setTimeout(() => {
        if (this.g !== g || g.step !== step || this.phase !== 'play' || (p.uid && !p.auto)) return;
        const m = this.G.bot(g, s, rnd);
        if (m) try { this.apply(s, m); } catch (e) { log('computer move failed', this.game, e.message); }
      }, 1800 + rnd(Math.min(9000, g.len * 400))));
    });
    this.timer = setTimeout(() => {
      try {
        const ev = this.G.tick(g, rnd);
        this.settle();
        this.active = Date.now();
        if (g.over) this.finish(); else this.plan();
        this.changed(ev);
      } catch (e) { log('phase failed', this.game, this.code, e.stack); this.close(); }
    }, Math.max(100, this.turnEnds - now));
  }
  // Clocks inside a phase, and the computer working where nobody is sitting.
  pulse() {
    const g = this.g;
    if (this.phase !== 'play' || !g) return this.still();
    try {
      const ev = this.G.pulse(g, rnd, this.seats.map((p, s) => (!p.uid || p.auto || p.left || (!g.opts.chat && !this.online(p.uid)) ? s : -1)).filter((s) => s >= 0));
      if (!ev.length) return;
      if (g.over) this.finish(); else this.plan();
      this.changed(ev);
    } catch (e) { log('pulse failed', this.game, this.code, e.stack); this.close(); }
  }
  still() { clearInterval(this.beat); this.beat = null; }
  others(s) { return this.seats.map((_, i) => i).filter((i) => i !== s && !this.g.out?.includes(i)); }
  // Somebody at the table is tired of waiting.
  skip(uid) {
    if (this.phase !== 'play' || this.seatOf(uid) < 0) fail('You are not playing');
    if (this.G.phased) return this.move(uid, { a: 'ready' });
    if (!this.turnEnds) fail('Nobody to skip');
    const left = Math.ceil((this.turnEnds - this.turnTime + 20000 - Date.now()) / 1000);
    if (left > 0) fail(`Give them ${left} more ${left === 1 ? 'second' : 'seconds'}`);
    this.late();
  }

  finish() {
    clearTimeout(this.timer); clearTimeout(this.reactTimer); this.still();
    this.phase = 'end'; this.turnEnds = 0;
    const groups = this.G.result(this.g), here = this.seats.filter((s) => s.uid && (!s.left || s.kept)).length, now = Date.now(), began = this.startAt || now, people = [];
    let place = 1;
    this.result = groups.map((seats, i) => {
      const at = place; place += seats.length;
      for (const s of seats) { const p = this.seats[s]; if (p.uid) people.push({ s, uid: p.uid, group: i, at, won: this.G.won?.(this.g, s), gone: p.left ? !p.kept : !!p.auto && !this.through(s), stay: (p.quit || now) - began }); }
      return { place: at, seats };
    });
    if (this.G.lasted?.(this.g) > 0) { // how long this group, or this host, ever lasted
      const key = `best:${this.game}:${this.chat?.id || this.host}`, best = Math.max(db.kvGet(key) || 0, this.G.lasted(this.g));
      db.kvSet(key, this.g.best = best);
    }
    try {
      const coins = (x) => (x.gone ? 0 : pay(this.game, x.win, here)), { scores, standings } = rank.played({ people, ms: now - began, game: this.game, mode: this.mode, players: this.seats.length, chat: this.chat?.id, title: this.chat?.title, upset: this.upset?.uid, coins });
      this.standings = standings;
      this.paid = Object.fromEntries(scores.map((x) => [x.s, { xp: x.xp, coins: coins(x), how: { beat: x.beat, win: x.win, extra: x.extra, times: x.times, min: x.min, why: x.why }, climb: x.climb }]));
    } catch (e) { log('result not saved', e.stack); }
    this.seats.forEach((s) => { if (!s.uid) return; const u = db.user(s.uid); if (u) s.lvl = db.level(u.xp).n; });
  }
  // stay: back to the lobby, also alone, to change something
  again(stay) {
    if (this.phase !== 'end') return;
    if (this.chat && [...rooms.values()].some((r) => r !== this && r.chat?.id === this.chat.id && r.game === this.game && r.phase !== 'end')) fail('Your group already has a new table for this game');
    const here = (s) => (s.bot && !this.G.autoFill) || (!s.left && (s.chat || s.dm || this.online(s.uid)));
    for (let i = this.seats.length - 1; i >= 0; i--) if (!here(this.seats[i])) this.unseat(i);
    Object.assign(this, { phase: 'lobby', g: null, result: null, pub: false, active: Date.now() });
    this.mine(this.opener);
    if (this.seatOf(this.host) < 0) this.host = this.humans()[0]?.uid || null;
    if (!stay && this.humans().length === 1 && this.seats.length >= (this.G.modes[this.mode].seats || this.G.modes[this.mode].least || this.G.min) && !this.chat) return this.start(); // alone with the computer: straight on
    this.changed();
  }
  close(text) {
    clearTimeout(this.timer); clearTimeout(this.reactTimer); clearTimeout(this.autoTimer); this.still();
    for (const t of this.minds?.values() || []) clearTimeout(t);
    rooms.delete(this.code);
    this.closed = true;
    for (const c of this.watch) { c.room = null; hooks.send(c, { t: 'closed', text }); }
    this.watch.clear();
    hooks.changed(this);
  }

  // Where the people at this table stand this week, in the group or among everybody.
  places() {
    const list = rank.board({ chat: this.chat?.id });
    if (this.stood?.list !== list) this.stood = { list, of: new Map(list.slice(0, 10).map((u, i) => [u.uid, i + 1])) };
    return this.stood.of;
  }
  view(user, ev = []) {
    const you = this.seatOf(user.uid), places = this.phase === 'lobby' && this.places(), best = this.phase === 'lobby' && rank.upset(this.seats.map((s) => s.uid).filter(Boolean), this.chat?.id);
    return {
      t: 'room', code: this.code, game: this.game, mode: this.mode, opts: this.opts, time: this.time, pub: this.pub, phase: this.phase, cap: this.cap, ...(this.G.crowd && this.phase === 'lobby' ? { size: this.size, sizes: this.sizes, ...(this.cpu ? { sides: this.cpu, level: this.level } : {}) } : {}), random: this.G.random ? !!this.random : undefined, seq: this.seq, round: this.round, you, host: this.host === user.uid, boss: this.phase === 'lobby' && this.host && !this.pub && this.seatOf(this.host) < 0 ? db.user(this.host)?.name : undefined,
      seats: this.seats.map((s) => ({ key: s.key, name: s.name, bot: !!s.bot, auto: !!s.auto, left: !!s.left, on: !!s.bot || !!s.chat || !!s.dm || this.online(s.uid), host: !!s.uid && s.uid === this.host, side: s.side, place: places ? places.get(s.uid) : undefined, medal: s.uid && this.phase !== 'play' ? rank.medal(s.uid, this.chat?.id) : undefined })),
      g: this.g ? this.G.view(this.g, you) : null, ev: ev.map((e) => this.G.seen(e, you, this.g)).filter(Boolean), group: !!this.chat, simple: !!this.G.wire && this.seats.some((s) => s.chat), vc: this.G.pulse && this.chat?.name ? `https://t.me/${this.chat.name}?videochat` : undefined,
      ends: this.turnEnds ? Math.max(0, this.turnEnds - Date.now()) : 0, total: this.turnTime, starts: this.autoAt ? Math.max(0, this.autoAt - Date.now()) : 0,
      result: this.result, xp: 0, coins: 0, ...this.paid?.[you], best: best ? { s: this.seatOf(best.uid), place: best.place } : undefined, safe: this.phase === 'play' && this.through(you) || undefined, watching: Math.max(0, new Set([...this.watch].filter((c) => this.seatOf(c.user.uid) < 0).map((c) => c.user.uid)).size),
    };
  }
  changed(ev = []) {
    if (this.closed) return;
    this.seq++;
    for (const c of this.watch) hooks.send(c, this.view(c.user, ev));
    hooks.changed(this, ev);
  }
}

export function enter(conn, room) {
  if (conn.room && conn.room !== room) exit(conn, true);
  conn.room = room;
  room.watch.add(conn);
  room.active = Date.now();
  room.join(conn.user); room.seen(conn.user.uid);
  if (!room.pub && room.away && room.seatOf(conn.user.uid) >= 0) { room.host = conn.user.uid; room.changed(); }
  const seat = room.seats[room.seatOf(conn.user.uid)];
  if (seat?.chat) { seat.chat = false; if (room.phase === 'play' && room.g.turn === room.seats.indexOf(seat)) room.plan(); }
  hooks.send(conn, room.view(conn.user));
}
// gone = the player pressed leave; otherwise the connection just dropped and the seat stays.
export function exit(conn, gone) {
  const room = conn.room;
  if (!room) return;
  room.watch.delete(conn); room.seen(conn.user.uid);
  conn.room = null;
  if (gone) {
    for (const c of [...room.watch]) if (c.user.uid === conn.user.uid) { c.room = null; room.watch.delete(c); hooks.send(c, { t: 'closed' }); }
    room.leave(conn.user.uid);
  } else room.changed();
}
export const roomOf = (uid) => { for (const r of rooms.values()) if (r.phase !== 'end' && r.seatOf(uid) >= 0) return r; return null; };

export function quick(game, mode) {
  for (const r of rooms.values()) if (r.pub && r.phase === 'lobby' && r.game === game && r.mode === mode && r.seats.length < r.cap && r.humans().length && r.autoAt - Date.now() > 1500) return r;
  return new Room({ game, mode, pub: true });
}

// may = a group admin, who can help without becoming the host
export function lobby(room, user, m, may = false) {
  if (room.phase !== 'lobby') fail('The game has started');
  for (const k of ['i', 'to', 'side', 'level']) if (!Number.isInteger(m[k]) || m[k] < 0) m[k] = null; // places are numbers, nothing else
  if (m.t === 'side' && m.i == null) { // everybody picks the own side
    const s = room.seats[room.seatOf(user.uid)]; if (!s) fail('Join the table first');
    if (!room.cpu || room.pub) return; room.seen(user.uid); room.active = Date.now(); sides.move(room, s, m.to); return room.changed();
  }
  room.mine(user.uid);
  if (room.host !== user.uid && !may) {
    if (!room.away) fail('Only the host or a group admin can do that. If the host is away for 2 minutes, anybody at the table can');
    if (room.seatOf(user.uid) < 0) fail('Join the table first');
    room.host = user.uid;
  }
  room.seen(user.uid); room.active = Date.now();
  if (m.t === 'bot') return room.addBot(false, m.side);
  if (m.t === 'start') return room.start();
  if (m.t === 'side') { if (room.cpu && room.seats[m.i]) sides.move(room, room.seats[m.i], m.to); }
  else if (m.t === 'kick' && m.side != null) { if (room.cpu) sides.drop(room, m.side, m.i); }
  else if (m.t === 'kick') {
    const s = room.seats[m.i];
    if (!s || s.uid === user.uid) return;
    room.unseat(m.i);
    for (const c of [...room.watch]) if (s.uid && c.user.uid === s.uid) { room.watch.delete(c); c.room = null; hooks.send(c, { t: 'closed', text: 'The host removed you from the table' }); }
  } else if (m.t === 'mix') { if (room.cpu) sides.mix(room, rnd, m.one === true); else room.seats.sort(() => rnd(3) - 1); }
  else if (m.t === 'opts') {
    if (typeof m.mode === 'string') {
      const seats = room.G.modes[Object.hasOwn(room.G.modes, m.mode) ? m.mode : 'classic'].seats || room.G.max;
      if (room.humans().length > seats) fail(`That mode is for ${seats} players`);
      room.setMode(m.mode);
      while (room.seats.length > room.cap) room.seats.splice(room.seats.findLastIndex((s) => s.bot), 1);
    }
    if (m.rule && Object.hasOwn(room.G.rules, m.rule)) { if (room.opts[m.rule]) delete room.opts[m.rule]; else room.opts[m.rule] = true; }
    const pick = m.pick && Object.hasOwn(room.G.choices || {}, m.pick) && room.G.choices[m.pick]; // numbers a game lets the host choose. The first of the list means: the game decides
    if (pick && pick.list.includes(m.v)) { const parts = () => room.cpu && String(room.G.teams(room.opts, room.size)?.part?.(room.size)), was = parts(); if (m.v) room.opts[m.pick] = m.v; else delete room.opts[m.pick]; if (parts() !== was) sides.resize(room, room.size); }
    if (typeof m.random === 'boolean') sides.draw(room, m.random);
    if ((room.sizes || room.G.times || TIMES).includes(m.time)) { if (room.cpu) sides.resize(room, m.time); else room.time = m.time; }
    if (room.cpu && m.level != null) sides.level(room, m.level, m.side, m.i);
  }
  room.changed();
}

// Tidy up: tables nobody uses any more.
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    const idle = now - r.active, next = !r.pub && r.away && r.humans().find((s) => r.online(s.uid));
    if (next) { r.host = next.uid; r.changed(); }
    if (r.watch.size) { if (r.phase !== 'play' && idle > 2 * LOBBY_LIFE) r.close(); }
    else if (idle > (r.phase === 'lobby' && r.chat ? LOBBY_LIFE : EMPTY_LIFE)) r.close();
  }
}, 30000).unref();

export function save() {
  db.kvSet('rooms', [...rooms.values()].filter((r) => r.phase === 'play' || (r.phase === 'lobby' && !r.pub)).map((r) => {
    const { code, game, mode, opts, time, host, opener, chat, seats, phase, g, seq, round, cpu, level, random, upset } = r;
    return { code, game, mode, opts, time, host, opener, chat, seats, phase, g, seq, round, cpu, level, random, upset, ran: r.startAt ? Date.now() - r.startAt : 0 };
  }));
}
export function load() {
  for (const s of db.kvGet('rooms') || []) {
    try { const r = new Room(s); Object.assign(r, { opener: s.opener ?? s.host, opts: s.opts, time: s.time, seats: s.seats, phase: s.phase, g: s.g, seq: s.seq, round: s.round, cpu: s.cpu, level: s.level, random: !!s.random, upset: s.upset, startAt: Date.now() - (s.ran || 0) }); if (r.phase === 'play' && r.G.made && s.g?.made !== r.G.made) Object.assign(r, { phase: 'lobby', g: null }); if (r.G.teams) sides.fit(r); // a match from before an update with new rules starts again from its table
      if (r.phase === 'play') r.plan(8000); } catch (e) { log('table not restored', e.message); }
  }
  db.kvSet('rooms', []);
}
export { catalog };
