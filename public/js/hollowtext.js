// How a night in Hollow ended, in words. Used by the app and by the bot.
const NAMES = { guest: 'Guest', lamp: 'Lamplighter', medium: 'Medium', hollow: 'Hollow' };
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const WHY = { jobs: 'All the work is done', found: 'Every Hollow is out', dawn: 'Dawn is here', taken: 'Too few guests are left', cold: 'The hotel froze', all: 'Everybody is caught' };
export const headline = (g) => (g.opts.hunt ? (g.win === 'hollow' ? 'Everybody is Hollow' : 'Dawn saved the guests') : g.win === 'hollow' ? 'The Hollow won' : 'The guests won');
export const why = (g) => (g.opts.hunt && g.why === 'dawn' ? `${g.roles.filter((r) => r !== 'hollow').length} made it through the night` : WHY[g.why]);
export const score = (g, s) => { const hollow = g.roles[s] === 'hollow', n = g.taken?.[s] || 0, t = g.caught?.[s] ? `, ${g.opts.hunt ? 'caught' : 'gone'} after ${clock(g.caught[s])}` : ''; return `${g.opts.hunt ? (hollow ? 'Hollow' : 'Survived') : NAMES[g.roles[s]] || 'Guest'}${n ? `, took ${n}` : ''}${t}${!g.opts.hunt && g.evil?.[s] ? `, ${hollow ? 'went on as a ghost' : 'then an evil ghost'}${g.aid?.[s] ? ` with ${g.aid[s]} ${g.aid[s] === 1 ? 'assist' : 'assists'}` : ''}` : ''}`; };
