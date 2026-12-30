// Pictures of the ranks for the chat: a board, and the card of one person. A process of its own draws them (painter.js),
// so a running game never waits for one. It starts when somebody wants a picture and leaves when nobody does.
import { fork } from 'node:child_process';
import os from 'node:os';
import { log } from './config.js';

const IDLE = 60e3, LATE = 20e3;
let painter = null, rest = 0, last = 0, off = 0; // off: when it last turned out that this machine cannot draw
const jobs = new Map();
function start() {
  const p = painter = fork(new URL('./painter.js', import.meta.url), { serialization: 'advanced', env: { PATH: process.env.PATH }, execArgv: ['--no-warnings'], stdio: ['ignore', 'ignore', 'inherit', 'ipc'] }); // it does not need to know the bot token
  try { os.setPriority(p.pid, 10); } catch { /* then it is as important as the games */ }
  p.on('message', ({ id, jpg, error, cannot }) => {
    if (cannot) { off = Date.now(); log('No pictures of the ranks, the bot sends text instead:', cannot); }
    done(id, error || cannot, jpg);
  });
  const gone = (why) => { if (painter === p) painter = null; for (const [id, j] of jobs) if (j.p === p) done(id, why); };
  p.on('error', (e) => gone(e.message)); p.on('exit', () => gone('the painter left'));
}
function done(id, error, jpg) {
  const j = jobs.get(id); if (!j) return;
  jobs.delete(id); clearTimeout(j.late);
  if (error) j.no(new Error(error)); else j.ok(Buffer.from(jpg));
  if (!jobs.size) { clearTimeout(rest); rest = setTimeout(stop, IDLE); rest.unref(); }
}
export function stop() { clearTimeout(rest); painter?.kill(); painter = null; }

// what: { kind: 'board' | 'card', ... }, see painter.js. Fails if there is no picture, then the bot writes the same as text.
export const draw = (what) => new Promise((ok, no) => {
  if (Date.now() - off < 3600e3 || jobs.size > 40) return no(new Error('no pictures right now'));
  clearTimeout(rest);
  if (!painter) start();
  const id = ++last, p = painter;
  jobs.set(id, { ok, no, p, late: setTimeout(() => { done(id, 'the painter took too long'); p.kill(); }, LATE) });
  p.send({ id, what }, (e) => { if (e) done(id, e.message); });
});
