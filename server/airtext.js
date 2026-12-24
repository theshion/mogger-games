// How a night of Dead Air ended, for the group.
import { lasted, awards } from './games/air.js';
export const headline = (g) => (g.opts.free ? `${lasted(g)} ${lasted(g) === 1 ? 'round' : 'rounds'} on air${g.best > lasted(g) ? `, the record is ${g.best}` : ''}` : { found: 'The crew found the ghost', crew: 'The crew made it to sunrise', echo: 'The ghost won' }[g.win]);
export const score = (g, s) => [g.opts.free ? '' : g.roles[s] === 'echo' ? 'Ghost' : 'Crew', ...awards(g).filter((a) => a.s === s).map((a) => (a.t === 'Nobody listens to' ? 'Nobody listens to them' : a.t))].filter(Boolean).join(' · ');
